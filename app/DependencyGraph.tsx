"use client"
import ReactFlow, { Background, Controls, Node, Edge } from 'reactflow';
import 'reactflow/dist/style.css';
import type { TodoWithDeps } from '@/lib/types';

const COL_WIDTH = 180;
const ROW_HEIGHT = 80;

function computeDepths(todos: TodoWithDeps[]): Map<number, number> {
  const byId = new Map(todos.map((t) => [t.id, t]));
  const depths = new Map<number, number>();
  const visit = (id: number, visiting: Set<number>): number => {
    const cached = depths.get(id);
    if (cached !== undefined) return cached;
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const t = byId.get(id);
    if (!t || t.dependencies.length === 0) {
      depths.set(id, 0);
      return 0;
    }
    let max = 0;
    for (const dep of t.dependencies) {
      const d = visit(dep.id, visiting) + 1;
      if (d > max) max = d;
    }
    visiting.delete(id);
    depths.set(id, max);
    return max;
  };
  for (const t of todos) visit(t.id, new Set());
  return depths;
}

export function DependencyGraph({
  todos,
  criticalPath,
}: {
  todos: TodoWithDeps[];
  criticalPath: Set<number>;
}) {
  const real = todos.filter((t) => t.id > 0);
  const depths = computeDepths(real);
  const rowCounter = new Map<number, number>();
  const nodes: Node[] = real.map((t) => {
    const depth = depths.get(t.id) ?? 0;
    const row = rowCounter.get(depth) ?? 0;
    rowCounter.set(depth, row + 1);
    const onCp = criticalPath.has(t.id);
    return {
      id: String(t.id),
      data: { label: t.title },
      position: { x: depth * COL_WIDTH, y: row * ROW_HEIGHT },
      style: {
        border: onCp ? '2px solid #facc15' : '1px solid #cbd5e1',
        background: onCp ? '#fef9c3' : '#ffffff',
        borderRadius: 6,
        padding: 6,
        fontSize: 12,
        width: COL_WIDTH - 40,
      },
    };
  });
  const edges: Edge[] = real.flatMap((t) =>
    t.dependencies.map((dep) => {
      const onCp = criticalPath.has(t.id) && criticalPath.has(dep.id);
      return {
        id: `${dep.id}->${t.id}`,
        source: String(dep.id),
        target: String(t.id),
        animated: onCp,
        style: onCp ? { stroke: '#facc15', strokeWidth: 2 } : undefined,
      };
    }),
  );

  if (real.length === 0) return null;
  return (
    <div className="bg-white rounded-lg shadow mt-6" style={{ height: 400 }}>
      <ReactFlow nodes={nodes} edges={edges} fitView>
        <Background />
        <Controls />
      </ReactFlow>
    </div>
  );
}
