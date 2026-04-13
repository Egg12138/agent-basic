# Agent Learning Playground

这个仓库是一个从零开始的教学项目，目标是把两件事跑通：

1. 用 `OpenAI SDK` 完成一个最小的工具调用循环。
2. 用 `MCP` 官方协议和官方 TypeScript SDK 搭一个本地可运行、带状态的 MCP Server。

## 为什么第一阶段仍然使用 OpenAI SDK

第一阶段的客户端代码会直接使用 `openai` 官方 SDK。考虑到你提供的是 DeepSeek 的 OpenAI-compatible endpoint，这一阶段会使用 `chat.completions + tools` 这一条兼容性最好的调用路径。

为了让你现在就能跑起来，请求会读取：

- `DEEPSEEK_BASE_URL`
- `DEEPSEEK_API_KEY`

DeepSeek 提供了 OpenAI-compatible API，所以这里学习的是 OpenAI SDK 的调用模式，不是某个私有封装。

## 学习顺序

- 先看 [docs/teaching-plan.md](/home/egg/playground/agents/docs/teaching-plan.md)
- 再看 [docs/explanations/stage1-openai-tool-loop.md](/home/egg/playground/agents/docs/explanations/stage1-openai-tool-loop.md)
- 然后看 [docs/explanations/stage2-mcp-server.md](/home/egg/playground/agents/docs/explanations/stage2-mcp-server.md)
- 需要报文级对照时看 [docs/explanations/packet-level-comparison-bash-vs-mcp.md](/home/egg/playground/agents/docs/explanations/packet-level-comparison-bash-vs-mcp.md)

## 运行方式

```bash
npm install
npm test
npm run stage1
npm run stage3
npm run mcp:server
npm run mcp:demo
```

说明：

- `npm run mcp:server` 会启动真实的本地 `stdio` MCP Server，适合后续接 MCP Inspector 或编辑器。
- `npm run mcp:demo` 会用官方 SDK 的 `InMemoryTransport` 在单进程内跑一个稳定的端到端演示，重点验证 tools/resources/prompts/state 逻辑本身。
- `npm run stage3` 会运行一个混合 agent：同一个模型循环里既能调用本地工具，也能调用动态发现的 MCP tools。

## Benchmark

这个仓库现在还包含一套专门比较 `Bash/CLI toolcall` 和 `MCP toolcall` 的 benchmark。

前提环境变量：

- `DEEPSEEK_BASE_URL`
- `DEEPSEEK_API_KEY`
- 可选：`DEEPSEEK_MODEL`

命令：

```bash
npm run benchmark:bash
npm run benchmark:mcp
npm run benchmark:compare
node --test tests/benchmark/mcp-stdio-smoke.test.js
node src/benchmark/run.js --mode both --runs 3 --provider-label deepseek-default
node src/benchmark/run.js --mode both --runs 3 --base-url https://your-openai-compatible-endpoint/v1 --api-key-env ALT_PROVIDER_KEY --model provider/model-name --provider-label provider-a
```

说明：

- `benchmark:bash` 通过真实 CLI 命令字符串来取数和解释。
- `benchmark:mcp` 通过真实本地 MCP server runtime 暴露的 typed tools 来完成同一任务。
- `benchmark:compare` 会同时跑两种模式，并把原始 trace、summary JSON、markdown 表格写到 `.data/benchmark/`。
- 主 benchmark 为了减少进程抖动，MCP 侧默认走 `InMemoryTransport`，但 [mcp-stdio-smoke.test.js](/home/egg/playground/agents/tests/benchmark/mcp-stdio-smoke.test.js) 会额外验证真正的 `stdio` server 进程路径。
- `run.js` 支持 `--base-url`、`--api-key`、`--api-key-env`、`--model`、`--provider-label`，所以你可以在同一套 benchmark 上切不同 OpenAI-compatible 模型端点，判断 `bash < MCP` 到底是接口形态问题还是模型能力问题。
- benchmark report 现在会自动输出失败原因分布，例如 `invalid_tool_call`、`wrong_tool_sequence`、`semantic_paraphrase_mismatch`、`final_json_not_parseable`。

## 目录

- `src/stage1/`: OpenAI SDK 工具调用最小实现
- `src/stage3/`: 混合 agent runtime，本地工具 + MCP 工具统一调度
- `src/mcp/`: 本地 MCP Server 与演示客户端
- `src/benchmark/`: MCP vs Bash 对照实验代码
- `tests/`: 基础测试
- `docs/`: 教学说明与实现计划
