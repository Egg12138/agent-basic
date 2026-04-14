import test from "node:test";
import assert from "node:assert/strict";

import { renderProviderMatrixMarkdown } from "../../src/benchmark/matrix-report.js";

test("renderProviderMatrixMarkdown summarizes benchmark results across providers", () => {
  const markdown = renderProviderMatrixMarkdown([
    {
      providerLabel: "deepseek-default",
      summary: {
        byMode: {
          bash: {
            taskSuccessRate: 0,
            invalidToolCallRate: 0.33,
            factCoverage: 0,
            primaryFailureReasons: {
              wrong_tool_sequence: 6
            }
          },
          mcp: {
            taskSuccessRate: 0.5,
            invalidToolCallRate: 0,
            factCoverage: 0.5,
            primaryFailureReasons: {
              semantic_paraphrase_mismatch: 4
            }
          }
        }
      }
    },
    {
      providerLabel: "stronger-model",
      summary: {
        byMode: {
          bash: {
            taskSuccessRate: 0.5,
            invalidToolCallRate: 0,
            factCoverage: 0.5,
            primaryFailureReasons: {
              semantic_paraphrase_mismatch: 2
            }
          },
          mcp: {
            taskSuccessRate: 0.83,
            invalidToolCallRate: 0,
            factCoverage: 0.83,
            primaryFailureReasons: {}
          }
        }
      }
    }
  ]);

  assert.match(markdown, /Provider Comparison/);
  assert.match(markdown, /\| deepseek-default \| 0 \| 0.50 \| 0.33 \| 0 \|/);
  assert.match(markdown, /\| stronger-model \| 0.50 \| 0.83 \| 0 \| 0 \|/);
  assert.match(markdown, /wrong_tool_sequence/);
  assert.match(markdown, /semantic_paraphrase_mismatch/);
});
