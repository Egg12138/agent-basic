import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";

import { loadProviderConfigs } from "../../src/benchmark/providers.js";

test("loadProviderConfigs reads provider manifest entries and preserves apiKeyEnv references", async () => {
  const configPath = path.resolve("tests/fixtures/providers.sample.json");
  const providers = await loadProviderConfigs(configPath);

  assert.deepEqual(providers, [
    {
      providerLabel: "deepseek-default",
      baseURL: "https://api.deepseek.com/v1",
      model: "deepseek-chat"
    },
    {
      providerLabel: "alt-provider",
      baseURL: "https://example.com/v1",
      model: "provider/model-a",
      apiKeyEnv: "ALT_PROVIDER_KEY"
    }
  ]);
});
