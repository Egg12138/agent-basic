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

## 需要的环境变量

- `DEEPSEEK_API_KEY` 或 `OPENAI_API_KEY`
- `DEEPSEEK_BASE_URL`
- `DEEPSEEK_MODEL`

## 目录

- `src/stage1/`: OpenAI SDK 工具调用最小实现
- `src/stage3/`: 混合 agent runtime
- `src/mcp/`: 本地 MCP Server 与演示客户端
- `src/benchmark/`: MCP vs Bash 对照实验代码
- `tests/`: 测试
- `docs/`: 教学说明与实现计划

