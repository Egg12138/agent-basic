import { runBenchmarkHarness } from "./harness.js";

export function parseArgs(argv) {
  const args = {
    mode: "both",
    runs: 5,
    modelConfig: {}
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];

    if (token === "--mode") {
      args.mode = argv[index + 1] || args.mode;
      index += 1;
    } else if (token === "--runs") {
      args.runs = Number(argv[index + 1] || args.runs);
      index += 1;
    } else if (token === "--base-url") {
      args.modelConfig.baseURL = argv[index + 1] || args.modelConfig.baseURL;
      index += 1;
    } else if (token === "--api-key") {
      args.modelConfig.apiKey = argv[index + 1] || args.modelConfig.apiKey;
      index += 1;
    } else if (token === "--api-key-env") {
      args.modelConfig.apiKeyEnv = argv[index + 1] || args.modelConfig.apiKeyEnv;
      index += 1;
    } else if (token === "--model") {
      args.modelConfig.model = argv[index + 1] || args.modelConfig.model;
      index += 1;
    } else if (token === "--provider-label") {
      args.modelConfig.providerLabel = argv[index + 1] || args.modelConfig.providerLabel;
      index += 1;
    }
  }

  return args;
}

async function main() {
  const { mode, runs, modelConfig } = parseArgs(process.argv.slice(2));
  const result = await runBenchmarkHarness({ mode, runs, modelConfig });

  console.log(`Benchmark run: ${result.runId}`);
  console.log(`Raw trace: ${result.rawPath}`);
  console.log(`Summary JSON: ${result.summaryPath}`);
  console.log(`Summary Markdown: ${result.markdownPath}`);
  console.log(JSON.stringify(result.summary, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
