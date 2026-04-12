import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

function nowIso() {
  return new Date().toISOString();
}

function createEmptyState() {
  return {
    notes: [],
    todos: [],
    events: [],
    metadata: {
      version: 1,
      updatedAt: nowIso()
    }
  };
}

async function ensureFile(statePath) {
  await mkdir(path.dirname(statePath), { recursive: true });

  try {
    await readFile(statePath, "utf8");
  } catch {
    await writeFile(statePath, JSON.stringify(createEmptyState(), null, 2));
  }
}

export async function createStateStore(statePath) {
  await ensureFile(statePath);
  let state = JSON.parse(await readFile(statePath, "utf8"));

  async function persist() {
    state.metadata.updatedAt = nowIso();
    await writeFile(statePath, JSON.stringify(state, null, 2));
  }

  async function recordEvent(type, payload) {
    state.events.push({
      id: crypto.randomUUID(),
      type,
      payload,
      createdAt: nowIso()
    });
    await persist();
  }

  return {
    async createNote({ title, body, tags = [] }) {
      const note = {
        id: crypto.randomUUID(),
        title,
        body,
        tags,
        createdAt: nowIso(),
        updatedAt: nowIso()
      };
      state.notes.push(note);
      await recordEvent("note.created", { id: note.id, title: note.title });
      return note;
    },

    async listNotes({ tag } = {}) {
      if (!tag) {
        return [...state.notes];
      }

      return state.notes.filter((note) => note.tags.includes(tag));
    },

    async getNote(id) {
      return state.notes.find((note) => note.id === id) || null;
    },

    async createTodo({ title, detail = "", dueDate = null }) {
      const todo = {
        id: crypto.randomUUID(),
        title,
        detail,
        dueDate,
        status: "open",
        createdAt: nowIso(),
        updatedAt: nowIso()
      };
      state.todos.push(todo);
      await recordEvent("todo.created", { id: todo.id, title: todo.title });
      return todo;
    },

    async listTodos({ status } = {}) {
      if (!status) {
        return [...state.todos];
      }

      return state.todos.filter((todo) => todo.status === status);
    },

    async getTodo(id) {
      return state.todos.find((todo) => todo.id === id) || null;
    },

    async completeTodo(id) {
      const todo = state.todos.find((entry) => entry.id === id);
      if (!todo) {
        throw new Error(`Unknown todo id: ${id}`);
      }

      todo.status = "done";
      todo.updatedAt = nowIso();
      await recordEvent("todo.completed", { id: todo.id, title: todo.title });
      return todo;
    },

    async getStats() {
      const completedTodoCount = state.todos.filter((todo) => todo.status === "done").length;
      return {
        noteCount: state.notes.length,
        todoCount: state.todos.length,
        completedTodoCount,
        openTodoCount: state.todos.length - completedTodoCount,
        eventCount: state.events.length,
        updatedAt: state.metadata.updatedAt
      };
    },

    async listEvents(limit = 20) {
      return state.events.slice(-limit).reverse();
    },

    async snapshot() {
      return structuredClone(state);
    }
  };
}
