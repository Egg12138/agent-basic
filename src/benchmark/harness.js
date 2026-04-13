import { appendFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { runBashBenchmarkScenario } from "./runners/bash-runner.js";
import { runMcpBenchmarkScenario } from "./runners/mcp-runner.js";
import { scenarios } from "./scenarios.js";
import { startMockBenchmarkApi } from "./mock-api.js";
import { aggregateBenchmarkResults, evaluateScenarioTrace } from "./stats.js";
import { resolveModelConfig } from "./model-config.js";
import { renderBenchmarkMarkdown } from "./report.js";

function createRunId() {
  return new Date().toISOString().replaceAll(":", "-");
}

function shouldRunMode(selectedMode, mode) {
  return selectedMode === "both" || selectedMode === mode;
}

export async function runBenchmarkHarness({
  mode = "both",
  runs = 5,
  modelConfig = {},
  outputDir = path.resolve(process.cwd(), ".data/benchmark")
} = {}) {
  const resolvedModelConfig = resolveModelConfig(modelConfig);
  const runId = createRunId();
  const rawPath = path.join(outputDir, `${runId}.jsonl`);
  const summaryPath = path.join(outputDir, `${runId}.summary.json`);
  const markdownPath = path.join(outputDir, `${runId}.summary.md`);

  await mkdir(outputDir, { recursive: true });

  const apiServer = shouldRunMode(mode, "bash") ? await startMockBenchmarkApi({ port: 0 }) : null;
  const records = [];

  try {
    for (let index = 0; index < runs; index += 1) {
      for (const scenario of scenarios) {
        if (shouldRunMode(mode, "bash")) {
          const trace = await runBashBenchmarkScenario({
            modelConfig: resolvedModelConfig,
            scenario,
            toolEnv: {
              BENCHMARK_API_BASE_URL: apiServer.baseUrl
            }
          });
          const evaluation = evaluateScenarioTrace({ scenario, trace });
          const record = {
            runIndex: index,
            scenarioId: scenario.id,
            mode: "bash",
            trace,
            evaluation
          };

          records.push(record);
          await appendFile(rawPath, `${JSON.stringify(record)}\n`, "utf8");
        }

        if (shouldRunMode(mode, "mcp")) {
          const trace = await runMcpBenchmarkScenario({
            modelConfig: resolvedModelConfig,
            scenario
          });
          const evaluation = evaluateScenarioTrace({ scenario, trace });
          const record = {
            runIndex: index,
            scenarioId: scenario.id,
            mode: "mcp",
            trace,
            evaluation
          };

          records.push(record);
          await appendFile(rawPath, `${JSON.stringify(record)}\n`, "utf8");
        }
      }
    }
  } finally {
    if (apiServer) {
      await apiServer.close();
    }
  }

  const summary = aggregateBenchmarkResults(records);
  summary.metadata = {
    mode,
    runs,
    providerLabel: resolvedModelConfig.providerLabel,
    model: resolvedModelConfig.model,
    baseURL: resolvedModelConfig.baseURL
  };
  const markdown = renderBenchmarkMarkdown(summary, records);

  await writeFile(summaryPath, JSON.stringify(summary, null, 2), "utf8");
  await writeFile(markdownPath, `${markdown}\n`, "utf8");

  return {
    runId,
    rawPath,
    summaryPath,
    markdownPath,
    summary
  };
}
