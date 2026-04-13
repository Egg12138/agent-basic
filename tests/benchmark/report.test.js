import test from "node:test";
import assert from "node:assert/strict";

import { renderBenchmarkMarkdown } from "../../src/benchmark/report.js";

test("renderBenchmarkMarkdown includes failure taxonomy and example failures", () => {
  const markdown = renderBenchmarkMarkdown(
    {
      totalRuns: 2,
      byMode: {
        bash: {
          taskSuccessRate: 0,
          toolSelectionAccuracy: 1,
          invalidToolCallRate: 0.5,
          meanRoundsToFinish: 2.5,
          meanToolCalls: 1.5,
          factCoverage: 0,
          forbiddenClaimRate: 0,
          recoverableFailureRate: 0.5,
          primaryFailureReasons: {
            invalid_tool_call: 1
          },
          failureCategoryCounts: {
            invalid_tool_call: 1,
            missing_required_facts: 1
          }
        }
      }
    },
    [
      {
        runIndex: 0,
        scenarioId: "sales-region-shift",
        mode: "bash",
        trace: {
          toolCalls: [{ name: "run_benchmark_bash" }]
        },
        evaluation: {
          success: false,
          primaryFailureReason: "invalid_tool_call",
          failureCategories: ["invalid_tool_call", "missing_required_facts"]
        }
      }
    ]
  );

  assert.match(markdown, /Failure Reasons/);
  assert.match(markdown, /\| bash \| invalid_tool_call \| 1 \|/);
  assert.match(markdown, /Example Failures/);
  assert.match(markdown, /sales-region-shift/);
});
