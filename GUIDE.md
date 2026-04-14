# 项目指南

这个仓库是一个教学型 playground，主线分成三块：

1. `stage1`：演示最小的 OpenAI SDK tool calling 闭环
2. `mcp` / `stage3`：演示本地 MCP Server，以及把本地工具和 MCP 工具统一调度
3. `benchmark`：用同一组任务对比 `Bash/CLI toolcall` 和 `MCP toolcall`

下面重点说明三件事：

- 测试在验证什么
- benchmark 在做什么
- 如何手动验证和对比
- 这个项目有哪些可配置项

## 项目结构

- `src/stage1/`：最小工具调用闭环
- `src/mcp/`：本地 MCP Server、状态存储、demo client
- `src/stage3/`：混合 agent，把本地工具和 MCP 工具放进同一个 loop
- `src/benchmark/`：benchmark 任务、runner、统计、报告、provider matrix
- `tests/`：单元测试、契约测试、smoke test
- `docs/`：教学说明和设计文档

## 这个项目在教什么

### `stage1`

`stage1` 只讲一件事：模型不会“真的执行工具”，它只会返回结构化意图，真正执行工具的是你的应用。

本仓库里，`stage1` 只暴露两个本地工具：

- `run_bash`
- `read_file`

它们分别由 `src/stage1/tools.js` 和 `src/stage1/agent-loop.js` 里的闭环驱动。核心点是：

- 应用定义工具 schema
- 模型产出 tool call
- 应用解析 tool call
- 应用执行工具
- 应用把结果回传模型

### `mcp`

`mcp` 讲的是标准协议，不是模型本身。

`src/mcp/server.js` 暴露了三类能力：

- `tools`
- `resources`
- `prompts`

同时它还有一个本地状态层，默认落在 `.data/mcp-state.json`，所以可以演示：

- 写入状态
- 读取资源
- 获取统计信息
- 通过 `stdio` 作为真实本地 MCP Server 暴露出去

### `stage3`

`stage3` 把两套能力合并到一个 agent loop：

- 本地工具：`run_bash`、`read_file`
- MCP 工具：`mcp__...`

这一步的意义是理解“应用内工具调用”和“标准协议工具调用”可以共存，并且可以由同一个调度器处理。

## 测试做了什么

这里的测试不是为了“跑过就行”，而是分别锁定不同层的契约。

### 1. Stage 1 闭环测试

- `tests/stage1/agent-loop.test.js`
- 验证模型输出如何被解析成 tool call
- 验证 tool result 如何被序列化回 `tool` 消息
- 验证 `run_bash` 只允许白名单命令
- 验证 `read_file` 只能读工作区内文件

### 2. Stage 3 混合调度测试

- `tests/stage3/hybrid-agent.test.js`
- 验证 MCP 工具名会被统一映射成 `mcp__...`
- 验证本地工具和 MCP 工具会走同一个 dispatcher
- 验证 MCP tool call 会被正确转发给 `mcpClient.callTool`

### 3. MCP Server 形状和可用性测试

- `tests/mcp/server-shape.test.js`
- 验证 server 暴露了预期的 tools / resources / prompts

- `tests/benchmark/mcp-stdio-smoke.test.js`
- 启动真实 `stdio` MCP Server 进程
- 通过真实 `StdioClientTransport` 连接
- 验证 benchmark 相关 MCP tools 真的能被调用

### 4. Benchmark 数据与 CLI 契约测试

- `tests/benchmark/data-service.test.js`
- 验证数据集 fetch / interpret / fetch-and-interpret 的稳定输出
- 验证未知 dataset id 会返回结构化错误

- `tests/benchmark/cli-contract.test.js`
- 验证 CLI 会把 `fetch`、`interpret`、`fetch-and-interpret` 映射到正确的 HTTP route
- 验证错误命令会返回稳定的 JSON error payload

### 5. Benchmark runner 和评估测试

- `tests/benchmark/runners.test.js`
- 验证 bash runner 只注入 benchmark bash tool
- 验证 mcp runner 会发现 benchmark MCP tools
- 验证两种 runner 都返回统一 trace 形状

- `tests/benchmark/stats.test.js`
- 验证评估逻辑会计算：
  - `factCoverage`
  - `forbiddenClaimRate`
  - `toolSelectionAccuracy`
  - `invalidToolCallRate`
  - `primaryFailureReason`
  - `failureCategories`
- 验证 `finalText` 里是普通 JSON 还是 fenced JSON 都能解析
- 验证 wrong tool sequence、semantic paraphrase mismatch、final JSON 不可解析等分类

- `tests/benchmark/report.test.js`
- 验证 benchmark summary markdown 会输出 failure taxonomy 和 example failures

### 6. Provider Matrix 测试

- `tests/benchmark/model-config.test.js`
- 验证模型配置可以从显式 override、环境变量和 API key env 名称中解析

- `tests/benchmark/providers.test.js`
- 验证 provider manifest 能被读取，并保留 `apiKeyEnv`

