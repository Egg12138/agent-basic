import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";

import { runProviderMatrix } from "../../src/benchmark/matrix.js";

test("runProviderMatrix executes the benchmark harness for each provider and writes a comparison report", async () => {
  const calls = [];
  const outputDir = await mkdtemp(path.join(tmpdir(), "benchmark-matrix-"));

  const result = await runProviderMatrix({
    providers: [
      {
        providerLabel: "provider-a",
        baseURL: "https://a.example/v1",
        model: "model-a"
      },
      {
        providerLabel: "provider-b",
        baseURL: "https://b.example/v1",
        model: "model-b",
        apiKeyEnv: "PROVIDER_B_KEY"
      }
    ],
    mode: "both",
    runs: 2,
    outputDir,
    runHarness: async (options) => {
      calls.push(options);
      return {
        runId: `run-${options.modelConfig.providerLabel}`,
        summary: {
          byMode: {
            bash: {
              taskSuccessRate: 0,
              invalidToolCallRate: 0.5,
              primaryFailureReasons: {
                wrong_tool_sequence: 2
              }
            },
            mcp: {
              taskSuccessRate: 0.5,
              invalidToolCallRate: 0,
              primaryFailureReasons: {
                semantic_paraphrase_mismatch: 1
              }
            }
          }
        }
      };
    }
  });

  assert.equal(calls.length, 2);
  assert.equal(calls[0].modelConfig.providerLabel, "provider-a");
  assert.equal(calls[1].modelConfig.apiKeyEnv, "PROVIDER_B_KEY");
  assert.ok(result.markdownPath.endsWith(".providers.md"));

  const markdown = await readFile(result.markdownPath, "utf8");
  assert.match(markdown, /Provider Comparison/);
  assert.match(markdown, /provider-a/);
  assert.match(markdown, /provider-b/);
});

test("runProviderMatrix preserves successful providers when one provider run fails", async () => {
  const outputDir = await mkdtemp(path.join(tmpdir(), "benchmark-matrix-"));

  const result = await runProviderMatrix({
    providers: [
      {
        providerLabel: "provider-a",
        baseURL: "https://a.example/v1",
        model: "model-a"
      },
      {
        providerLabel: "provider-b",
        baseURL: "https://b.example/v1",
        model: "model-b"
      }
    ],
    mode: "both",
    runs: 1,
    outputDir,
    runHarness: async (options) => {
      if (options.modelConfig.providerLabel === "provider-b") {
        throw new Error("Provider request failed");
      }

      return {
        runId: "run-provider-a",
        summary: {
          byMode: {
            bash: {
              taskSuccessRate: 0,
              invalidToolCallRate: 0.5,
              primaryFailureReasons: {
                wrong_tool_sequence: 2
              }
            },
            mcp: {
              taskSuccessRate: 0.5,
              invalidToolCallRate: 0,
              primaryFailureReasons: {
                semantic_paraphrase_mismatch: 1
              }
            }
          }
        }
      };
    }
  });

  assert.equal(result.results.length, 2);
  assert.equal(result.results[0].providerLabel, "provider-a");
  assert.equal(result.results[1].providerLabel, "provider-b");
  assert.equal(result.results[1].error.message, "Provider request failed");

  const markdown = await readFile(result.markdownPath, "utf8");
  assert.match(markdown, /provider-b/);
  assert.match(markdown, /Provider request failed/);
});

test("runProviderMatrix marks a provider as timed out when its run exceeds the provider timeout", async () => {
  const outputDir = await mkdtemp(path.join(tmpdir(), "benchmark-matrix-"));

  const result = await runProviderMatrix({
    providers: [
      {
        providerLabel: "provider-a",
        baseURL: "https://a.example/v1",
        model: "model-a"
      }
    ],
    mode: "both",
    runs: 1,
    outputDir,
    providerTimeoutMs: 10,
    runHarness: async () => {
      await new Promise((resolve) => setTimeout(resolve, 100));
      return {
        runId: "late-run",
        summary: {
          byMode: {}
        }
      };
    }
  });

  assert.equal(result.results.length, 1);
  assert.equal(result.results[0].providerLabel, "provider-a");
  assert.equal(result.results[0].error.message, "Provider run timed out after 10ms");
});
