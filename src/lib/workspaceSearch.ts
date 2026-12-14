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

/** Show why a result matched, including terms beyond the first visible line. */
export function searchPreview(hit: WorkspaceHit, query: string) {
  const term = query.trim().toLocaleLowerCase();
  let text = hit.kind === "task" ? hit.data.title : hit.data.text;
  let step = false;
  if (hit.kind === "task" && !text.toLocaleLowerCase().includes(term)) {
    const found = hit.data.steps.find(item => item.title.toLocaleLowerCase().includes(term));
    if (found) {
      text = found.title;
      step = true;
    }
  }
  const folded = text.toLocaleLowerCase();
  const index = folded.indexOf(term);
  // A case mapping can expand a character and invalidate offsets into the original.
  if (!term || index < 0 || folded.length !== text.length) {
    return { step, before: text, match: "", after: "" };
  }
  const prefix = Array.from(text.slice(0, index));
  const before = prefix.length > 14 ? "…" + prefix.slice(-12).join("") : prefix.join("");
  return {
    step, before, match: text.slice(index, index + term.length),
    after: text.slice(index + term.length),
  };
}
