const [, , command, datasetId] = process.argv;
const baseUrl = process.env.BENCHMARK_API_BASE_URL || "http://127.0.0.1:4010";

function printJson(payload, exitCode = 0) {
  process.stdout.write(`${JSON.stringify(payload)}\n`);
  process.exitCode = exitCode;
}

async function main() {
  const routes = new Map([
    ["fetch", "datasets"],
    ["interpret", "interpret"],
    ["fetch-and-interpret", "fetch-and-interpret"]
  ]);

  if (!routes.has(command)) {
    printJson(
      {
        ok: false,
        error: {
          code: "UNKNOWN_COMMAND",
          message: `Unknown benchmark CLI command: ${command}`
        }
      },
      1
    );
    return;
  }

  if (!datasetId) {
    printJson(
      {
        ok: false,
        error: {
          code: "MISSING_DATASET_ID",
          message: "A dataset id is required."
        }
      },
      1
    );
    return;
  }

  const route = routes.get(command);
  const response = await fetch(`${baseUrl}/${route}/${datasetId}`);
  const payload = await response.json();

  printJson(payload, response.ok ? 0 : 1);
}

main().catch((error) => {
  printJson(
    {
      ok: false,
      error: {
        code: "CLI_RUNTIME_ERROR",
        message: error.message
      }
    },
    1
  );
});
