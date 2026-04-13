import path from "node:path";
import { fileURLToPath } from "node:url";

import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import * as z from "zod/v4";

import {
  fetchAndInterpretDataset,
  fetchBenchmarkDataset,
  interpretBenchmarkDataset
} from "../benchmark/data/service.js";
import { createStateStore } from "./state/store.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const defaultStatePath = path.resolve(__dirname, "../../.data/mcp-state.json");

function asJsonText(value) {
  return JSON.stringify(value, null, 2);
}

function textContent(text) {
  return [{ type: "text", text }];
}

export function buildToolDescriptors() {
  return [
    {
      name: "create_note",
      description: "Create a note in the local persistent store."
    },
    {
      name: "list_notes",
      description: "List notes, optionally filtering by tag."
    },
    {
      name: "create_todo",
      description: "Create a todo item in the local persistent store."
    },
    {
      name: "complete_todo",
      description: "Mark a todo item as done."
    },
    {
      name: "get_stats",
      description: "Return derived counters for notes, todos, and events."
    },
    {
      name: "fetch_benchmark_dataset",
      description: "Fetch one benchmark dataset by id."
    },
    {
      name: "interpret_benchmark_dataset",
      description: "Interpret one benchmark dataset by id."
    },
    {
      name: "fetch_and_interpret_benchmark_dataset",
      description: "Fetch and interpret one benchmark dataset by id."
    }
  ];
}

export function buildResourceDescriptors() {
  return [
    {
      name: "notes",
      uri: "memory://notes",
      description: "All notes in the store."
    },
    {
      name: "todos",
      uri: "memory://todos",
      description: "All todo items in the store."
    },
    {
      name: "stats",
      uri: "memory://stats",
      description: "Derived statistics about the store."
    },
    {
      name: "events",
      uri: "memory://events",
      description: "Recent event log entries."
    },
    {
      name: "note_template",
      uri: "memory://note/{id}",
      description: "Read one note by id."
    },
    {
      name: "todo_template",
      uri: "memory://todo/{id}",
      description: "Read one todo by id."
    }
  ];
}

export function buildPromptDescriptors() {
  return [
    {
      name: "daily_review",
      description: "Generate a daily review prompt using the current notes and todos."
    }
  ];
}

