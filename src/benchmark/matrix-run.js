import { fileURLToPath } from "node:url";

import { runProviderMatrix } from "./matrix.js";
import { loadProviderConfigs } from "./providers.js";

export function parseMatrixArgs(argv) {
  const args = {
    providersFile: "tests/fixtures/providers.sample.json",
    runs: 3,
    mode: "both",
    providerTimeoutMs: 0
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];

    if (token === "--providers-file") {
      args.providersFile = argv[index + 1] || args.providersFile;
      index += 1;
    } else if (token === "--runs") {
      args.runs = Number(argv[index + 1] || args.runs);
      index += 1;
    } else if (token === "--mode") {
      args.mode = argv[index + 1] || args.mode;
      index += 1;
    } else if (token === "--provider-timeout-ms") {
      args.providerTimeoutMs = Number(argv[index + 1] || args.providerTimeoutMs);
      index += 1;
    }
  }

  return args;
}

async function main() {
  const args = parseMatrixArgs(process.argv.slice(2));
  const providers = await loadProviderConfigs(args.providersFile);
  const result = await runProviderMatrix({
    providers,
    mode: args.mode,
    runs: args.runs,
    providerTimeoutMs: args.providerTimeoutMs
  });

  console.log(`Provider matrix run: ${result.runId}`);
  console.log(`Summary JSON: ${result.summaryPath}`);
  console.log(`Summary Markdown: ${result.markdownPath}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
