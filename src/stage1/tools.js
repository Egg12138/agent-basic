import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { MAX_FILE_BYTES, TOOL_TIMEOUT_MS, WORKSPACE_ROOT } from "./config.js";

const execFileAsync = promisify(execFile);

const ALLOWED_COMMANDS = new Map([
  ["pwd", { file: "pwd", args: [] }],
  ["ls -1", { file: "ls", args: ["-1"] }],
  ["ls -la", { file: "ls", args: ["-la"] }],
  ["node -v", { file: "node", args: ["-v"] }],
  ["npm -v", { file: "npm", args: ["-v"] }]
]);

export async function runBashTool({ command }) {
  const spec = ALLOWED_COMMANDS.get(command);
  if (!spec) {
    return {
      ok: false,
      error: `Command not allowed: ${command}`,
      allowedCommands: [...ALLOWED_COMMANDS.keys()]
    };
  }

  try {
    const { stdout, stderr } = await execFileAsync(spec.file, spec.args, {
      cwd: WORKSPACE_ROOT,
      timeout: TOOL_TIMEOUT_MS
    });

    return {
      ok: true,
      command,
      stdout: stdout.trim(),
      stderr: stderr.trim()
    };
  } catch (error) {
    return {
      ok: false,
      command,
      error: error.message
    };
  }
}

export async function readFileTool({ path: relativePath }) {
  const absolutePath = path.resolve(WORKSPACE_ROOT, relativePath);
  const normalizedRoot = `${WORKSPACE_ROOT}${path.sep}`;

  if (absolutePath !== WORKSPACE_ROOT && !absolutePath.startsWith(normalizedRoot)) {
    return {
      ok: false,
      error: `Path escapes workspace: ${relativePath}`
    };
  }

  try {
    const content = await readFile(absolutePath, "utf8");
    if (Buffer.byteLength(content, "utf8") > MAX_FILE_BYTES) {
      return {
        ok: false,
        error: `File too large: ${relativePath}`
      };
    }

    return {
      ok: true,
      path: relativePath,
      content
    };
  } catch (error) {
    return {
      ok: false,
      path: relativePath,
      error: error.message
    };
  }
}

export const toolHandlers = {
  run_bash: runBashTool,
  read_file: readFileTool
};
