import type { TodoWithDeps } from './types';

/**
 * earliestStart(T) = max(T.notBeforeDate, max(dep.dueDate for each dep with a dueDate)).
 * null if nothing constrains T.
 */
export function computeEarliestStart(todos: TodoWithDeps[]): Map<number, Date | null> {
  const byId = new Map(todos.map((t) => [t.id, t]));
  const earliestStart = new Map<number, Date | null>();

  const compute = (id: number, visiting: Set<number>): Date | null => {
    if (earliestStart.has(id)) return earliestStart.get(id)!;
    if (visiting.has(id)) return null; // cycle guard (shouldn't happen if API rejects cycles)
    visiting.add(id);
    const t = byId.get(id);
    if (!t) return null;
    let latest: Date | null = t.notBeforeDate ?? null;
    for (const dep of t.dependencies) {
      const d = byId.get(dep.id);
      if (!d || !d.dueDate) continue;
      if (!latest || d.dueDate > latest) latest = d.dueDate;
    }
    visiting.delete(id);
    earliestStart.set(id, latest);
    return latest;
  };

  for (const t of todos) compute(t.id, new Set());
  return earliestStart;
}

/**
 * Trace back from a target todo through the binding-dep at each step.
 * Returns the set of todo ids on the critical path ending at targetId.
 */
export function computeCriticalPath(
  todos: TodoWithDeps[],
  targetId: number,
): Set<number> {
  const byId = new Map(todos.map((t) => [t.id, t]));
  const path = new Set<number>();
  const trace = (id: number) => {
    if (path.has(id)) return;
    path.add(id);
    const t = byId.get(id);
    if (!t) return;
    let constrainingDep: number | null = null;
    let constrainingDate: Date | null = t.notBeforeDate ?? null;
    for (const dep of t.dependencies) {
      const d = byId.get(dep.id);
      if (!d || !d.dueDate) continue;
      if (!constrainingDate || d.dueDate > constrainingDate) {
        constrainingDate = d.dueDate;
        constrainingDep = dep.id;
      }
    }
    if (constrainingDep !== null) trace(constrainingDep);
  };
  trace(targetId);
  return path;
}
