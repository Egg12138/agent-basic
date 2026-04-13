import OpenAI from "openai";

import { DEFAULT_API_KEY, DEFAULT_BASE_URL, DEFAULT_MODEL } from "../stage1/config.js";

export function resolveModelConfig(overrides = {}, env = process.env) {
  const apiKey =
    overrides.apiKey ||
    (overrides.apiKeyEnv ? env[overrides.apiKeyEnv] : undefined) ||
    env.DEEPSEEK_API_KEY ||
    env.OPENAI_API_KEY ||
    DEFAULT_API_KEY;
  const baseURL = overrides.baseURL || env.DEEPSEEK_BASE_URL || DEFAULT_BASE_URL;
  const model = overrides.model || env.DEEPSEEK_MODEL || DEFAULT_MODEL;
  const providerLabel = overrides.providerLabel || `${model}@${baseURL}`;

  return {
    baseURL,
    apiKey,
    model,
    providerLabel
  };
}

export function createOpenAICompatibleClient(overrides = {}) {
  const config = resolveModelConfig(overrides);

  if (!config.apiKey) {
    throw new Error("Missing DEEPSEEK_API_KEY, OPENAI_API_KEY, or configured api key override");
  }

  return new OpenAI({
    apiKey: config.apiKey,
    baseURL: config.baseURL
  });
}
