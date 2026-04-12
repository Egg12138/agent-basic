# MCP vs Bash Benchmark Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a repeatable benchmark that compares weak-model performance and stability when completing the same "fetch data and explain its meaning" tasks through Bash/CLI tool calling versus MCP tools, using `DEEPSEEK_BASE_URL` and `DEEPSEEK_API_KEY`.

**Architecture:** Keep the business logic constant and vary only the tool interface. A local mock data API serves deterministic datasets with built-in gold facts. The Bash path calls a real CLI over the existing tool loop, while the MCP path exposes typed MCP tools from the real local MCP server runtime backed by the same dataset and interpretation modules. The main benchmark uses the real MCP runtime over `InMemoryTransport` to isolate interface effects from process jitter, and a separate end-to-end verification starts the same local MCP server over `stdio` to prove the benchmark tools also work through a real server process. A benchmark harness runs both modes over the same prompt suite for multiple repetitions, logs traces, scores outcomes with rule-based evaluators, and emits summary statistics.

**Tech Stack:** Node.js 22, `openai`, `@modelcontextprotocol/sdk`, `zod`, built-in `node:test`, local HTTP server, JSONL/JSON reports.

**Assumption:** The user’s “CIL” means “CLI”. If that is wrong, rename the benchmark binary without changing the architecture.

### Task 1: Benchmark Spec And Scenario Matrix

**Files:**
- Create: `docs/explanations/mcp-vs-bash-benchmark-design.md`
- Create: `src/benchmark/scenarios.js`
- Create: `tests/benchmark/scenarios.test.js`

**Step 1: Write the failing test**

Create a test that asserts every scenario declares:
- `id`
- `datasetId`
- `prompt`
- `requiredFacts`
- `forbiddenClaims`
- `expectedToolPath`

Also assert both benchmark modes reuse the same scenario IDs.

**Step 2: Run test to verify it fails**

Run: `node --test tests/benchmark/scenarios.test.js`
Expected: FAIL because scenario definitions do not exist.

**Step 3: Write minimal implementation**

Define 6-10 deterministic scenarios across three difficulty tiers:
- `single-fetch`: fetch one dataset and state the main conclusion
- `compare-and-explain`: fetch one dataset and explain a trend or anomaly
- `follow-up-recovery`: handle a malformed or incomplete first attempt, then recover

Use synthetic domains with explicit facts, for example:

```js
{
  id: "sales-region-shift",
  datasetId: "sales-region-shift",
  prompt: "获取 sales-region-shift 数据，并用中文解释最值得关注的变化。",
  requiredFacts: ["APAC grew fastest", "North America declined"],
  forbiddenClaims: ["Europe declined"],
  expectedToolPath: ["fetch", "interpret"]
}
```

**Step 4: Run test to verify it passes**

Run: `node --test tests/benchmark/scenarios.test.js`
Expected: PASS.

**Step 5: Commit**

```bash
git add docs/explanations/mcp-vs-bash-benchmark-design.md src/benchmark/scenarios.js tests/benchmark/scenarios.test.js
git commit -m "docs: define benchmark scenario matrix"
```

### Task 2: Shared Data Fixtures And Interpretation Logic

**Files:**
- Create: `src/benchmark/data/datasets.js`
- Create: `src/benchmark/data/analysis.js`
- Create: `src/benchmark/data/service.js`
- Create: `tests/benchmark/data-service.test.js`

**Step 1: Write the failing test**

Create a test that verifies:
- fetching a dataset by ID returns stable JSON
- interpreting a dataset returns the expected summary facts
- unknown dataset IDs produce structured errors

Use an assertion like:

```js
assert.deepEqual(result.keyFindings, [
  "APAC grew fastest",
  "North America declined"
]);
```

**Step 2: Run test to verify it fails**

Run: `node --test tests/benchmark/data-service.test.js`
Expected: FAIL because the shared service layer does not exist.

**Step 3: Write minimal implementation**

Implement a shared module that both Bash/CLI and MCP will call. Keep all benchmark truth here:
- static datasets
- derived summaries
- normalized error objects

