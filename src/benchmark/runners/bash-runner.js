import OpenAI from "openai";

import { benchmarkChatTools } from "../bash-tool-definitions.js";
import { createBenchmarkBashToolHandler } from "../bash-tools.js";
import { runToolLoop } from "../../stage1/agent-loop.js";
import { DEFAULT_API_KEY, DEFAULT_BASE_URL, DEFAULT_MODEL } from "../../stage1/config.js";

function createOpenAICompatibleClient() {
  if (!DEFAULT_API_KEY) {
    throw new Error("Missing DEEPSEEK_API_KEY or OPENAI_API_KEY");
  }

  return new OpenAI({
    apiKey: DEFAULT_API_KEY,
    baseURL: DEFAULT_BASE_URL
  });
}

function createTraceRecorder({ scenarioId, mode }) {
  const trace = {
    scenarioId,
    mode,
    rounds: 0,
    toolCalls: [],
    toolResults: [],
    finalText: ""
  };

  return {
    trace,
    onEvent(event) {
      if (event.type === "assistant_message") {
        trace.rounds = Math.max(trace.rounds, event.round + 1);
      }

      if (event.type === "tool_call") {
        trace.toolCalls.push({
          round: event.round,
          name: event.toolCall.name,
          arguments: event.toolCall.arguments
        });
      }

      if (event.type === "tool_result") {
        trace.toolResults.push({
          round: event.round,
          name: event.toolCall.name,
          ok: event.result?.ok ?? false,
          result: event.result
        });
      }
    }
  };
}

export async function runBashBenchmarkScenario({
  client = createOpenAICompatibleClient(),
  model = DEFAULT_MODEL,
  scenario,
  toolEnv = {}
}) {
  const { trace, onEvent } = createTraceRecorder({
    scenarioId: scenario.id,
    mode: "bash"
  });

  const result = await runToolLoop({
    client,
    model,
    tools: benchmarkChatTools,
    toolHandlers: {
      run_benchmark_bash: createBenchmarkBashToolHandler({ env: toolEnv })
    },
    messages: [
      {
        role: "system",
        content:
          "You are running a benchmark. Use the benchmark Bash tool instead of guessing. Your final answer must be JSON with keys `findings` (canonical English phrases) and `explanation_zh` (Chinese explanation)."
      },
      {
        role: "user",
        content: scenario.prompt
      }
    ],
    onEvent
  });

  trace.finalText = result.finalText;
  return trace;
}
