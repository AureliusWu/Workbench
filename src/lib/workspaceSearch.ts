import type { Note, Task } from "../types";

export type WorkspaceHit =
  | { kind: "task"; data: Task }
  | { kind: "note"; data: Note };

/** Keep source order and the visible result limits without scanning discarded matches. */
export function searchWorkspace(
  tasks: readonly Task[],
  notes: readonly Note[],
  query: string,
): WorkspaceHit[] {
  const term = query.trim().toLocaleLowerCase();
  if (!term) return [];
  const includes = (value: string) => value.toLocaleLowerCase().includes(term);
  const hits: WorkspaceHit[] = [];
  for (const task of tasks) {
    if (!includes(task.title) && !task.steps.some((step) => includes(step.title))) continue;
    hits.push({ kind: "task", data: task });
    if (hits.length === 12) break;
  }
  let noteCount = 0;
  for (const note of notes) {
    if (!includes(note.text)) continue;
    hits.push({ kind: "note", data: note });
    if (++noteCount === 8) break;
  }
  return hits;
}