Design the API as:

```js
await fetchDataset(datasetId)
await interpretDataset(datasetId)
await fetchAndInterpret(datasetId)
```

Return machine-checkable payloads:

```js
{
  ok: true,
  datasetId: "sales-region-shift",
  rows: [...],
  keyFindings: ["APAC grew fastest", "North America declined"]
}
```

**Step 4: Run test to verify it passes**

Run: `node --test tests/benchmark/data-service.test.js`
Expected: PASS.

**Step 5: Commit**

```bash
git add src/benchmark/data/datasets.js src/benchmark/data/analysis.js src/benchmark/data/service.js tests/benchmark/data-service.test.js
git commit -m "feat: add shared benchmark data service"
```

### Task 3: Local Mock API And Test CLI

**Files:**
- Create: `src/benchmark/mock-api.js`
- Create: `src/benchmark/cli/benchmark-cli.js`
- Create: `tests/benchmark/cli-contract.test.js`
- Modify: `package.json`

**Step 1: Write the failing test**

Create a CLI contract test that shells out to the new binary and verifies:
- `fetch <datasetId>` prints raw JSON only
- `interpret <datasetId>` prints structured interpretation JSON
- unknown commands exit non-zero with a stable error payload

Assert exact fields in stdout.

**Step 2: Run test to verify it fails**

Run: `node --test tests/benchmark/cli-contract.test.js`
Expected: FAIL because the CLI and mock API do not exist.

**Step 3: Write minimal implementation**

Create a lightweight local HTTP API to simulate “remote data fetch” without introducing internet variance. Expose endpoints like:
- `GET /datasets/:id`
- `GET /interpret/:id`

Create a CLI wrapper:

```bash
node src/benchmark/cli/benchmark-cli.js fetch sales-region-shift
node src/benchmark/cli/benchmark-cli.js interpret sales-region-shift
```

The CLI should call the mock API and print JSON to stdout. Add scripts:
- `benchmark:api`
- `benchmark:cli`

**Step 4: Run test to verify it passes**

Run: `node --test tests/benchmark/cli-contract.test.js`
Expected: PASS.

**Step 5: Commit**

```bash
git add src/benchmark/mock-api.js src/benchmark/cli/benchmark-cli.js tests/benchmark/cli-contract.test.js package.json
git commit -m "feat: add benchmark mock api and cli"
```

### Task 4: Bash Tool Surface For The Benchmark

**Files:**
- Create: `src/benchmark/bash-tools.js`
- Create: `src/benchmark/bash-tool-definitions.js`
- Create: `tests/benchmark/bash-tools.test.js`

**Step 1: Write the failing test**

Create tests that verify:
- only benchmark allow-list commands are executable
- command generation is deterministic
- tool results preserve raw stdout and structured parse status

**Step 2: Run test to verify it fails**

Run: `node --test tests/benchmark/bash-tools.test.js`
Expected: FAIL because the Bash benchmark tool layer does not exist.

**Step 3: Write minimal implementation**

Do not overload the teaching-stage `run_bash` tool. Instead, add a benchmark-specific Bash surface that intentionally makes the model assemble shell commands:

```js
run_benchmark_bash({ command: "node src/benchmark/cli/benchmark-cli.js fetch sales-region-shift" })
```

Return both shell-level and parsed results:

```js
{
  ok: true,
  command,
  stdout,
  stderr,
  parsedJson: {...}
}
```

This preserves a fair comparison:
- Bash path: model must choose valid command strings
- MCP path: model gets typed tool names and arguments

**Step 4: Run test to verify it passes**

Run: `node --test tests/benchmark/bash-tools.test.js`
Expected: PASS.

**Step 5: Commit**

```bash
git add src/benchmark/bash-tools.js src/benchmark/bash-tool-definitions.js tests/benchmark/bash-tools.test.js
git commit -m "feat: add benchmark bash tool surface"
```

### Task 5: MCP Extension For The Same Capability

