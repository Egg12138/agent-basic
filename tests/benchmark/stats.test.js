import test from "node:test";
import assert from "node:assert/strict";

import { aggregateBenchmarkResults, evaluateScenarioTrace } from "../../src/benchmark/stats.js";

test("evaluateScenarioTrace scores fact coverage, forbidden claims, and invalid tool calls", () => {
  const evaluation = evaluateScenarioTrace({
    scenario: {
      id: "sales-region-shift",
      requiredFacts: ["APAC grew fastest", "North America declined"],
      forbiddenClaims: ["Europe declined"],
      expectedToolPath: ["fetch", "interpret"]
    },
    trace: {
      mode: "bash",
      rounds: 2,
      toolCalls: [{ name: "run_benchmark_bash", arguments: { command: "rm -rf /tmp/nope" } }],
      toolResults: [{ ok: false }],
      finalText: JSON.stringify({
        findings: ["APAC grew fastest"],
        explanation_zh: "APAC 增长最快。"
      })
    }
  });

  assert.equal(evaluation.success, false);
  assert.equal(evaluation.invalidToolCalls, 1);
  assert.equal(evaluation.factCoverage, 0.5);
  assert.equal(evaluation.forbiddenClaimRate, 0);
  assert.equal(evaluation.primaryFailureReason, "invalid_tool_call");
  assert.ok(evaluation.failureCategories.includes("invalid_tool_call"));
});

test("evaluateScenarioTrace extracts findings from fenced JSON in the final answer", () => {
  const evaluation = evaluateScenarioTrace({
    scenario: {
      id: "sales-region-shift",
      requiredFacts: ["APAC grew fastest", "North America declined"],
      forbiddenClaims: ["Europe declined"],
      expectedToolPath: ["fetch", "interpret"]
    },
    trace: {
      mode: "mcp",
      rounds: 2,
      toolCalls: [{ name: "mcp__fetch_and_interpret_benchmark_dataset", arguments: { datasetId: "sales-region-shift" } }],
      toolResults: [{ ok: true }],
      finalText: [
        "analysis",
        "```json",
        JSON.stringify({
          findings: ["APAC grew fastest", "North America declined"],
          explanation_zh: "解释"
        }),
        "```"
      ].join("\n")
    }
  });

  assert.equal(evaluation.success, true);
  assert.equal(evaluation.factCoverage, 1);
  assert.deepEqual(evaluation.findings, ["APAC grew fastest", "North America declined"]);
});

test("evaluateScenarioTrace classifies wrong tool sequence when the agent skips the expected interpret step", () => {
  const evaluation = evaluateScenarioTrace({
    scenario: {
      id: "sales-region-shift",
      requiredFacts: ["APAC grew fastest", "North America declined"],
      forbiddenClaims: ["Europe declined"],
      expectedToolPath: ["fetch", "interpret"]
    },
    trace: {
      mode: "bash",
      rounds: 2,
      toolCalls: [
        {
          name: "run_benchmark_bash",
          arguments: {
            command: "node src/benchmark/cli/benchmark-cli.js fetch sales-region-shift"
          }
        }
      ],
      toolResults: [{ ok: true }],
      finalText: JSON.stringify({
        findings: [],
        explanation_zh: "直接总结了数据。"
      })
    }
  });

  assert.equal(evaluation.primaryFailureReason, "wrong_tool_sequence");
  assert.ok(evaluation.failureCategories.includes("wrong_tool_sequence"));
});

test("evaluateScenarioTrace classifies semantic paraphrase mismatch when tool facts were available but the final findings paraphrase them", () => {
  const evaluation = evaluateScenarioTrace({
    scenario: {
      id: "sales-region-shift",
      requiredFacts: ["APAC grew fastest", "North America declined"],
      forbiddenClaims: ["Europe declined"],
      expectedToolPath: ["fetch", "interpret"]
    },
    trace: {
      mode: "mcp",
      rounds: 2,
      toolCalls: [
        {
          name: "mcp__fetch_and_interpret_benchmark_dataset",
          arguments: { datasetId: "sales-region-shift" }
        }
      ],
      toolResults: [
        {
          ok: true,
          result: {
            structuredContent: {
              keyFindings: ["APAC grew fastest", "North America declined"]
            }
          }
        }
      ],
      finalText: JSON.stringify({
        findings: [
          "APAC region shows exceptional growth",
          "North America region experiences negative growth"
        ],
        explanation_zh: "同义改写了事实。"
      })
    }
  });

  assert.equal(evaluation.primaryFailureReason, "semantic_paraphrase_mismatch");
  assert.ok(evaluation.failureCategories.includes("semantic_paraphrase_mismatch"));
});

test("evaluateScenarioTrace classifies final JSON parsing failures separately", () => {
  const evaluation = evaluateScenarioTrace({
    scenario: {
      id: "sales-region-shift",
      requiredFacts: ["APAC grew fastest", "North America declined"],
      forbiddenClaims: ["Europe declined"],
      expectedToolPath: ["fetch", "interpret"]
    },
    trace: {
      mode: "mcp",
      rounds: 2,
      toolCalls: [
        {
          name: "mcp__fetch_and_interpret_benchmark_dataset",
          arguments: { datasetId: "sales-region-shift" }
        }
      ],
      toolResults: [{ ok: true }],
      finalText: "plain text without machine-readable json"
    }
  });

  assert.equal(evaluation.primaryFailureReason, "final_json_not_parseable");
  assert.ok(evaluation.failureCategories.includes("final_json_not_parseable"));
});

test("aggregateBenchmarkResults computes per-mode summary metrics", () => {
  const summary = aggregateBenchmarkResults([
    {
      mode: "bash",
      success: false,
      invalidToolCalls: 1,
      rounds: 3,
      toolCallCount: 2,
      factCoverage: 0.5,
      forbiddenClaimRate: 0,
      recoverableFailureRate: 1,
      toolSelectionAccuracy: 0,
      primaryFailureReason: "invalid_tool_call",
      failureCategories: ["invalid_tool_call", "missing_required_facts"]
    },
    {
      mode: "mcp",
      success: true,
      invalidToolCalls: 0,
      rounds: 2,
      toolCallCount: 1,
      factCoverage: 1,
      forbiddenClaimRate: 0,
      recoverableFailureRate: 0,
      toolSelectionAccuracy: 1,
      primaryFailureReason: null,
      failureCategories: []
    }
  ]);

  assert.equal(summary.byMode.bash.taskSuccessRate, 0);
  assert.equal(summary.byMode.bash.invalidToolCallRate, 1);
  assert.equal(summary.byMode.mcp.taskSuccessRate, 1);
  assert.equal(summary.byMode.mcp.meanRoundsToFinish, 2);
  assert.equal(summary.byMode.mcp.factCoverage, 1);
  assert.equal(summary.byMode.mcp.toolSelectionAccuracy, 1);
  assert.equal(summary.byMode.bash.primaryFailureReasons.invalid_tool_call, 1);
  assert.equal(summary.byMode.bash.failureCategoryCounts.missing_required_facts, 1);
});
