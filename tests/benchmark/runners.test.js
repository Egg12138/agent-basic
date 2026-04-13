import test from "node:test";
import assert from "node:assert/strict";

import { runBashBenchmarkScenario } from "../../src/benchmark/runners/bash-runner.js";
import { runMcpBenchmarkScenario } from "../../src/benchmark/runners/mcp-runner.js";

function createFakeChatClient(expectedToolNames, selectedToolName) {
  let calls = 0;

  return {
    chat: {
      completions: {
        async create({ tools }) {
          calls += 1;

          if (calls === 1) {
            assert.deepEqual(tools.map((tool) => tool.function.name), expectedToolNames);

            return {
              choices: [
                {
                  message: {
                    role: "assistant",
                    tool_calls: [
                      {
                        id: "call-1",
                        type: "function",
                        function: {
                          name: selectedToolName,
                          arguments:
                            selectedToolName === "run_benchmark_bash"
                              ? JSON.stringify({
                                  command:
                                    "node src/benchmark/cli/benchmark-cli.js fetch sales-region-shift"
                                })
                              : JSON.stringify({
                                  datasetId: "sales-region-shift"
                                })
                        }
                      }
                    ]
                  }
                }
              ]
            };
          }

          return {
            choices: [
              {
                message: {
                  role: "assistant",
                  content: "final answer"
                }
              }
            ]
          };
        }
      }
    }
  };
}

test("bash benchmark runner injects only the benchmark Bash tool and returns a common trace shape", async () => {
  const result = await runBashBenchmarkScenario({
    client: createFakeChatClient(["run_benchmark_bash"], "run_benchmark_bash"),
    scenario: {
      id: "sales-region-shift",
      prompt: "test prompt"
    },
    toolEnv: {}
  });

  assert.equal(result.scenarioId, "sales-region-shift");
  assert.equal(result.mode, "bash");
  assert.equal(result.rounds, 2);
  assert.deepEqual(result.toolCalls.map((toolCall) => toolCall.name), ["run_benchmark_bash"]);
  assert.equal(result.finalText, "final answer");
});

test("mcp benchmark runner discovers benchmark MCP tools and returns a common trace shape", async () => {
  const result = await runMcpBenchmarkScenario({
    client: createFakeChatClient(
      [
        "mcp__fetch_benchmark_dataset",
        "mcp__interpret_benchmark_dataset",
        "mcp__fetch_and_interpret_benchmark_dataset"
      ],
      "mcp__fetch_benchmark_dataset"
    ),
    scenario: {
      id: "sales-region-shift",
      prompt: "test prompt"
    }
  });

  assert.equal(result.scenarioId, "sales-region-shift");
  assert.equal(result.mode, "mcp");
  assert.equal(result.rounds, 2);
  assert.deepEqual(result.toolCalls.map((toolCall) => toolCall.name), ["mcp__fetch_benchmark_dataset"]);
  assert.equal(result.finalText, "final answer");
});
