# 报文级对照：Bash Tool Calling vs MCP Tool Calling

[toc]

**目的**：按“模型真正看到的请求体”来对比两条路径。

**核心结论**：

1. 模型真正看到的永远是你发给 OpenAI 兼容 API 的 `messages + tools` 请求体。
2. `MCP initialize / tools/list / tools/call` 这些报文不发给模型，它们只在应用和 MCP server 之间流动。
3. 所谓 `MCP tool calling`，在模型侧通常仍然表现为 `chat.completions` 的 function tool calling，只是工具来源变成了“动态发现的 MCP tools”。

## 1. 先分清三条链路

### A. Bash tool calling

模型看到的是一个 OpenAI 请求体，其中 `tools` 只包含本地 Bash 工具，例如 `run_bash`。

### B. MCP control plane

应用先和 MCP server 做能力发现：

- `initialize`
- `tools/list`
- `resources/list`
- `prompts/list`

这些请求和响应只在应用与 MCP server 之间发生。

### C. MCP-backed tool calling

应用把 `tools/list` 拿到的 MCP tools 转成 OpenAI 兼容的 `tools` 数组，再发给模型。模型看到的仍然是 OpenAI 请求体，不是 MCP 协议报文。

## 2. Bash tool calling 的真实请求体

对应代码在 [src/stage1/agent-loop.js](/home/egg/playground/agents/src/stage1/agent-loop.js) 和 [src/stage1/tool-definitions.js](/home/egg/playground/agents/src/stage1/tool-definitions.js)。

### 第一次请求：告诉模型有哪些本地工具

```json
{
  "model": "deepseek-chat",
  "messages": [
    {
      "role": "system",
      "content": "You are a teaching assistant for agent development. When tools are available, use them before answering."
    },
    {
      "role": "user",
      "content": "第一步：只调用一次 run_bash，参数必须是 {\"command\":\"pwd\"}。拿到结果后，用一句中文解释这个 Bash 工具调用是如何被应用执行并回传给模型的。"
    }
  ],
  "tools": [
    {
      "type": "function",
      "function": {
        "name": "run_bash",
        "description": "Run one safe Bash command inside the current workspace and return stdout/stderr.",
        "parameters": {
          "type": "object",
          "properties": {
            "command": {
              "type": "string",
              "description": "Exact command string from the allow-list, for example `pwd` or `ls -1`."
            }
          },
          "required": ["command"],
          "additionalProperties": false
        }
      }
    }
  ],
  "tool_choice": "auto"
}
```

### 模型返回的工具调用意图

```json
{
  "choices": [
    {
      "message": {
        "role": "assistant",
        "tool_calls": [
          {
            "id": "call_xxx",
            "type": "function",
            "function": {
              "name": "run_bash",
              "arguments": "{\"command\":\"pwd\"}"
            }
          }
        ]
      }
    }
  ]
}
```

### 第二次请求：把工具结果回传给模型

```json
{
  "model": "deepseek-chat",
  "messages": [
    { "role": "system", "content": "..." },
    { "role": "user", "content": "..." },
    {
      "role": "assistant",
      "tool_calls": [
        {
          "id": "call_xxx",
          "type": "function",
          "function": {
            "name": "run_bash",
            "arguments": "{\"command\":\"pwd\"}"
          }
        }
      ]
    },
    {
      "role": "tool",
      "tool_call_id": "call_xxx",
      "content": "{\"ok\":true,\"command\":\"pwd\",\"stdout\":\"/home/egg/playground/agents\",\"stderr\":\"\"}"
    }
  ],
  "tools": [
    {
      "type": "function",
      "function": {
        "name": "run_bash",
        "description": "...",
        "parameters": { "...": "..." }
      }
    }
  ],
  "tool_choice": "auto"
}
```

### 这条链路的本质

模型从头到尾只看见：

- 消息历史
- 工具 schema
- 自己上一次输出的 `tool_calls`
- 你回传的 `tool` 结果

它不知道 Bash 怎么执行，也不知道 shell 命令如何被沙箱化。

## 3. MCP tool calling 的真实请求体

对应代码在 [src/stage3/hybrid-agent.js](/home/egg/playground/agents/src/stage3/hybrid-agent.js) 和 [src/mcp/server.js](/home/egg/playground/agents/src/mcp/server.js)。

