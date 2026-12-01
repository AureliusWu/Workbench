import assert from "node:assert/strict";
import {performance} from "node:perf_hooks";
import {searchWorkspace} from "../src/lib/workspaceSearch.ts";

const tasks = Array.from({length: 50000}, (_, i) => ({id: `t${i}`, title: `Meeting ${i}`, steps: []}));
const notes = Array.from({length: 10000}, (_, i) => ({id: `n${i}`, text: `Meeting note ${i}`}));
function previous(query) {
  const term = query.trim().toLocaleLowerCase();
  if (!term) return [];
  const includes = value => value.toLocaleLowerCase().includes(term);
  return [
    ...tasks.filter(task => includes(task.title) || task.steps.some(step => includes(step.title))).slice(0, 12).map(data => ({kind: "task", data})),
    ...notes.filter(note => includes(note.text)).slice(0, 8).map(data => ({kind: "note", data})),
  ];
}
const results = [];
for (const query of ["meeting", "not-found"]) {
  assert.deepEqual(searchWorkspace(tasks, notes, query), previous(query));
  const timings = {before: [], after: []};
  for (let i = 0; i < 15; i++) {
    for (const [name, run] of [["before", () => previous(query)], ["after", () => searchWorkspace(tasks, notes, query)]]) {
      const start = performance.now();
      run();
      timings[name].push(performance.now() - start);
    }
  }
  const summary = values => {
    const sorted = values.slice().sort((a, b) => a - b);
    return {median_ms: sorted[7], worst_ms: sorted.at(-1)};
  };
  results.push({query, samples: 15, before: summary(timings.before), after: summary(timings.after)});
}
console.log(JSON.stringify({node: process.version, tasks: tasks.length, notes: notes.length, results}, null, 2));
