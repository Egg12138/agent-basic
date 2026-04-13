import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { TOOL_TIMEOUT_MS, WORKSPACE_ROOT } from "../stage1/config.js";

const execFileAsync = promisify(execFile);
const CLI_PATH = "src/benchmark/cli/benchmark-cli.js";
const ALLOWED_COMMANDS = new Set(["fetch", "interpret", "fetch-and-interpret"]);

export function buildBenchmarkCliCommand(commandName, datasetId) {
  return `node ${CLI_PATH} ${commandName} ${datasetId}`;
}

export function parseBenchmarkCommand(command) {
  const match = command.match(/^node\s+src\/benchmark\/cli\/benchmark-cli\.js\s+([a-z-]+)\s+([A-Za-z0-9-]+)$/);
  if (!match) {
    return {
      ok: false,
      error: `Command not allowed: ${command}`
    };
  }

  const [, commandName, datasetId] = match;
  if (!ALLOWED_COMMANDS.has(commandName)) {
    return {
      ok: false,
      error: `Command not allowed: ${command}`
    };
  }

  return {
    ok: true,
    commandName,
    datasetId
  };
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function createBenchmarkBashToolHandler({ env = {} } = {}) {
  return async function runBenchmarkBashTool({ command }) {
    const parsed = parseBenchmarkCommand(command);
    if (!parsed.ok) {
      return {
        ok: false,
        command,
        error: parsed.error
      };
    }

    try {
      const { stdout, stderr } = await execFileAsync(
        "node",
        [CLI_PATH, parsed.commandName, parsed.datasetId],
        {
          cwd: WORKSPACE_ROOT,
          timeout: TOOL_TIMEOUT_MS,
          env: {
            ...process.env,
            ...env
          }
        }
      );

      const trimmedStdout = stdout.trim();
      return {
        ok: true,
        command,
        stdout: trimmedStdout,
        stderr: stderr.trim(),
        parsedJson: parseJson(trimmedStdout)
      };
    } catch (error) {
      const stdout = error.stdout?.trim?.() ?? "";
      const stderr = error.stderr?.trim?.() ?? "";

      return {
        ok: false,
        command,
        stdout,
        stderr,
        parsedJson: stdout ? parseJson(stdout) : null,
        error: error.message
      };
    }
  };
}
