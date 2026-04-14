import { readFile } from "node:fs/promises";

export async function loadProviderConfigs(configPath) {
  const content = await readFile(configPath, "utf8");
  const providers = JSON.parse(content);

  return providers.map((provider) => ({
    providerLabel: provider.providerLabel,
    baseURL: provider.baseURL,
    model: provider.model,
    ...(provider.apiKey ? { apiKey: provider.apiKey } : {}),
    ...(provider.apiKeyEnv ? { apiKeyEnv: provider.apiKeyEnv } : {})
  }));
}
