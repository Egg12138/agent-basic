import OpenAI from "openai";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";

import { DEFAULT_API_KEY, DEFAULT_BASE_URL, DEFAULT_MODEL } from "../stage1/config.js";
import { runToolLoop } from "../stage1/agent-loop.js";
import { chatTools as localChatTools } from "../stage1/tool-definitions.js";
import { toolHandlers as localToolHandlers } from "../stage1/tools.js";
import { createServerRuntime } from "../mcp/server.js";

export function normalizeMcpToolName(name) {
  return `mcp__${name}`;
}

export function denormalizeMcpToolName(name) {
  return name.replace(/^mcp__/, "");
}

export function convertMcpToolsToChatTools(mcpTools) {
  return mcpTools.map((tool) => ({
    type: "function",
    function: {
      name: normalizeMcpToolName(tool.name),
      description: tool.description || `Call MCP tool ${tool.name}`,
      parameters: tool.inputSchema || {
        type: "object",
        properties: {},
        additionalProperties: false
      }
    }
  }));
}

export function createHybridToolHandlers({ localHandlers, mcpClient }) {
  return new Proxy(
    {},
    {
      get(_target, property) {
        if (typeof property !== "string") {
          return undefined;
        }

        if (property in localHandlers) {
          return localHandlers[property];
        }

        if (property.startsWith("mcp__")) {
          return async (args) => {
            const name = denormalizeMcpToolName(property);
            const result = await mcpClient.callTool({
              name,
              arguments: args
            });

            return {
              ok: !result.isError,
              name,
              content: result.content,
              structuredContent: result.structuredContent,
              isError: !!result.isError
            };
          };
        }

        return undefined;
      }
    }
  );
}

export async function createInMemoryMcpClient() {
  const { server } = await createServerRuntime();
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

  await server.connect(serverTransport);

  const client = new Client({
    name: "hybrid-agent-client",
    version: "0.1.0"
  });

  await client.connect(clientTransport);

  return {
    client,
    async close() {
      await clientTransport.close();
    }
  };
}

export function createOpenAICompatibleClient() {
  if (!DEFAULT_API_KEY) {
    throw new Error("Missing DEEPSEEK_API_KEY or OPENAI_API_KEY");
  }

  return new OpenAI({
    apiKey: DEFAULT_API_KEY,
    baseURL: DEFAULT_BASE_URL
  });
}

export async function createHybridRuntime() {
  const openaiClient = createOpenAICompatibleClient();
  const { client: mcpClient, close } = await createInMemoryMcpClient();
  const mcpToolList = await mcpClient.listTools();
  const mcpChatTools = convertMcpToolsToChatTools(mcpToolList.tools);

  return {
    openaiClient,
    mcpClient,
    tools: [...localChatTools, ...mcpChatTools],
    handlers: createHybridToolHandlers({
      localHandlers: localToolHandlers,
      mcpClient
    }),
    async close() {
      await close();
    }
  };
}

export async function runHybridDemo({ onEvent = () => {} } = {}) {
  const runtime = await createHybridRuntime();

  try {
    const result = await runToolLoop({
      client: runtime.openaiClient,
      model: DEFAULT_MODEL,
      tools: runtime.tools,
      toolHandlers: runtime.handlers,
      messages: [
        {
          role: "system",
          content:
            "You are a teaching assistant for agent development. Prefer tools over guessing. You can use both local tools and MCP-backed tools."
        },
        {
          role: "user",
          content:
            "请按顺序完成三件事：1. 调用 mcp__create_note，写一条标题为 Hybrid Agent、正文说明本地工具和MCP工具可以被统一调度的笔记；2. 调用 mcp__get_stats；3. 调用 read_file 读取 docs/teaching-plan.md。最后用中文解释第三步为什么代表一个基础 agent runtime 已经成型。"
        }
      ],
      onEvent
    });

    return result;
  } finally {
    await runtime.close();
  }
}
