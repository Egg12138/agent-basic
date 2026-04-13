import test from "node:test";
import assert from "node:assert/strict";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";

import { createServerRuntime } from "../../src/mcp/server.js";

test("benchmark dataset tools are available through the real local MCP server runtime", async () => {
  const { server } = await createServerRuntime();
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

  await server.connect(serverTransport);

  const client = new Client({
    name: "benchmark-mcp-test-client",
    version: "0.1.0"
  });

  await client.connect(clientTransport);

  const tools = await client.listTools();
  assert.ok(tools.tools.some((tool) => tool.name === "fetch_benchmark_dataset"));
  assert.ok(tools.tools.some((tool) => tool.name === "interpret_benchmark_dataset"));
  assert.ok(tools.tools.some((tool) => tool.name === "fetch_and_interpret_benchmark_dataset"));

  const result = await client.callTool({
    name: "fetch_and_interpret_benchmark_dataset",
    arguments: {
      datasetId: "sales-region-shift"
    }
  });

  assert.equal(result.isError, false);
  assert.equal(result.structuredContent.datasetId, "sales-region-shift");
  assert.deepEqual(result.structuredContent.keyFindings, [
    "APAC grew fastest",
    "North America declined"
  ]);

  await clientTransport.close();
});
