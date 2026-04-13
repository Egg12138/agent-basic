import test from "node:test";
import assert from "node:assert/strict";

import { startMockBenchmarkApi } from "../../src/benchmark/mock-api.js";
import {
  buildBenchmarkCliCommand,
  createBenchmarkBashToolHandler,
  parseBenchmarkCommand
} from "../../src/benchmark/bash-tools.js";

test("buildBenchmarkCliCommand returns a deterministic benchmark CLI command", () => {
  assert.equal(
    buildBenchmarkCliCommand("fetch", "sales-region-shift"),
    "node src/benchmark/cli/benchmark-cli.js fetch sales-region-shift"
  );
});

test("parseBenchmarkCommand accepts allow-listed CLI invocations only", () => {
  assert.deepEqual(parseBenchmarkCommand("node src/benchmark/cli/benchmark-cli.js interpret sales-region-shift"), {
    ok: true,
    commandName: "interpret",
    datasetId: "sales-region-shift"
  });

  assert.deepEqual(parseBenchmarkCommand("rm -rf /tmp/nope"), {
    ok: false,
    error: "Command not allowed: rm -rf /tmp/nope"
  });
});

test("benchmark bash tool preserves raw stdout and parsed json", async (t) => {
  const server = await startMockBenchmarkApi({ port: 0 });
  t.after(async () => {
    await server.close();
  });

  const runBenchmarkBashTool = createBenchmarkBashToolHandler({
    env: {
      BENCHMARK_API_BASE_URL: server.baseUrl
    }
  });

  const result = await runBenchmarkBashTool({
    command: buildBenchmarkCliCommand("fetch", "sales-region-shift")
  });

  assert.equal(result.ok, true);
  assert.equal(result.command, "node src/benchmark/cli/benchmark-cli.js fetch sales-region-shift");
  assert.equal(typeof result.stdout, "string");
  assert.equal(result.parsedJson?.datasetId, "sales-region-shift");
  assert.ok(Array.isArray(result.parsedJson?.rows));
});