- `tests/benchmark/matrix-run.test.js`
- 验证 provider matrix 会为每个 provider 跑一次 harness，并写出对比结果

- `tests/benchmark/matrix.test.js`
- 验证 matrix runner 会把 provider 逐个传给 benchmark harness

- `tests/benchmark/matrix-report.test.js`
- 验证 provider 比较 markdown 会按 provider 汇总 bash / mcp 的成功率、无效调用率和主要失败原因

## Benchmark 做了什么

benchmark 的目标不是“谁更聪明”，而是把同一批任务放进两种 tool interface 里，观察模型是否更容易选对工具、按对顺序、并且最终输出正确结论。

### 固定对比项

两种模式共享：

- 同一批 synthetic datasets
- 同一批 prompt
- 同一套评估规则
- 同一套输出格式要求

只有工具接口不同：

- `bash` 模式：模型通过 `run_benchmark_bash` 间接调用 CLI
- `mcp` 模式：模型通过 `mcp__fetch_benchmark_dataset` 等 MCP tools 调用 server

### benchmark 任务

任务定义在 `src/benchmark/scenarios.js`，每个 scenario 包含：

- `id`
- `datasetId`
- `prompt`
- `requiredFacts`
- `forbiddenClaims`
- `expectedToolPath`

评估时会检查：

- 最终答案是否能解析成 JSON
- `findings` 里是否包含要求事实
- `findings` 里是否包含禁止事实
- 第一步工具选择是否符合预期
- 是否出现无效 tool call
- 是否出现可恢复失败

### 运行方式

单次 benchmark：

```bash
npm run benchmark:bash
npm run benchmark:mcp
npm run benchmark:compare
```

直接跑主 harness：

```bash
node src/benchmark/run.js --mode both --runs 3
node src/benchmark/run.js --mode bash --runs 3
node src/benchmark/run.js --mode mcp --runs 3
```

Provider matrix：

```bash
node src/benchmark/matrix-run.js --providers-file benchmark.providers.example.json --runs 3 --mode both
```

### benchmark 输出什么

`src/benchmark/run.js` 会打印：

- run id
- raw trace path
- summary JSON path
- summary markdown path

默认会写到：

- `.data/benchmark/<run-id>.jsonl`
- `.data/benchmark/<run-id>.summary.json`
- `.data/benchmark/<run-id>.summary.md`

`src/benchmark/matrix-run.js` 还会额外生成：

- `.data/benchmark/<run-id>.providers.json`
- `.data/benchmark/<run-id>.providers.md`

### benchmark 评估指标

summary 里会看这些指标：

- `taskSuccessRate`
- `toolSelectionAccuracy`
- `invalidToolCallRate`
- `meanRoundsToFinish`
- `meanToolCalls`
- `factCoverage`
- `forbiddenClaimRate`
- `recoverableFailureRate`

失败分类会细分为：

- `invalid_tool_call`
- `wrong_tool_sequence`
- `semantic_paraphrase_mismatch`
- `missing_required_facts`
- `forbidden_claim_present`
- `final_json_not_parseable`
- `tool_recovered_but_answer_wrong`

## 如何手动验证和对比

### 1. 验证 stage1 闭环

```bash
npm run stage1
```

你应该看到：

- 先调用 `run_bash`
- 再调用 `read_file`
- 最后模型用中文解释工具调用闭环

这一步主要是确认：

- tool call 能被应用解析
- 工具返回能回到模型
- 模型会根据工具结果继续下一轮

### 2. 验证本地 MCP Server

```bash
npm run mcp:server
```

这会启动真实的 `stdio` MCP Server，适合后续接 MCP Inspector 或编辑器客户端。

如果你想验证不依赖子进程 I/O 的协议逻辑，跑：

```bash
npm run mcp:demo
```

它会用 `InMemoryTransport` 在单进程内演示：

- tools
- resources
- prompts
- state

### 3. 验证 stage3 混合调度

```bash
npm run stage3
```

这一步验证：

- 本地工具和 MCP 工具可以同时出现在一个 tool loop 里
- MCP 工具会被统一命名成 `mcp__...`
- 同一个 dispatcher 可以处理本地 handler 和 MCP handler

### 4. 验证 benchmark 的单次对比

建议先跑小规模：

```bash
node src/benchmark/run.js --mode both --runs 1
```

然后比较生成的：

- raw JSONL trace
- summary JSON
- summary markdown

对比重点看：

- bash 和 mcp 的成功率差多少
- 哪一边更常出现 `wrong_tool_sequence`
- 哪一边更常出现 `semantic_paraphrase_mismatch`
- 哪一边更容易出现无效 tool call

### 5. 验证真实 stdio MCP server 路径

```bash
node --test tests/benchmark/mcp-stdio-smoke.test.js
```

这一步很重要，因为主 benchmark 默认为了稳定性走 `InMemoryTransport`，但这个 smoke test 会额外确认：

