import test from "node:test";
import assert from "node:assert/strict";

import {
  fetchAndInterpretDataset,
  fetchBenchmarkDataset,
  interpretBenchmarkDataset
} from "../../src/benchmark/data/service.js";

test("fetchBenchmarkDataset returns a stable dataset payload", async () => {
  const result = await fetchBenchmarkDataset("sales-region-shift");

  assert.equal(result.ok, true);
  assert.equal(result.datasetId, "sales-region-shift");
  assert.ok(Array.isArray(result.rows));
  assert.equal(result.rows.length, 4);
});

test("interpretBenchmarkDataset returns derived key findings", async () => {
  const result = await interpretBenchmarkDataset("sales-region-shift");

  assert.equal(result.ok, true);
  assert.deepEqual(result.keyFindings, ["APAC grew fastest", "North America declined"]);
});

test("fetchAndInterpretDataset combines raw rows and interpretation", async () => {
  const result = await fetchAndInterpretDataset("retention-plan-compare");

  assert.equal(result.ok, true);
  assert.equal(result.datasetId, "retention-plan-compare");
  assert.ok(Array.isArray(result.rows));
  assert.ok(Array.isArray(result.keyFindings));
  assert.match(result.summary, /Pro retention dropped most/);
});

test("unknown dataset ids return a structured error", async () => {
  const result = await fetchBenchmarkDataset("missing-dataset");

  assert.equal(result.ok, false);
  assert.equal(result.error.code, "DATASET_NOT_FOUND");
  assert.match(result.error.message, /missing-dataset/);
});