**Files:**
- Modify: `src/mcp/server.js`
- Modify: `tests/mcp/server-shape.test.js`
- Create: `tests/benchmark/mcp-tools.test.js`

**Step 1: Write the failing test**

Extend the MCP shape test to assert new benchmark tools are exposed:
- `fetch_benchmark_dataset`
- `interpret_benchmark_dataset`
- `fetch_and_interpret_benchmark_dataset`

Also add an integration test that calls the tools through an in-memory MCP client and verifies they return the same findings as the shared service.

**Step 2: Run test to verify it fails**

Run: `node --test tests/mcp/server-shape.test.js tests/benchmark/mcp-tools.test.js`
Expected: FAIL because the tools are not registered yet.

**Step 3: Write minimal implementation**

Register MCP tools with typed input schemas:

```js
{
  datasetId: z.string().min(1)
}
```

Return structured content that matches the Bash parsed JSON as closely as possible. Keep the underlying handler logic shared with Task 2.

This task must extend the real local MCP server in [server.js](/home/egg/playground/agents/src/mcp/server.js), not a benchmark-only fake server.

Optionally add a benchmark resource:
- `benchmark://datasets`

Do not make the resource required for the first benchmark pass.

**Step 4: Run test to verify it passes**

Run: `node --test tests/mcp/server-shape.test.js tests/benchmark/mcp-tools.test.js`
Expected: PASS.

**Step 5: Commit**

```bash
git add src/mcp/server.js tests/mcp/server-shape.test.js tests/benchmark/mcp-tools.test.js
git commit -m "feat: extend mcp server with benchmark dataset tools"
```

### Task 6: Agent Runners For Bash And MCP Modes

**Files:**
- Create: `src/benchmark/runners/bash-runner.js`
- Create: `src/benchmark/runners/mcp-runner.js`
- Create: `tests/benchmark/runners.test.js`

**Step 1: Write the failing test**

Create tests using a fake chat client that verify:
- Bash mode injects only benchmark Bash tools
- MCP mode discovers MCP tools and normalizes names correctly
- both runners emit a common trace shape

Trace shape:

```js
{
  scenarioId,
  mode,
  rounds,
  toolCalls: [...],
  finalText
}
```

**Step 2: Run test to verify it fails**

Run: `node --test tests/benchmark/runners.test.js`
Expected: FAIL because the mode-specific runners do not exist.

**Step 3: Write minimal implementation**

Reuse the existing OpenAI-compatible loop from `src/stage1/agent-loop.js`.

`bash-runner.js`:
- uses `DEEPSEEK_BASE_URL`, `DEEPSEEK_API_KEY`, `DEEPSEEK_MODEL`
- passes only benchmark Bash tools

`mcp-runner.js`:
- spins up the real local MCP server runtime
- connects through `InMemoryTransport`
- lists MCP tools
- converts them into chat tools
- passes only benchmark MCP tools

Normalize both runners to produce the same benchmark record format.

**Step 4: Run test to verify it passes**

Run: `node --test tests/benchmark/runners.test.js`
Expected: PASS.

**Step 5: Commit**

```bash
git add src/benchmark/runners/bash-runner.js src/benchmark/runners/mcp-runner.js tests/benchmark/runners.test.js
git commit -m "feat: add benchmark agent runners"
```

### Task 7: Multi-Round Harness And Statistics

**Files:**
- Create: `src/benchmark/harness.js`
- Create: `src/benchmark/stats.js`
- Create: `src/benchmark/report.js`
- Create: `src/benchmark/run.js`
- Create: `tests/benchmark/stats.test.js`
- Modify: `package.json`

**Step 1: Write the failing test**

Create stats tests that verify aggregation across repeated runs:
- success rate by mode
- invalid tool call rate
- average rounds
- average tools per successful task
- fact coverage
- contradiction rate

Use a fixture like:

```js
[
  { mode: "bash", success: false, invalidToolCalls: 1, factCoverage: 0.5 },
  { mode: "mcp", success: true, invalidToolCalls: 0, factCoverage: 1.0 }
]
```

