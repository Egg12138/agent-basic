import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { startMockBenchmarkApi } from "../../src/benchmark/mock-api.js";

const execFileAsync = promisify(execFile);
const CLI_PATH = new URL("../../src/benchmark/cli/benchmark-cli.js", import.meta.url);

test("benchmark cli fetch prints raw dataset json", async (t) => {
  const server = await startMockBenchmarkApi({ port: 0 });
  t.after(async () => {
    await server.close();
  });

  const { stdout } = await execFileAsync("node", [CLI_PATH.pathname, "fetch", "sales-region-shift"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      BENCHMARK_API_BASE_URL: server.baseUrl
    }
  });

  const payload = JSON.parse(stdout);
  assert.equal(payload.ok, true);
  assert.equal(payload.datasetId, "sales-region-shift");
  assert.ok(Array.isArray(payload.rows));
});

test("benchmark cli interpret prints derived findings json", async (t) => {
  const server = await startMockBenchmarkApi({ port: 0 });
  t.after(async () => {
    await server.close();
  });

  const { stdout } = await execFileAsync("node", [CLI_PATH.pathname, "interpret", "sales-region-shift"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      BENCHMARK_API_BASE_URL: server.baseUrl
    }
  });

  const payload = JSON.parse(stdout);
  assert.equal(payload.ok, true);
  assert.deepEqual(payload.keyFindings, ["APAC grew fastest", "North America declined"]);
});

test("benchmark cli returns a stable error payload for unknown commands", async () => {
  await assert.rejects(
    execFileAsync("node", [CLI_PATH.pathname, "nope", "sales-region-shift"], {
      cwd: process.cwd(),
      env: process.env
    }),
    (error) => {
      const payload = JSON.parse(error.stdout);
      assert.equal(payload.ok, false);
      assert.equal(payload.error.code, "UNKNOWN_COMMAND");
      return true;
    }
  );
});