- 真实 `stdio` server 能启动
- client 能列出 tools
- client 能成功调用 benchmark MCP tool

### 6. 验证 provider matrix

先跑仓库内置的双 provider 配置：

```bash
npm run benchmark:matrix:deepseek-moonshot
```

如果你想看更通用的 matrix 形态，跑：

```bash
node src/benchmark/matrix-run.js --providers-file benchmark.providers.example.json --runs 3 --mode both
```

如果你要在多个 OpenAI-compatible 端点之间做对比，这个命令会为每个 provider 生成独立的 benchmark 结果，然后汇总成一个 provider 对比 markdown。
如果某个 provider 超时或报错，matrix 会保留已经完成的 provider 结果，并把 provider-level error 写进报告。

### 7. 验证自定义模型端点

如果你要用 OpenRouter 或其他 OpenAI-compatible 端点，可以先设置环境变量，再跑同一套 matrix：

```bash
export OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
export OPENROUTER_API_KEY=your-key
node src/benchmark/matrix-run.js --providers-file benchmark.providers.example.json --runs 3 --mode both
```

如果你想把 OpenRouter 单独写进 provider manifest，把 `apiKeyEnv` 设成 `OPENROUTER_API_KEY`，`baseURL` 设成你的兼容端点即可。

## 如何判断结果是否可信

建议按这个顺序看：

1. 先确认 `tests/benchmark/mcp-stdio-smoke.test.js` 过了，证明真实 server 路径没坏
2. 再看 `node src/benchmark/run.js --mode both --runs 1` 的 summary，确认 raw trace / summary 能正常落盘
3. 再把 `runs` 提高到 3 或 5，观察趋势而不是单点结果
4. 再跑 provider matrix，比不同 provider 的相对表现
5. 如果要排查具体端点，先单独跑 `benchmark:matrix:deepseek-moonshot` 或自定义 provider manifest

如果结果波动很大，优先怀疑：

- 模型端点不稳定
- API key / base URL 配置错了
- 某个 provider 的 system prompt / tool selection 行为和另一个不一致

## 可配置项

### 1. 模型和 API 配置

stage1 / stage3 / benchmark 默认都走 OpenAI-compatible client，配置来源如下：

- `DEEPSEEK_API_KEY`
- `OPENAI_API_KEY`
- `DEEPSEEK_BASE_URL`
- `DEEPSEEK_MODEL`
- `OPENROUTER_BASE_URL` 和 `OPENROUTER_API_KEY`，如果你要接 OpenRouter 这类 OpenAI-compatible 端点

benchmark 还支持显式 override：

- `--base-url`
- `--api-key`
- `--api-key-env`
- `--model`
- `--provider-label`

优先级大致是：

1. 显式命令行 override
2. provider manifest / 传入的 override
3. 环境变量
4. 代码默认值

### 2. benchmark provider manifest

`benchmark.providers.example.json` 展示了 provider matrix 需要的字段：

- `providerLabel`
- `baseURL`
- `model`
- 可选 `apiKey`
- 可选 `apiKeyEnv`

如果你接 OpenRouter 或其他兼容端点，通常只要把 `baseURL` 和 `apiKeyEnv` 换成对应值即可，例如 `OPENROUTER_BASE_URL` / `OPENROUTER_API_KEY`。

实际跑 matrix 时可用：

```bash
node src/benchmark/matrix-run.js --providers-file <your-file>.json
```

### 3. benchmark CLI 的本地 mock API

`src/benchmark/run.js` 在跑 `bash` 模式时会自动启动本地 mock API，不需要你手动配置端口。

CLI 读取的环境变量是：

- `BENCHMARK_API_BASE_URL`

默认值是：

- `http://127.0.0.1:4010`

### 4. stage1 工具边界

`src/stage1/tools.js` 里的两个关键限制是：

- Bash 命令白名单
- 文件读取必须留在工作区内

另外还有两个硬限制：

- `TOOL_TIMEOUT_MS`
- `MAX_FILE_BYTES`

它们定义在 `src/stage1/config.js`。

### 5. MCP server 默认状态文件

`src/mcp/server.js` 默认把状态存到：

- `.data/mcp-state.json`

如果你要做隔离测试或换目录，可以看 `createServerRuntime(statePath)` 的参数。

### 6. benchmark 跑多少次

`src/benchmark/run.js` 和 `src/benchmark/matrix-run.js` 都支持 `--runs`。

建议：

- 先用 `--runs 1` 做快速冒烟
- 再用 `--runs 3` 或 `--runs 5` 看稳定趋势

### 7. benchmark 模式

`--mode` 支持：

- `bash`
- `mcp`
- `both`

如果你只想单独看某一侧，优先用单模式；要做对照时用 `both`。

## 一句话版结论

- `stage1` 看的是“模型发出工具调用后，应用如何执行并回传”
- `mcp` 看的是“能力如何通过协议标准化暴露”
- `benchmark` 看的是“同一任务在 Bash 和 MCP 两种工具接口下，模型表现有什么差异”
