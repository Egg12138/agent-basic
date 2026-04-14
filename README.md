# Agent Learning Playground

完整说明请看 [GUIDE.md](/home/egg/playground/agents/GUIDE.md)。

这个仓库是一个教学型 playground，目标是把三件事跑通：

1. 用 `OpenAI SDK` 完成最小工具调用闭环。
2. 用 `MCP` 官方协议和官方 TypeScript SDK 搭一个本地可运行、带状态的 MCP Server。
3. 用 benchmark 对比 `Bash/CLI toolcall` 和 `MCP toolcall`。

## 快速开始

```bash
npm install
npm test
npm run stage1
npm run stage3
npm run mcp:server
npm run mcp:demo
```

## 常用脚本

- `npm run stage1`: 最小 tool calling 闭环
- `npm run stage3`: 本地工具 + MCP 工具混合调度
- `npm run mcp:server`: 启动真实 `stdio` MCP Server
- `npm run mcp:demo`: 用 `InMemoryTransport` 跑 MCP 演示
- `npm run benchmark:bash`: Bash 模式 benchmark
- `npm run benchmark:mcp`: MCP 模式 benchmark
- `npm run benchmark:compare`: 同时跑两种模式
- `npm run benchmark:matrix`: 多 provider 对比
- `npm run benchmark:matrix:deepseek-moonshot`: 内置的 DeepSeek + Moonshot 对比

## 手动验证

更完整的测试和手动验证步骤请看 [GUIDE.md](/home/egg/playground/agents/GUIDE.md)。
如果你只是想快速跑一轮多 provider 对比，可以直接执行 `npm run benchmark:matrix:deepseek-moonshot`。

## 需要的环境变量

- `DEEPSEEK_API_KEY` 或 `OPENAI_API_KEY`
- `DEEPSEEK_BASE_URL`
- `DEEPSEEK_MODEL`
- 如果你用 OpenRouter 或其他 OpenAI-compatible 端点，再设置对应的 `*_BASE_URL` 和 `*_API_KEY`，例如 `OPENROUTER_BASE_URL` / `OPENROUTER_API_KEY`
- 如果跑多 provider，对应 provider 的 `*_API_KEY` 也要存在，例如 `MOONSHOT_API_KEY`

## Provider Matrix

- 通用 provider manifest 例子在 [benchmark.providers.example.json](/home/egg/playground/agents/benchmark.providers.example.json)
- 当前可直接使用的双 provider 配置在 [benchmark.providers.deepseek-moonshot.json](/home/egg/playground/agents/benchmark.providers.deepseek-moonshot.json)
- `benchmark:matrix` 会生成跨 provider 的 `.providers.json` 和 `.providers.md`
- 如果某个 provider 失败，matrix 现在会保留其他 provider 的成功结果，并在报告里写出 provider-level error

## 目录

- `src/stage1/`: OpenAI SDK 工具调用最小实现
- `src/stage3/`: 混合 agent runtime
- `src/mcp/`: 本地 MCP Server 与演示客户端
- `src/benchmark/`: MCP vs Bash 对照实验代码
- `tests/`: 测试
- `docs/`: 教学说明与实现计划
