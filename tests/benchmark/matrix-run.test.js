import test from "node:test";
import assert from "node:assert/strict";

import { parseMatrixArgs } from "../../src/benchmark/matrix-run.js";

test("parseMatrixArgs reads providers file, runs, and mode overrides", () => {
  const args = parseMatrixArgs([
    "--providers-file",
    "configs/providers.json",
    "--runs",
    "4",
    "--mode",
    "both",
    "--provider-timeout-ms",
    "60000"
  ]);

  assert.deepEqual(args, {
    providersFile: "configs/providers.json",
    runs: 4,
    mode: "both",
    providerTimeoutMs: 60000
  });
});
