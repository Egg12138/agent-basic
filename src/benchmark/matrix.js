import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";

import { runBenchmarkHarness } from "./harness.js";
import { renderProviderMatrixMarkdown } from "./matrix-report.js";

function createRunId() {
  return new Date().toISOString().replaceAll(":", "-");
}

function runWithTimeout(task, timeoutMs) {
  if (!timeoutMs || timeoutMs <= 0) {
    return task();
  }

  return Promise.race([
    task(),
    new Promise((_, reject) => {
      setTimeout(() => {
        reject(new Error(`Provider run timed out after ${timeoutMs}ms`));
      }, timeoutMs);
    })
  ]);
}

export async function runProviderMatrix({
  providers,
  mode = "both",
  runs = 3,
  providerTimeoutMs = 0,
  outputDir = path.resolve(process.cwd(), ".data/benchmark"),
  runHarness = runBenchmarkHarness
}) {
  const runId = createRunId();
  const results = [];

  await mkdir(outputDir, { recursive: true });

  for (const provider of providers) {
    try {
      const result = await runWithTimeout(
        () =>
          runHarness({
            mode,
            runs,
            modelConfig: provider,
            outputDir
          }),
        providerTimeoutMs
      );

      results.push({
        providerLabel: provider.providerLabel,
        summary: result.summary,
        runId: result.runId
      });
    } catch (error) {
      results.push({
        providerLabel: provider.providerLabel,
        summary: null,
        runId: null,
        error: {
          message: error.message
        }
      });
    }
  }

  const markdown = renderProviderMatrixMarkdown(results);
  const markdownPath = path.join(outputDir, `${runId}.providers.md`);
  const summaryPath = path.join(outputDir, `${runId}.providers.json`);

  await writeFile(markdownPath, `${markdown}\n`, "utf8");
  await writeFile(
    summaryPath,
    JSON.stringify(
      {
        runId,
        mode,
        runs,
        results
      },
      null,
      2
    ),
    "utf8"
  );

  return {
    runId,
    markdownPath,
    summaryPath,
    results
  };
}
