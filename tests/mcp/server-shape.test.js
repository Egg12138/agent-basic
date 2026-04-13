import test from "node:test";
import assert from "node:assert/strict";

import {
  buildPromptDescriptors,
  buildResourceDescriptors,
  buildToolDescriptors
} from "../../src/mcp/server.js";

test("MCP exposure builders declare the expected surface area", () => {
  const tools = buildToolDescriptors();
  const resources = buildResourceDescriptors();
  const prompts = buildPromptDescriptors();

  assert.ok(tools.some((tool) => tool.name === "create_note"));
  assert.ok(tools.some((tool) => tool.name === "create_todo"));
  assert.ok(tools.some((tool) => tool.name === "fetch_benchmark_dataset"));
  assert.ok(tools.some((tool) => tool.name === "interpret_benchmark_dataset"));
  assert.ok(tools.some((tool) => tool.name === "fetch_and_interpret_benchmark_dataset"));
  assert.ok(resources.some((resource) => resource.name === "notes"));
  assert.ok(resources.some((resource) => resource.name === "stats"));
  assert.ok(prompts.some((prompt) => prompt.name === "daily_review"));
});
