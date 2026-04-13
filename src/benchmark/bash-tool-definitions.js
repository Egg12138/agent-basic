export const benchmarkChatTools = [
  {
    type: "function",
    function: {
      name: "run_benchmark_bash",
      description:
        "Run one benchmark CLI command and return raw stdout plus parsed JSON when available.",
      parameters: {
        type: "object",
        properties: {
          command: {
            type: "string",
            description:
              "Exact command string, for example `node src/benchmark/cli/benchmark-cli.js fetch sales-region-shift`."
          }
        },
        required: ["command"],
        additionalProperties: false
      }
    }
  }
];
