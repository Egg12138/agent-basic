import test from "node:test";
import assert from "node:assert/strict";

import { resolveModelConfig } from "../../src/benchmark/model-config.js";

test("resolveModelConfig uses benchmark-specific overrides when provided", () => {
  const config = resolveModelConfig({
    baseURL: "https://example.com/v1",
    apiKey: "test-key",
    model: "provider/model-a",
    providerLabel: "provider-a"
  });

  assert.deepEqual(config, {
    baseURL: "https://example.com/v1",
    apiKey: "test-key",
    model: "provider/model-a",
    providerLabel: "provider-a"
  });
});

test("resolveModelConfig can read the API key from a named environment variable", () => {
  const config = resolveModelConfig(
    {
      apiKeyEnv: "ALT_PROVIDER_KEY",
      providerLabel: "provider-b"
    },
    {
      ALT_PROVIDER_KEY: "env-key",
      DEEPSEEK_BASE_URL: "https://api.deepseek.com/v1",
      DEEPSEEK_MODEL: "deepseek-chat"
    }
  );

  assert.equal(config.apiKey, "env-key");
  assert.equal(config.baseURL, "https://api.deepseek.com/v1");
  assert.equal(config.model, "deepseek-chat");
  assert.equal(config.providerLabel, "provider-b");
});
