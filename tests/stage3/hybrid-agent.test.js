import test from "node:test";
import assert from "node:assert/strict";

import {
  convertMcpToolsToChatTools,
  createHybridToolHandlers,
  normalizeMcpToolName
} from "../../src/stage3/hybrid-agent.js";

test("normalizeMcpToolName prefixes MCP tools to avoid collisions", () => {
  assert.equal(normalizeMcpToolName("create_note"), "mcp__create_note");
});

test("convertMcpToolsToChatTools exposes MCP tools as chat-compatible function tools", () => {
  const result = convertMcpToolsToChatTools([
    {
      name: "create_note",
      description: "Create a note",
      inputSchema: {
        type: "object",
        properties: {
          title: { type: "string" }
        },
        required: ["title"]
      }
    }
  ]);

  assert.deepEqual(result, [
    {
      type: "function",
      function: {
        name: "mcp__create_note",
        description: "Create a note",
        parameters: {
          type: "object",
          properties: {
            title: { type: "string" }
          },
          required: ["title"]
        }
      }
    }
  ]);
});

test("createHybridToolHandlers routes local and MCP tools through one dispatcher", async () => {
  const localCalls = [];
  const mcpCalls = [];

  const handlers = createHybridToolHandlers({
    localHandlers: {
      run_bash: async (args) => {
        localCalls.push(args);
        return { ok: true, stdout: "/tmp" };
      }
    },
    mcpClient: {
      async callTool({ name, arguments: args }) {
        mcpCalls.push({ name, args });
        return {
          content: [{ type: "text", text: "Created" }],
          structuredContent: { id: "note-1" }
        };
      }
    }
  });

  const localResult = await handlers.run_bash({ command: "pwd" });
  const mcpResult = await handlers.mcp__create_note({ title: "hello" });

  assert.deepEqual(localCalls, [{ command: "pwd" }]);
  assert.deepEqual(mcpCalls, [{ name: "create_note", args: { title: "hello" } }]);
  assert.deepEqual(localResult, { ok: true, stdout: "/tmp" });
  assert.deepEqual(mcpResult, {
    ok: true,
    name: "create_note",
    content: [{ type: "text", text: "Created" }],
    structuredContent: { id: "note-1" },
    isError: false
  });
});
