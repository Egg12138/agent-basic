import test from "node:test";
import assert from "node:assert/strict";

import { benchmarkModes, scenarios } from "../../src/benchmark/scenarios.js";

test("benchmark scenarios declare the required comparison shape", () => {
  assert.deepEqual(benchmarkModes, ["bash", "mcp"]);
  assert.ok(scenarios.length >= 6);

  for (const scenario of scenarios) {
    assert.equal(typeof scenario.id, "string");
    assert.equal(typeof scenario.datasetId, "string");
    assert.equal(typeof scenario.prompt, "string");
    assert.ok(Array.isArray(scenario.requiredFacts));
    assert.ok(Array.isArray(scenario.forbiddenClaims));
    assert.ok(Array.isArray(scenario.expectedToolPath));
    assert.ok(scenario.requiredFacts.length > 0);
    assert.ok(scenario.expectedToolPath.length > 0);
  }

  const scenarioIds = scenarios.map((scenario) => scenario.id);
  assert.equal(new Set(scenarioIds).size, scenarioIds.length);
});
