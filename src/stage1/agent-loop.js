function safeParseArguments(raw) {
  if (typeof raw !== "string" || raw.trim() === "") {
    return {};
  }

  return JSON.parse(raw);
}

export function extractFunctionCalls(completionOrMessage) {
  const message = completionOrMessage?.choices?.[0]?.message || completionOrMessage;

  if (Array.isArray(completionOrMessage?.output)) {
    return completionOrMessage.output
      .filter((item) => item.type === "function_call")
      .map((item) => ({
        name: item.name,
        callId: item.call_id,
        arguments: safeParseArguments(item.arguments)
      }));
  }

  const toolCalls = message?.tool_calls || [];
  return toolCalls
    .filter((toolCall) => toolCall.type === "function")
    .map((toolCall) => ({
      name: toolCall.function.name,
      callId: toolCall.id,
      arguments: safeParseArguments(toolCall.function.arguments)
    }));
}

export function serializeToolResult(callId, result) {
  return {
    role: "tool",
    tool_call_id: callId,
    content: JSON.stringify(result)
  };
}

export async function runToolLoop({
  client,
  model,
  tools,
  toolHandlers,
  messages,
  maxRounds = 6,
  onEvent = () => {}
}) {
  const conversation = [...messages];

  for (let round = 0; round < maxRounds; round += 1) {
    const completion = await client.chat.completions.create({
      model,
      messages: conversation,
      tools,
      tool_choice: "auto"
    });

    const message = completion.choices[0].message;
    conversation.push(message);
    onEvent({ type: "assistant_message", round, message });

    const functionCalls = extractFunctionCalls(message);
    if (functionCalls.length === 0) {
      return {
        messages: conversation,
        finalMessage: message,
        finalText: message.content || ""
      };
    }

    for (const functionCall of functionCalls) {
      const handler = toolHandlers[functionCall.name];
      if (!handler) {
        throw new Error(`No tool handler for ${functionCall.name}`);
      }

      onEvent({ type: "tool_call", round, toolCall: functionCall });
      const result = await handler(functionCall.arguments);
      const toolMessage = serializeToolResult(functionCall.callId, result);
      conversation.push(toolMessage);
      onEvent({ type: "tool_result", round, toolCall: functionCall, result });
    }
  }

  throw new Error(`Tool loop exceeded ${maxRounds} rounds`);
}
