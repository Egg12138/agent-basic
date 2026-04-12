import OpenAI from "openai";

import { DEFAULT_API_KEY, DEFAULT_BASE_URL, DEFAULT_MODEL } from "./config.js";
import { runToolLoop } from "./agent-loop.js";
import { chatTools } from "./tool-definitions.js";
import { toolHandlers } from "./tools.js";

function createClient() {
  if (!DEFAULT_API_KEY) {
    throw new Error("Missing DEEPSEEK_API_KEY or OPENAI_API_KEY");
  }

  return new OpenAI({
    apiKey: DEFAULT_API_KEY,
    baseURL: DEFAULT_BASE_URL
  });
}

function logEvent(event) {
  if (event.type === "tool_call") {
    console.log(`\n[tool call] ${event.toolCall.name} ${JSON.stringify(event.toolCall.arguments)}`);
  }

  if (event.type === "tool_result") {
    console.log(`[tool result] ${JSON.stringify(event.result, null, 2)}`);
  }
}

async function main() {
  const client = createClient();

  const phaseOne = await runToolLoop({
    client,
    model: DEFAULT_MODEL,
    tools: [chatTools[0]],
    toolHandlers,
    messages: [
      {
        role: "system",
        content:
          "You are a teaching assistant for agent development. When tools are available, use them before answering."
      },
      {
        role: "user",
        content:
          "第一步：只调用一次 run_bash，参数必须是 {\"command\":\"pwd\"}。拿到结果后，用一句中文解释这个 Bash 工具调用是如何被应用执行并回传给模型的。"
      }
    ],
    onEvent: logEvent
  });

  console.log(`\n[phase 1 final]\n${phaseOne.finalText}`);

  const phaseTwo = await runToolLoop({
    client,
    model: DEFAULT_MODEL,
    tools: [chatTools[1]],
    toolHandlers,
    messages: [
      {
        role: "system",
        content:
          "You are a teaching assistant for agent development. When tools are available, use them before answering."
      },
      {
        role: "user",
        content:
          "第二步：只调用一次 read_file，参数必须是 {\"path\":\"docs/teaching-plan.md\"}。拿到结果后，用两三句中文说明 ReadFile 工具调用是如何被本地代码解析和执行的。"
      }
    ],
    onEvent: logEvent
  });

  console.log(`\n[phase 2 final]\n${phaseTwo.finalText}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
