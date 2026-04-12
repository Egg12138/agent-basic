import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";

import { createServerRuntime } from "./server.js";

function printHeading(title) {
  console.log(`\n=== ${title} ===`);
}

function printContentItems(items = []) {
  for (const item of items) {
    if (item.type === "text") {
      console.log(item.text);
    } else if (item.type === "resource") {
      console.log(JSON.stringify(item.resource, null, 2));
    } else {
      console.log(JSON.stringify(item, null, 2));
    }
  }
}

async function main() {
  const { server } = await createServerRuntime();
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

  await server.connect(serverTransport);

  const client = new Client({
    name: "local-learning-demo-client",
    version: "0.1.0"
  });

  client.onerror = (error) => {
    console.error("[client error]", error);
  };

  await client.connect(clientTransport);

  printHeading("Server Info");
  console.log(client.getServerVersion());
  console.log(client.getServerCapabilities());

  printHeading("List Tools");
  const tools = await client.listTools();
  console.log(tools.tools.map((tool) => tool.name));

  printHeading("Create Note");
  const createNoteResult = await client.callTool({
    name: "create_note",
    arguments: {
      title: "MCP lifecycle",
      body: "Initialize comes first, then capability negotiation, then normal operations.",
      tags: ["mcp", "protocol"]
    }
  });
  printContentItems(createNoteResult.content);

  const noteId = createNoteResult.structuredContent?.id;

  printHeading("Create Todo");
  const createTodoResult = await client.callTool({
    name: "create_todo",
    arguments: {
      title: "Read transports section",
      detail: "Compare stdio with Streamable HTTP"
    }
  });
  printContentItems(createTodoResult.content);

  const todoId = createTodoResult.structuredContent?.id;

  printHeading("Complete Todo");
  const completeTodoResult = await client.callTool({
    name: "complete_todo",
    arguments: { id: todoId }
  });
  printContentItems(completeTodoResult.content);

  printHeading("Get Stats Tool");
  const statsResult = await client.callTool({
    name: "get_stats",
    arguments: {}
  });
  printContentItems(statsResult.content);

  printHeading("List Resources");
  const resources = await client.listResources();
  console.log(resources.resources.map((resource) => resource.uri));

  printHeading("Read Fixed Resource");
  const statsResource = await client.readResource({ uri: "memory://stats" });
  console.log(statsResource.contents[0].text);

  if (noteId) {
    printHeading("Read Template Resource");
    const noteResource = await client.readResource({ uri: `memory://note/${noteId}` });
    console.log(noteResource.contents[0].text);
  }

  printHeading("List Prompts");
  const prompts = await client.listPrompts();
  console.log(prompts.prompts.map((prompt) => prompt.name));

  printHeading("Get Prompt");
  const prompt = await client.getPrompt({
    name: "daily_review",
    arguments: { date: "2026-04-13" }
  });
  console.log(prompt.messages[0].content.text);

  await clientTransport.close();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
