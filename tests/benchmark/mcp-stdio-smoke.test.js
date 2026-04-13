import test from "node:test";
import assert from "node:assert/strict";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

test("benchmark MCP tools are reachable through a real stdio server process", async () => {
  const transport = new StdioClientTransport({
    command: "node",
    args: ["src/mcp/server.js"],
    cwd: process.cwd(),
    stderr: "pipe",
    env: {
      ...process.env
    }
  });

  const client = new Client({
    name: "benchmark-stdio-smoke",
    version: "0.1.0"
  });

  await client.connect(transport);

  const tools = await client.listTools();
  assert.ok(tools.tools.some((tool) => tool.name === "fetch_benchmark_dataset"));

  const result = await client.callTool({
    name: "fetch_benchmark_dataset",
    arguments: {
      datasetId: "sales-region-shift"
    }
  });

  assert.equal(result.isError, false);
  assert.equal(result.structuredContent.datasetId, "sales-region-shift");

  await transport.close();
});
