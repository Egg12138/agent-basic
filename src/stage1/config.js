import path from "node:path";

export const WORKSPACE_ROOT = process.cwd();
export const DEFAULT_MODEL = process.env.DEEPSEEK_MODEL || "deepseek-chat";
export const DEFAULT_BASE_URL = process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com/v1";
export const DEFAULT_API_KEY = process.env.DEEPSEEK_API_KEY || process.env.OPENAI_API_KEY || "";
export const TOOL_TIMEOUT_MS = 5_000;
export const MAX_FILE_BYTES = 32 * 1024;

export function resolveWorkspacePath(relativePath) {
  return path.resolve(WORKSPACE_ROOT, relativePath);
}
