import { runHybridDemo } from "./hybrid-agent.js";

function logEvent(event) {
  if (event.type === "tool_call") {
    console.log(`\n[tool call] ${event.toolCall.name} ${JSON.stringify(event.toolCall.arguments)}`);
  }

  if (event.type === "tool_result") {
    console.log(`[tool result] ${JSON.stringify(event.result, null, 2)}`);
  }
}

runHybridDemo({ onEvent: logEvent })
  .then((result) => {
    console.log(`\n[final]\n${result.finalText}`);
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