### 先发生的是 MCP 控制面，不是模型请求

应用先连 MCP server，拿到工具列表：

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "initialize",
  "params": {
    "protocolVersion": "2025-03-26",
    "capabilities": {},
    "clientInfo": {
      "name": "hybrid-agent-client",
      "version": "0.1.0"
    }
  }
}
```

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/list",
  "params": {}
}
```

返回的 MCP tools 例如：

```json
{
  "tools": [
    { "name": "create_note", "description": "Create a note in the local persistent store." },
    { "name": "get_stats", "description": "Return derived counters for notes, todos, and events." }
  ]
}
```

### 然后才是模型真正看到的 OpenAI 请求体

应用把 MCP tools 转成 OpenAI 兼容的 function tools，前面加 `mcp__` 前缀，避免和本地工具重名。

```json
{
  "model": "deepseek-chat",
  "messages": [
    {
      "role": "system",
      "content": "You are a teaching assistant for agent development. Prefer tools over guessing. You can use both local tools and MCP-backed tools."
    },
    {
      "role": "user",
      "content": "请按顺序完成三件事：1. 调用 mcp__create_note..."
    }
  ],
  "tools": [
    {
      "type": "function",
      "function": {
        "name": "run_bash",
        "description": "Run one safe Bash command inside the current workspace and return stdout/stderr.",
        "parameters": { "...": "..." }
      }
    },
    {
      "type": "function",
      "function": {
        "name": "read_file",
        "description": "Read a UTF-8 text file from the current workspace and return its content.",
        "parameters": { "...": "..." }
      }
    },
    {
      "type": "function",
      "function": {
        "name": "mcp__create_note",
        "description": "Create a note in the local persistent store.",
        "parameters": {
          "type": "object",
          "properties": {
            "title": { "type": "string" },
            "body": { "type": "string" },
            "tags": { "type": "array", "items": { "type": "string" } }
          },
          "required": ["title", "body"]
        }
      }
    }
  ],
  "tool_choice": "auto"
}
```

### 模型输出的仍然是 OpenAI function call 结构

```json
{
  "choices": [
    {
      "message": {
        "role": "assistant",
        "tool_calls": [
          {
            "id": "call_note",
            "type": "function",
            "function": {
              "name": "mcp__create_note",
              "arguments": "{\"title\":\"Hybrid Agent\",\"body\":\"...\"}"
            }
          }
        ]
      }
    }
  ]
}
```

### 应用再把这个调用转成真正的 MCP callTool

```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "tools/call",
  "params": {
    "name": "create_note",
    "arguments": {
      "title": "Hybrid Agent",
      "body": "..."
    }
  }
}
```

这里最关键的一点是：

- 模型看到的是 `mcp__create_note`
- MCP server 看到的是 `create_note`
- 中间的映射完全由应用控制

## 4. 逐层对照

| 层 | Bash tool calling | MCP tool calling |
| --- | --- | --- |
| 模型看到的工具定义 | 本地 `run_bash` / `read_file` | 本地工具 + `mcp__*` 的转换后工具 |
| 模型看到的请求体 | OpenAI `messages + tools` | OpenAI `messages + tools` |
| 模型看到的工具调用结果 | `role: tool` 消息 | `role: tool` 消息 |
| 应用内部的真实执行 | shell / file IO | MCP `callTool` |
| MCP 协议报文 | 无 | 有，但模型看不到 |

## 5. 最容易误解的一点

很多人会把“模型看到 MCP 工具”理解成“模型直接在说 MCP 协议”。不是。

模型仍然只是在说 OpenAI function calling 语义：

- 名字
- 参数
- 工具结果回传

MCP 只是应用内部的一个后端能力来源。你可以把它想成：

**OpenAI 请求体是前台界面，MCP 是后台数据源。**

## 6. 你现在可以怎么用这份对照

1. 先看 [src/stage1/agent-loop.js](/home/egg/playground/agents/src/stage1/agent-loop.js) 理解 tool loop。
2. 再看 [src/stage3/hybrid-agent.js](/home/egg/playground/agents/src/stage3/hybrid-agent.js) 理解 MCP tools 如何被包装成模型可见工具。
3. 最后对照 [src/mcp/server.js](/home/egg/playground/agents/src/mcp/server.js) 看 MCP 控制面和业务工具是怎么分开的。

