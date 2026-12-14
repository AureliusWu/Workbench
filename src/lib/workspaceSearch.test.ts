import { describe, expect, it } from "vitest";
import type { Note, Task } from "../types";
import { searchPreview, searchWorkspace } from "./workspaceSearch";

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

describe("workspace search previews", () => {
  it("shows the first matching step without replacing the task title", () => {
    const data = task("meeting", "预约会议室", [
      { id: "a", title: "确认日期", done: true },
      { id: "b", title: "核对 HDMI 线", done: false },
    ]);
    expect(searchPreview({ kind: "task", data }, " hdmi ")).toEqual({
      step: true, before: "核对 ", match: "HDMI", after: " 线",
    });
    expect(searchPreview({ kind: "task", data }, "会议")).toEqual({
      step: false, before: "预约", match: "会议", after: "室",
    });
  });

  it("keeps a literal match visible in a long, multiline note without splitting emoji", () => {
    const data = note("note", "旧记录\n" + "📅".repeat(18) + "a+b 明天");
    expect(searchPreview({ kind: "note", data }, "A+B")).toEqual({
      step: false, before: "…" + "📅".repeat(12), match: "a+b", after: " 明天",
    });
  });
});
