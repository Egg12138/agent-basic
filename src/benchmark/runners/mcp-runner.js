import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";

import { createOpenAICompatibleClient, resolveModelConfig } from "../model-config.js";
import { createServerRuntime } from "../../mcp/server.js";
import { runToolLoop } from "../../stage1/agent-loop.js";
import { convertMcpToolsToChatTools, normalizeMcpToolName } from "../../stage3/hybrid-agent.js";

const BENCHMARK_MCP_TOOL_NAMES = new Set([
  "fetch_benchmark_dataset",
  "interpret_benchmark_dataset",
  "fetch_and_interpret_benchmark_dataset"
]);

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

function createMcpToolHandlers(mcpClient) {
  return new Proxy(
    {},
    {
      get(_target, property) {
        if (typeof property !== "string" || !property.startsWith("mcp__")) {
          return undefined;
        }

        return async (args) => {
          const name = property.replace(/^mcp__/, "");
          const result = await mcpClient.callTool({
            name,
            arguments: args
          });

          return {
            ok: !result.isError,
            name,
            content: result.content,
            structuredContent: result.structuredContent,
            isError: !!result.isError
          };
        };
      }
    }
  );
}

async function createBenchmarkMcpClient() {
  const { server } = await createServerRuntime();
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

  await server.connect(serverTransport);

  const client = new Client({
    name: "benchmark-mcp-runner-client",
    version: "0.1.0"
  });

  await client.connect(clientTransport);

  return {
    client,
    async close() {
      await clientTransport.close();
    }
  };
}

export async function runMcpBenchmarkScenario({
  client,
  model,
  modelConfig = {},
  scenario
}) {
  const resolvedModelConfig = resolveModelConfig(modelConfig);
  const { trace, onEvent } = createTraceRecorder({
    scenarioId: scenario.id,
    mode: "mcp"
  });

  const runtime = await createBenchmarkMcpClient();

  try {
    const toolList = await runtime.client.listTools();
    const benchmarkTools = toolList.tools.filter((tool) => BENCHMARK_MCP_TOOL_NAMES.has(tool.name));
    const chatTools = convertMcpToolsToChatTools(benchmarkTools);

    const result = await runToolLoop({
      client: client || createOpenAICompatibleClient(resolvedModelConfig),
      model: model || resolvedModelConfig.model,
      tools: chatTools,
      toolHandlers: createMcpToolHandlers(runtime.client),
      messages: [
        {
          role: "system",
          content:
            "You are running a benchmark. Use the MCP benchmark tools instead of guessing. Your final answer must be JSON with keys `findings` (canonical English phrases) and `explanation_zh` (Chinese explanation)."
        },
        {
          role: "user",
          content: scenario.prompt
        }
      ],
      onEvent
    });

    trace.finalText = result.finalText;
    trace.modelConfig = {
      providerLabel: resolvedModelConfig.providerLabel,
      baseURL: resolvedModelConfig.baseURL,
      model: model || resolvedModelConfig.model
    };
    return trace;
  } finally {
    await runtime.close();
  }
}

export function getBenchmarkMcpToolNames() {
  return [...BENCHMARK_MCP_TOOL_NAMES].map((name) => normalizeMcpToolName(name));
}
