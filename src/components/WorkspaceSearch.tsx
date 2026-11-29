import { useMemo, useRef, useState } from "react";
import { ArrowUpRight, Search, StickyNote, ListTodo, X } from "lucide-react";
import type { Note, Task } from "../types";

type Hit = { kind: "task"; data: Task } | { kind: "note"; data: Note };

export function WorkspaceSearch({
  tasks,
  notes,
  close,
  selectTask,
  selectNote,
}: {
  tasks: Task[];
  notes: Note[];
  close: () => void;
  selectTask: (task: Task) => void;
  selectNote: (note: Note) => void;
}) {
  const [query, setQuery] = useState("");
  const searchInput = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const hits = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    if (!term) return [];
    const includes = (value: string) =>
      value.toLocaleLowerCase().includes(term);
    const matchedTasks: Hit[] = tasks
      .filter(
        (task) =>
          includes(task.title) ||
          task.steps.some((step) => includes(step.title)),
      )
      .slice(0, 12)
      .map((data) => ({ kind: "task", data }));
    const matchedNotes: Hit[] = notes
      .filter((note) => includes(note.text))
      .slice(0, 8)
      .map((data) => ({ kind: "note", data }));
    return [...matchedTasks, ...matchedNotes];
  }, [query, tasks, notes]);
  function choose(hit: Hit) {
    if (hit.kind === "task") selectTask(hit.data);
    else selectNote(hit.data);
  }
  return (
    <div className="modal-backdrop search-backdrop" onClick={close}>
      <section
        className="modal search-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="搜索工作台"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="search-dialog-field">
          <Search size={21} />
          <input
            ref={searchInput}
            autoFocus
            aria-label="搜索待办和便笺"
            placeholder="搜索待办和便笺…"
            value={query}
            maxLength={100}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.nativeEvent.isComposing ||
                event.nativeEvent.keyCode === 229
              )
                return;
              if (event.key === "Enter" && hits.length) {
                event.preventDefault();
                choose(hits[0]);
              }
              if (hits.length && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
                event.preventDefault();
                const buttons = results.current?.querySelectorAll<HTMLButtonElement>(".search-hit");
                buttons?.[event.key === "ArrowDown" ? 0 : buttons.length - 1]?.focus();
              }
            }}
          />
          <button
            type="button"
            className="icon-button"
            onClick={close}
            aria-label="关闭搜索"
          >
            <X size={18} />
          </button>
        </div>
        <div
          ref={results}
          className="search-results"
          aria-label="搜索结果"
          onKeyDown={(event) => {
            if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
            const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>(".search-hit"));
            const index = buttons.indexOf(event.target as HTMLButtonElement);
            if (index < 0) return;
            event.preventDefault();
            const next = index + (event.key === "ArrowDown" ? 1 : -1);
            if (next < 0) searchInput.current?.focus();
            else buttons[next]?.focus();
          }}
        >
          {!hits.length && (
            <p className="search-empty" role="status">
              {query.trim()
                ? "没有找到匹配的待办或便笺。"
                : "输入关键词查找待办、子步骤和便笺正文。"}
            </p>
          )}
          {hits.map((hit) => (
            <button
              key={`${hit.kind}:${hit.data.id}`}
              type="button"
              className="search-hit"
              onClick={() => choose(hit)}
            >
              <span className={`search-hit-icon ${hit.kind}`}>
                {hit.kind === "task" ? (
                  <ListTodo size={17} />
                ) : (
                  <StickyNote size={17} />
                )}
              </span>
              <span className="search-hit-copy">
                <strong>
                  {hit.kind === "task" ? hit.data.title : hit.data.text}
                </strong>
                <small>
                  {hit.kind === "task"
                    ? `${hit.data.date || "未排期"}${hit.data.done ? " · 已完成" : ""}`
                    : hit.data.archivedAt
                      ? "已归档便笺"
                      : "便笺"}
                </small>
              </span>
              <ArrowUpRight size={15} />
            </button>
          ))}
        </div>
        <div className="search-keys">
          <span><kbd>↑</kbd> <kbd>↓</kbd> 选择</span>
          <span><kbd>Enter</kbd> 打开</span>
          <span><kbd>Esc</kbd> 关闭</span>
        </div>
      </section>
    </div>
  );
}
