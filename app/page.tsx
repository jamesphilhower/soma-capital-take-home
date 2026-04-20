"use client"
import { Todo } from '@prisma/client';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import { apiGet, apiPost, apiDelete } from '@/lib/api';
import { CreateTodoBody } from '@/lib/types';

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
  const [todos, setTodos] = useState<Todo[]>([]);

  useEffect(() => {
    fetchTodos();
  }, []);

  const fetchTodos = async () => {
    try {
      const raw = await apiGet<Todo[]>('/api/todos');
      const data: Todo[] = raw.map((t) => ({
        ...t,
        dueDate: t.dueDate ? new Date(t.dueDate) : null,
        createdAt: new Date(t.createdAt),
      }));
      setTodos(data);
    } catch (error) {
      console.error('Failed to fetch todos:', error);
    }
  };

  const handleAddTodo = async () => {
    if (!newTodo.trim()) return;
    const body: CreateTodoBody = {
      title: newTodo,
      dueDate: newDueDate || null,
    };
    const tempId = -Date.now();
    const tempTodo: Todo = {
      id: tempId,
      title: body.title,
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
      imageUrl: '',
      createdAt: new Date(),
    };
    setTodos((prev) => [tempTodo, ...prev]);
    setNewTodo('');
    setNewDueDate('');
    try {
      const raw = await apiPost<CreateTodoBody, Todo>('/api/todos', body);
      const real: Todo = {
        ...raw,
        dueDate: raw.dueDate ? new Date(raw.dueDate) : null,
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

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-500 to-red-500 flex flex-col items-center p-4">
      <div className="w-full max-w-md">
        <h1 className="text-4xl font-bold text-center text-white mb-8">Things To Do App</h1>
        <div className="flex mb-6">
          <input
            type="text"
            className="flex-grow p-3 rounded-l-full focus:outline-none text-gray-700"
            placeholder="Add a new todo"
            value={newTodo}
            onChange={(e) => setNewTodo(e.target.value)}
          
          />
          <input
            type="date"
            className="p-3 bg-white text-gray-700 focus:outline-none"
            value={newDueDate}
            onChange={(e) => setNewDueDate(e.target.value)}
          />
          <button
            onClick={handleAddTodo}
            className="bg-white text-indigo-600 p-3 rounded-r-full hover:bg-gray-100 transition duration-300"
          >
            Add
          </button>
        </div>
        <ul>
          {todos.map((todo) => {
            const pending = todo.id < 0;
            return (
            <li
              key={todo.id}
              className={`flex justify-between items-center bg-white bg-opacity-90 p-4 mb-4 rounded-lg shadow-lg gap-3 ${pending ? 'opacity-70' : ''}`}
            >
              <TodoImage src={todo.imageUrl} alt={todo.title} pending={pending} />
              <div className="flex flex-col flex-grow">
                <span className="text-gray-800">{todo.title}</span>
                {todo.dueDate && (
                  <span
                    className={
                      todo.dueDate < new Date()
                        ? 'text-sm text-red-600'
                        : 'text-sm text-gray-500'
                    }
                  >
                    Due {todo.dueDate.toLocaleDateString()}
                  </span>
                )}
              </div>
              {pending ? (
                <span className="text-xs text-gray-500">Saving...</span>
              ) : (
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
              )}
            </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
