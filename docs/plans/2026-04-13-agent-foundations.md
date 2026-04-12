# Agent Foundations Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a beginner-friendly project that demonstrates a minimal OpenAI SDK tool-calling loop and a local MCP server with persistent state.

**Architecture:** Use a small Node.js ESM project. Stage 1 implements an application-controlled Responses API loop with local Bash and file tools. Stage 2 implements a stdio MCP server with a domain state store, then exercises it with a local client.

**Tech Stack:** Node.js 22, `openai`, `@modelcontextprotocol/sdk`, `zod`, built-in `node:test`

### Task 1: Project Skeleton

**Files:**
- Create: `package.json`
- Create: `README.md`
- Create: `docs/teaching-plan.md`
- Create: `docs/explanations/stage1-openai-tool-loop.md`
- Create: `docs/explanations/stage2-mcp-server.md`

**Step 1: Write the failing test**

Create a minimal test file import that references missing stage modules.

**Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL because stage modules do not exist yet.

**Step 3: Write minimal implementation**

Add the project metadata and documentation files.

**Step 4: Run test to verify it still fails for missing runtime code**

Run: `npm test`
Expected: FAIL because code modules are still missing.

### Task 2: Stage 1 Tool Loop

**Files:**
- Create: `src/stage1/config.js`
- Create: `src/stage1/tool-definitions.js`
- Create: `src/stage1/tools.js`
- Create: `src/stage1/agent-loop.js`
- Create: `src/stage1/demo.js`
- Test: `tests/stage1/agent-loop.test.js`

**Step 1: Write the failing test**

Assert that function-call outputs are extracted and converted into tool executions.

**Step 2: Run test to verify it fails**

Run: `npm test -- tests/stage1/agent-loop.test.js`
Expected: FAIL because parser and executor do not exist.

**Step 3: Write minimal implementation**

Implement tool schemas, tool parsing, local execution, and the iterative loop.

**Step 4: Run test to verify it passes**

Run: `npm test -- tests/stage1/agent-loop.test.js`
Expected: PASS.

### Task 3: Stage 2 State Layer

**Files:**
- Create: `src/mcp/state/store.js`
- Test: `tests/mcp/state-store.test.js`

**Step 1: Write the failing test**

Assert note creation, todo completion, and persistence behavior.

**Step 2: Run test to verify it fails**

Run: `npm test -- tests/mcp/state-store.test.js`
Expected: FAIL because state store is missing.

**Step 3: Write minimal implementation**

Implement JSON persistence, event recording, and derived stats.

**Step 4: Run test to verify it passes**

Run: `npm test -- tests/mcp/state-store.test.js`
Expected: PASS.

### Task 4: Stage 2 MCP Bindings

**Files:**
- Create: `src/mcp/server.js`
- Create: `src/mcp/demo-client.js`
- Test: `tests/mcp/server-shape.test.js`

**Step 1: Write the failing test**

Assert that the server exposure layer returns descriptors for tools, resources, and prompts.

**Step 2: Run test to verify it fails**

Run: `npm test -- tests/mcp/server-shape.test.js`
Expected: FAIL because bindings are missing.

**Step 3: Write minimal implementation**

Implement MCP server registration and a local demo client.

**Step 4: Run test to verify it passes**

Run: `npm test -- tests/mcp/server-shape.test.js`
Expected: PASS.

### Task 5: Verification

**Files:**
- Verify runtime using the files above

**Step 1: Run the full test suite**

Run: `npm test`
Expected: PASS.

**Step 2: Run the stage demos**

Run: `npm run stage1`
Expected: model performs `run_bash`, then `read_file`, then gives a final summary.

Run: `npm run mcp:demo`
Expected: client connects over stdio, lists tools/resources/prompts, mutates state, and reads it back.
