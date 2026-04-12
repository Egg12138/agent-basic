import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";

import { createStateStore } from "../../src/mcp/state/store.js";

test("state store persists notes, todos, and derived stats", async () => {
  const tempDir = await mkdtemp(path.join(os.tmpdir(), "agent-mcp-store-"));
  const statePath = path.join(tempDir, "state.json");

  try {
    const store = await createStateStore(statePath);
    const note = await store.createNote({
      title: "Protocol notes",
      body: "MCP starts with initialize.",
      tags: ["mcp"]
    });

    const todo = await store.createTodo({
      title: "Read lifecycle section",
      detail: "Understand initialize and capabilities"
    });

    await store.completeTodo(todo.id);

    const stats = await store.getStats();
    assert.equal(stats.noteCount, 1);
    assert.equal(stats.todoCount, 1);
    assert.equal(stats.completedTodoCount, 1);
    assert.equal(note.title, "Protocol notes");

    const raw = JSON.parse(await readFile(statePath, "utf8"));
    assert.equal(raw.notes.length, 1);
    assert.equal(raw.todos[0].status, "done");
    assert.ok(raw.events.length >= 3);
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
});
