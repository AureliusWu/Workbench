import { describe, expect, it } from "vitest";
import type { Note, Task } from "../types";
import { searchWorkspace } from "./workspaceSearch";

const task = (id: string, title = id, steps: Task["steps"] = []): Task => ({
  id, title, steps, date: "", time: "", priority: "medium", done: false,
  createdAt: "2026-11-30T00:00:00Z", repeat: "none", estimate: 0, reminder: false,
});
const note = (id: string, text = id): Note => ({
  id, text, color: "pink", createdAt: "2026-11-30T00:00:00Z", tagIds: [],
});

describe("workspace search", () => {
  it("preserves source order, original records, case-insensitive text and checklist matches", () => {
    const tasks = [task("missing"), task("title", "Meeting"), task("step", "other", [
      {id: "one", title: "MEETING notes", done: true},
    ])];
    const notes = [note("missing"), {...note("archived", "Meeting archive"), archivedAt: "2026-11-29T00:00:00Z"}];
    const hits = searchWorkspace(tasks, notes, "  meeting ");
    expect(hits).toEqual([
      {kind: "task", data: tasks[1]}, {kind: "task", data: tasks[2]}, {kind: "note", data: notes[1]},
    ]);
    expect(hits[0].data).toBe(tasks[1]);
    expect(searchWorkspace(tasks, notes, "   ")).toEqual([]);
    expect(searchWorkspace(tasks, notes, "not present")).toEqual([]);
  });

  it("stops reading each category once its displayed quota is filled", () => {
    const tasks = Array.from({length: 12}, (_, i) => task(String(i), "match"));
    const notes = Array.from({length: 8}, (_, i) => note(String(i), "match"));
    const unusedTask = task("unused");
    const unusedNote = note("unused");
    Object.defineProperty(unusedTask, "title", {get() { throw new Error("discarded task was scanned"); }});
    Object.defineProperty(unusedNote, "text", {get() { throw new Error("discarded note was scanned"); }});
    const hits = searchWorkspace([...tasks, unusedTask], [...notes, unusedNote], "match");
    expect(hits).toHaveLength(20);
    expect(hits.map(hit => hit.data)).toEqual([...tasks, ...notes]);
  });
});
