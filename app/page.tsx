"use client"
import { Todo } from '@prisma/client';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import { apiGet, apiPost, apiDelete } from '@/lib/api';
import { CreateTodoBody, TodoWithDeps } from '@/lib/types';
import { computeEarliestStart, computeCriticalPath } from '@/lib/analyze';
import { DependencyGraph } from './DependencyGraph';

const fmt = (d: Date) => d.toLocaleDateString(undefined, { timeZone: 'UTC' });

function TodoImage({ src, alt, pending }: { src: string; alt: string; pending: boolean }) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  const showLoading = pending || (src && status === 'loading');
  const showUnavailable = !pending && (!src || status === 'error');
  return (
    <div className="w-16 h-16 bg-gray-200 rounded overflow-hidden relative flex items-center justify-center flex-shrink-0">
      {showLoading && <span className="text-xs text-gray-500">Loading...</span>}
      {showUnavailable && <span className="text-xs text-gray-400">Image unavailable</span>}
      {src && (
        <Image
          src={src}
          alt={alt}
          width={64}
          height={64}
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('error')}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity ${status === 'loaded' ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </div>
  );
}

export default function Home() {
  const [newTodo, setNewTodo] = useState('');
  const [newDueDate, setNewDueDate] = useState('');
  const [newNotBeforeDate, setNewNotBeforeDate] = useState('');
  const [newDependencyIds, setNewDependencyIds] = useState<Todo['id'][]>([]);
  const [todos, setTodos] = useState<TodoWithDeps[]>([]);
  const [criticalPathTarget, setCriticalPathTarget] = useState<Todo['id'] | null>(null);

  useEffect(() => {
    fetchTodos();
  }, []);

  const fetchTodos = async () => {
    try {
      const raw = await apiGet<TodoWithDeps[]>('/api/todos');
      const data: TodoWithDeps[] = raw.map((t) => ({
        ...t,
        dueDate: t.dueDate ? new Date(t.dueDate) : null,
        notBeforeDate: t.notBeforeDate ? new Date(t.notBeforeDate) : null,
        createdAt: new Date(t.createdAt),
      }));
      setTodos(data);
    } catch (error) {
      console.error('Failed to fetch todos:', error);
    }
  };

  const handleAddTodo = async () => {
    if (!newTodo.trim()) return;
    if (newDueDate) {
      const earliestStarts = computeEarliestStart(todos);
      let earliest: Date | null = newNotBeforeDate ? new Date(newNotBeforeDate) : null;
      for (const id of newDependencyIds) {
        const dep = todos.find((t) => t.id === id);
        if (!dep) continue;
        for (const candidate of [dep.dueDate, earliestStarts.get(id) ?? null]) {
          if (!candidate) continue;
          if (!earliest || candidate > earliest) earliest = candidate;
        }
      }
      const due = new Date(newDueDate);
      if (earliest && due < earliest) {
        const ok = window.confirm(
          `Due date (${fmt(due)}) is before the earliest possible start (${fmt(earliest)}). Submit anyway?`,
        );
        if (!ok) return;
      }
    }
    const body: CreateTodoBody = {
      title: newTodo,
      dueDate: newDueDate || null,
      notBeforeDate: newNotBeforeDate || null,
      dependencyIds: newDependencyIds,
    };
    const tempId = -Date.now();
    const tempTodo: TodoWithDeps = {
      id: tempId,
      title: body.title,
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
      notBeforeDate: body.notBeforeDate ? new Date(body.notBeforeDate) : null,
      imageUrl: '',
      createdAt: new Date(),
      dependencies: newDependencyIds.map((id) => ({ id })),
    };
    setTodos((prev) => [tempTodo, ...prev]);
    setNewTodo('');
    setNewDueDate('');
    setNewNotBeforeDate('');
    setNewDependencyIds([]);
    try {
      const raw = await apiPost<CreateTodoBody, TodoWithDeps>('/api/todos', body);
      const real: TodoWithDeps = {
        ...raw,
        dueDate: raw.dueDate ? new Date(raw.dueDate) : null,
        notBeforeDate: raw.notBeforeDate ? new Date(raw.notBeforeDate) : null,
        createdAt: new Date(raw.createdAt),
      };
      setTodos((prev) => prev.map((t) => (t.id === tempId ? real : t)));
    } catch (error) {
      console.error('Failed to add todo:', error);
      setTodos((prev) => prev.filter((t) => t.id !== tempId));
    }
  };

  const handleDeleteTodo = async (id: Todo['id']) => {
    try {
      await apiDelete(`/api/todos/${id}`);
      fetchTodos();
    } catch (error) {
      console.error('Failed to delete todo:', error);
    }
  };

  const earliestStart = computeEarliestStart(todos);
  const criticalPath = criticalPathTarget !== null
    ? computeCriticalPath(todos, criticalPathTarget)
    : new Set<number>();

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-500 to-red-500 flex flex-col items-center p-4">
      <div className="w-full max-w-md">
        <h1 className="text-4xl font-bold text-center text-white mb-8">Things To Do App</h1>
        <div className="mb-6 bg-white rounded-lg p-3 shadow">
          <input
            type="text"
            className="w-full p-2 mb-2 focus:outline-none text-gray-700 border-b border-gray-200"
            placeholder="Add a new todo"
            value={newTodo}
            onChange={(e) => setNewTodo(e.target.value)}
          />
          <div className="flex flex-col gap-2 mb-2">
            <label className="text-xs text-gray-500 flex items-center gap-2">
              Due by
              <input
                type="date"
                className="flex-grow p-1 text-gray-700 focus:outline-none border-b border-gray-200"
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
              />
            </label>
            <label className="text-xs text-gray-500 flex items-center gap-2">
              Not before
              <input
                type="date"
                className="flex-grow p-1 text-gray-700 focus:outline-none border-b border-gray-200"
                value={newNotBeforeDate}
                onChange={(e) => setNewNotBeforeDate(e.target.value)}
              />
            </label>
          </div>
          {todos.filter((t) => t.id > 0).length > 0 && (
            <div className="mb-2">
              <div className="text-xs text-gray-500 mb-1">Depends on</div>
              <div className="max-h-24 overflow-y-auto border border-gray-200 rounded p-1">
                {todos.filter((t) => t.id > 0).map((t) => (
                  <label key={t.id} className="flex items-center gap-2 text-sm text-gray-700 px-1 py-0.5 hover:bg-gray-50">
                    <input
                      type="checkbox"
                      checked={newDependencyIds.includes(t.id)}
                      onChange={(e) =>
                        setNewDependencyIds((prev) =>
                          e.target.checked
                            ? [...prev, t.id]
                            : prev.filter((id) => id !== t.id),
                        )
                      }
                    />
                    {t.title}
                  </label>
                ))}
              </div>
            </div>
          )}
          <button
            onClick={handleAddTodo}
            className="w-full bg-indigo-600 text-white p-2 rounded hover:bg-indigo-700 transition duration-300"
          >
            Add
          </button>
        </div>
        <ul>
          {todos.map((todo) => {
            const pending = todo.id < 0;
            const es = earliestStart.get(todo.id) ?? null;
            const onPath = criticalPath.has(todo.id);
            const isTarget = criticalPathTarget === todo.id;
            return (
            <li
              key={todo.id}
              className={`flex justify-between items-center bg-white bg-opacity-90 p-4 mb-4 rounded-lg shadow-lg gap-3 ${pending ? 'opacity-70' : ''} ${onPath ? 'ring-2 ring-yellow-400' : ''}`}
            >
              <TodoImage src={todo.imageUrl} alt={todo.title} pending={pending} />
              <div className="flex flex-col flex-grow">
                <div className="flex items-center gap-2">
                  <span className="text-gray-800">{todo.title}</span>
                  {onPath && (
                    <span className="text-[10px] uppercase tracking-wide bg-yellow-400 text-yellow-900 px-1.5 py-0.5 rounded">Critical</span>
                  )}
                </div>
                {todo.dueDate && (
                  <span
                    className={
                      todo.dueDate < new Date()
                        ? 'text-sm text-red-600'
                        : 'text-sm text-gray-500'
                    }
                  >
                    Due {fmt(todo.dueDate)}
                  </span>
                )}
                {es && (
                  <span className="text-xs text-gray-500">
                    Earliest start {fmt(es)}
                  </span>
                )}
              </div>
              {pending ? (
                <span className="text-xs text-gray-500">Saving...</span>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCriticalPathTarget(isTarget ? null : todo.id)}
                    className={`text-xs px-2 py-1 rounded border ${isTarget ? 'bg-yellow-400 border-yellow-500 text-yellow-900' : 'border-gray-300 text-gray-600 hover:bg-gray-50'}`}
                    title="Show the critical path ending at this task"
                  >
                    {isTarget ? 'Clear' : 'Critical path'}
                  </button>
                  <button
                    onClick={() => handleDeleteTodo(todo.id)}
                    className="text-red-500 hover:text-red-700 transition duration-300"
                  >
                    {/* Delete Icon */}
                    <svg
                      className="w-6 h-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </div>
              )}
            </li>
            );
          })}
        </ul>
      </div>
      <div className="w-full max-w-4xl">
        <DependencyGraph todos={todos} criticalPath={criticalPath} />
      </div>
    </div>
  );
}