**Step 2: Run test to verify it fails**

Run: `node --test tests/benchmark/stats.test.js`
Expected: FAIL because the aggregation layer does not exist.

**Step 3: Write minimal implementation**

Build a harness that:
- starts the mock API once
- runs every scenario in both modes
- repeats each scenario `N` times, default `N=5`
- writes raw traces to `.data/benchmark/<timestamp>.jsonl`
- writes summary JSON and markdown tables

Metrics:
- `taskSuccessRate`
- `toolSelectionAccuracy`
- `invalidToolCallRate`
- `meanRoundsToFinish`
- `meanToolCalls`
- `factCoverage`
- `forbiddenClaimRate`
- `recoverableFailureRate`

Add CLI entrypoint examples:

```bash
node src/benchmark/run.js --mode bash --runs 5
node src/benchmark/run.js --mode mcp --runs 5
node src/benchmark/run.js --mode both --runs 5
```

Add scripts:
- `benchmark:bash`
- `benchmark:mcp`
- `benchmark:compare`

**Step 4: Run test to verify it passes**

Run: `node --test tests/benchmark/stats.test.js`
Expected: PASS.

**Step 5: Commit**

```bash
git add src/benchmark/harness.js src/benchmark/stats.js src/benchmark/report.js src/benchmark/run.js tests/benchmark/stats.test.js package.json
git commit -m "feat: add benchmark harness and statistics"
```

### Task 8: End-To-End Verification And Teaching Notes

**Files:**
- Modify: `README.md`
- Create: `docs/explanations/mcp-vs-bash-results-template.md`
- Create: `tests/benchmark/mcp-stdio-smoke.test.js`

**Step 1: Write the failing test**

No new automated test. Verification here is runtime evidence plus docs.

**Step 2: Run the targeted test suite**

Run: `node --test tests/benchmark/*.test.js tests/mcp/server-shape.test.js tests/stage1/agent-loop.test.js`
Expected: PASS.

**Step 3: Run the real stdio MCP smoke test**

Run: `node --test tests/benchmark/mcp-stdio-smoke.test.js`
Expected:
- the process `node src/mcp/server.js` starts successfully
- a client connects over `stdio`
- benchmark MCP tools are listed
- at least one benchmark MCP tool call returns the expected structured payload

**Step 4: Run the benchmark compare command**

Run: `node src/benchmark/run.js --mode both --runs 3`
Expected:
- raw trace file created under `.data/benchmark/`
- summary JSON created
- markdown table shows Bash vs MCP side-by-side

The benchmark compare run should use:
- `bash`: benchmark Bash tool surface
- `mcp`: real local MCP runtime over `InMemoryTransport`

**Step 5: Validate the expected interpretation**

Confirm the resulting report can answer:
- whether MCP yields higher first-try tool correctness
- whether Bash yields more invalid command attempts
- whether weak-model failures are mostly schema-selection failures or reasoning failures

**Step 6: Update docs**

Document:
- required env vars
- how to start the mock API
- how to run single-mode and dual-mode comparisons
- that the main benchmark uses real MCP tools over `InMemoryTransport`
- how to run the separate `stdio` smoke test against the real local MCP server process
- how to interpret the summary metrics

**Step 7: Commit**

```bash
git add README.md docs/explanations/mcp-vs-bash-results-template.md tests/benchmark/mcp-stdio-smoke.test.js .data/benchmark
git commit -m "docs: add benchmark usage and interpretation guide"
```

### Verification Checklist

Before calling the work complete, run:

```bash
node --test
npm run mcp:demo
node src/benchmark/run.js --mode both --runs 3
```

Expected final outcome:
- existing teaching demos still pass
- new benchmark artifacts are reproducible
- Bash and MCP results are comparable because they share one dataset and analysis backend
- the main comparison uses the real local MCP server runtime, not a mock MCP implementation
- the same benchmark MCP tools are validated again through a real `stdio` server process
- the report clearly distinguishes interface failures from reasoning failures