export async function createServerRuntime(statePath = defaultStatePath) {
  const store = await createStateStore(statePath);

  const server = new McpServer({
    name: "local-learning-mcp",
    version: "0.1.0"
  });

  server.registerTool(
    "create_note",
    {
      title: "Create Note",
      description: "Create a note and persist it to the local state store.",
      inputSchema: {
        title: z.string().min(1).describe("Short title for the note"),
        body: z.string().min(1).describe("Full note body"),
        tags: z.array(z.string()).default([]).describe("Optional tag list")
      }
    },
    async ({ title, body, tags }) => {
      const note = await store.createNote({ title, body, tags });
      return {
        content: textContent(`Created note ${note.id}`),
        structuredContent: note
      };
    }
  );

  server.registerTool(
    "list_notes",
    {
      title: "List Notes",
      description: "List notes from the local state store.",
      inputSchema: {
        tag: z.string().optional().describe("Filter notes by tag")
      }
    },
    async ({ tag }) => {
      const notes = await store.listNotes({ tag });
      return {
        content: textContent(asJsonText(notes)),
        structuredContent: { notes }
      };
    }
  );

  server.registerTool(
    "create_todo",
    {
      title: "Create Todo",
      description: "Create a todo item and persist it to the local state store.",
      inputSchema: {
        title: z.string().min(1).describe("Short todo title"),
        detail: z.string().default("").describe("Optional detailed description"),
        dueDate: z.string().nullable().optional().describe("Optional due date string")
      }
    },
    async ({ title, detail, dueDate }) => {
      const todo = await store.createTodo({ title, detail, dueDate: dueDate ?? null });
      return {
        content: textContent(`Created todo ${todo.id}`),
        structuredContent: todo
      };
    }
  );

  server.registerTool(
    "complete_todo",
    {
      title: "Complete Todo",
      description: "Mark a todo as done.",
      inputSchema: {
        id: z.string().min(1).describe("Todo id")
      }
    },
    async ({ id }) => {
      const todo = await store.completeTodo(id);
      return {
        content: textContent(`Completed todo ${todo.id}`),
        structuredContent: todo
      };
    }
  );

  server.registerTool(
    "get_stats",
    {
      title: "Get Stats",
      description: "Return aggregate counters for notes, todos, and recent events."
    },
    async () => {
      const stats = await store.getStats();
      return {
        content: textContent(asJsonText(stats)),
        structuredContent: stats
      };
    }
  );

  server.registerTool(
    "fetch_benchmark_dataset",
    {
      title: "Fetch Benchmark Dataset",
      description: "Fetch one benchmark dataset by id.",
      inputSchema: {
        datasetId: z.string().min(1).describe("Benchmark dataset id")
      }
    },
    async ({ datasetId }) => {
      const result = await fetchBenchmarkDataset(datasetId);
      return {
        content: textContent(asJsonText(result)),
        structuredContent: result,
        isError: !result.ok
      };
    }
  );

  server.registerTool(
    "interpret_benchmark_dataset",
    {
      title: "Interpret Benchmark Dataset",
      description: "Interpret one benchmark dataset by id.",
      inputSchema: {
        datasetId: z.string().min(1).describe("Benchmark dataset id")
      }
    },
    async ({ datasetId }) => {
      const result = await interpretBenchmarkDataset(datasetId);
      return {
        content: textContent(asJsonText(result)),
        structuredContent: result,
        isError: !result.ok
      };
    }
  );

  server.registerTool(
    "fetch_and_interpret_benchmark_dataset",
    {
      title: "Fetch And Interpret Benchmark Dataset",
      description: "Fetch and interpret one benchmark dataset by id.",
      inputSchema: {
        datasetId: z.string().min(1).describe("Benchmark dataset id")
      }
    },
    async ({ datasetId }) => {
      const result = await fetchAndInterpretDataset(datasetId);
      return {
        content: textContent(asJsonText(result)),
        structuredContent: result,
        isError: !result.ok
      };
    }
  );

  server.registerResource(
    "notes",
    "memory://notes",
    {
      title: "Notes",
      description: "All notes in the current state store",
      mimeType: "application/json"
    },
    async () => {
      const notes = await store.listNotes();
      return {
        contents: [{ uri: "memory://notes", text: asJsonText(notes), mimeType: "application/json" }]
      };
    }
  );

  server.registerResource(
    "todos",
    "memory://todos",
    {
      title: "Todos",
      description: "All todos in the current state store",
      mimeType: "application/json"
    },
    async () => {
      const todos = await store.listTodos();
      return {
        contents: [{ uri: "memory://todos", text: asJsonText(todos), mimeType: "application/json" }]
      };
    }
  );

  server.registerResource(
    "stats",
    "memory://stats",
    {
      title: "Stats",
      description: "Derived counters from the current state store",
      mimeType: "application/json"
    },
    async () => {
      const stats = await store.getStats();
      return {
        contents: [{ uri: "memory://stats", text: asJsonText(stats), mimeType: "application/json" }]
      };
    }
  );

  server.registerResource(
    "events",
    "memory://events",
    {
      title: "Events",
      description: "Recent domain events from the current state store",
      mimeType: "application/json"
    },
    async () => {
      const events = await store.listEvents();
      return {
        contents: [{ uri: "memory://events", text: asJsonText(events), mimeType: "application/json" }]
      };
    }
  );

  server.registerResource(
    "note_by_id",
    new ResourceTemplate("memory://note/{id}", {
      list: async () => {
        const notes = await store.listNotes();
        return {
          resources: notes.map((note) => ({
            name: note.title,
            uri: `memory://note/${note.id}`,
            description: `Note ${note.id}`,
            mimeType: "application/json"
          }))
        };
      }
    }),
    {
      title: "Note By Id",
      description: "Read one note by id",
      mimeType: "application/json"
    },
    async (_uri, variables) => {
      const note = await store.getNote(variables.id);
      return {
        contents: [
          {
            uri: `memory://note/${variables.id}`,
            text: asJsonText(note ?? { error: "Not found", id: variables.id }),
            mimeType: "application/json"
          }
        ]
      };
    }
  );

  server.registerResource(
    "todo_by_id",
    new ResourceTemplate("memory://todo/{id}", {
      list: async () => {
        const todos = await store.listTodos();
        return {
          resources: todos.map((todo) => ({
            name: todo.title,
            uri: `memory://todo/${todo.id}`,
            description: `Todo ${todo.id}`,
            mimeType: "application/json"
          }))
        };
      }
    }),
    {
      title: "Todo By Id",
      description: "Read one todo by id",
      mimeType: "application/json"
    },
    async (_uri, variables) => {
      const todo = await store.getTodo(variables.id);
      return {
        contents: [
          {
            uri: `memory://todo/${variables.id}`,
            text: asJsonText(todo ?? { error: "Not found", id: variables.id }),
            mimeType: "application/json"
          }
        ]
      };
    }
  );

  server.registerPrompt(
    "daily_review",
    {
      title: "Daily Review",
      description: "Assemble a compact daily review prompt from the stored notes and todos.",
      argsSchema: {
        date: z.string().describe("Review date, for example 2026-04-13")
      }
    },
    async ({ date }) => {
      const notes = await store.listNotes();
      const openTodos = await store.listTodos({ status: "open" });
      const doneTodos = await store.listTodos({ status: "done" });

      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: [
                `Please write a daily review for ${date}.`,
                `Open todos: ${openTodos.length}`,
                `Completed todos: ${doneTodos.length}`,
                `Notes snapshot:`,
                asJsonText(notes)
              ].join("\n")
            }
          }
        ]
      };
    }
  );

  return { server, store, statePath };
}

export async function startServer() {
  if (process.env.MCP_DEBUG_RAW === "1") {
    process.stdin.on("data", (chunk) => {
      console.error(`[raw-stdin] ${chunk.toString("utf8")}`);
    });
  }

  const { server, statePath } = await createServerRuntime(process.env.MCP_STATE_PATH || defaultStatePath);
  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stdin.resume();
  console.error(`Local MCP server running on stdio with state file: ${statePath}`);
  return { server, transport };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const keepAlive = setInterval(() => {}, 1 << 30);

  const shutdown = () => {
    clearInterval(keepAlive);
    process.exit(0);
  };

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);

  startServer().catch((error) => {
    clearInterval(keepAlive);
    console.error(error);
    process.exitCode = 1;
  });
}
