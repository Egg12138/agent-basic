import test from "node:test";
import assert from "node:assert/strict";

import { extractFunctionCalls, serializeToolResult } from "../../src/stage1/agent-loop.js";
import { runBashTool, readFileTool } from "../../src/stage1/tools.js";

test("extractFunctionCalls returns normalized tool calls from response output", () => {
  const response = {
    output: [
      {
        type: "function_call",
        name: "run_bash",
        call_id: "call-1",
        arguments: "{\"command\":\"pwd\"}"
      },
      {
        type: "message",
        content: [{ type: "output_text", text: "ignored" }]
      }
    ]
  };

  assert.deepEqual(extractFunctionCalls(response), [
    {
      name: "run_bash",
      callId: "call-1",
      arguments: { command: "pwd" }
    }
  ]);
});

test("serializeToolResult creates a chat-completions tool message payload", () => {
  assert.deepEqual(
    serializeToolResult("call-1", { ok: true, stdout: "/tmp/demo" }),
    {
      role: "tool",
      tool_call_id: "call-1",
      content: "{\"ok\":true,\"stdout\":\"/tmp/demo\"}"
    }
  );
});

test("runBashTool executes allow-listed commands only", async () => {
  const result = await runBashTool({ command: "pwd" });
  assert.equal(result.ok, true);
  assert.match(result.stdout, /\/home\/egg\/playground\/agents/);

  const denied = await runBashTool({ command: "rm -rf /tmp/nope" });
  assert.equal(denied.ok, false);
  assert.match(denied.error, /not allowed/);
});

test("readFileTool returns file contents from the workspace", async () => {
  const result = await readFileTool({ path: "README.md" });
  assert.equal(result.ok, true);
  assert.match(result.content, /Agent Learning Playground/);
});
