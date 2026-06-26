"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Todo = {
  id: string;
  text: string;
  completed: boolean;
  createdAt: number;
  updatedAt: number;
};

type Filter = "all" | "active" | "completed";

const STORAGE_KEY = "todoapp.todos.v1";

function uid() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function Home() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [newText, setNewText] = useState<string>("");
  const [filter, setFilter] = useState<Filter>("all");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState<string>("");

  const inputRef = useRef<HTMLInputElement | null>(null);
  const editRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Todo[];
      if (!Array.isArray(parsed)) return;

      const normalized = parsed
        .filter((t) => t && typeof t.id === "string" && typeof t.text === "string")
        .map((t) => ({
          id: t.id,
          text: t.text,
          completed: Boolean(t.completed),
          createdAt: typeof t.createdAt === "number" ? t.createdAt : Date.now(),
          updatedAt: typeof t.updatedAt === "number" ? t.updatedAt : Date.now(),
        }));

      // Defer to the next tick to avoid the eslint/react warning about setState in effect.
      setTimeout(() => setTodos(normalized), 0);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    } catch {
      // ignore
    }
  }, [todos]);

  useEffect(() => {
    if (editingId) {
      // focus edit input after render
      setTimeout(() => editRef.current?.focus(), 0);
    }
  }, [editingId]);

  const counts = useMemo(() => {
    const total = todos.length;
    const completed = todos.filter((t) => t.completed).length;
    const active = total - completed;
    return { total, completed, active };
  }, [todos]);

  const visibleTodos = useMemo(() => {
    if (filter === "active") return todos.filter((t) => !t.completed);
    if (filter === "completed") return todos.filter((t) => t.completed);
    return todos;
  }, [todos, filter]);

  function addTodo() {
    const text = newText.trim();
    if (!text) return;

    const now = Date.now();
    const todo: Todo = {
      id: uid(),
      text,
      completed: false,
      createdAt: now,
      updatedAt: now,
    };

    setTodos((prev) => [todo, ...prev]);
    setNewText("");
    inputRef.current?.focus();
  }

  function startEdit(todo: Todo) {
    setEditingId(todo.id);
    setEditingText(todo.text);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditingText("");
  }

  function saveEdit() {
    if (!editingId) return;
    const text = editingText.trim();
    if (!text) {
      // If they cleared it, treat as delete for a clean UX
      setTodos((prev) => prev.filter((t) => t.id !== editingId));
      cancelEdit();
      return;
    }

    setTodos((prev) =>
      prev.map((t) => (t.id === editingId ? { ...t, text, updatedAt: Date.now() } : t))
    );
    cancelEdit();
  }

  function toggleComplete(id: string) {
    setTodos((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, completed: !t.completed, updatedAt: Date.now() } : t
      )
    );
  }

  function deleteTodo(id: string) {
    setTodos((prev) => prev.filter((t) => t.id !== id));
    if (editingId === id) cancelEdit();
  }

  return (
    <div className="min-h-full bg-gradient-to-b from-blue-50/70 via-white to-white">
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <header className="mb-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
                Todo
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Add, edit, save and delete — with a clean blue/white theme.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-2xl border border-blue-100 bg-white/70 px-3 py-2 shadow-sm">
              <span className="text-xs text-slate-600">Active</span>
              <span className="text-sm font-semibold text-blue-700">{counts.active}</span>
              <span className="mx-1 text-slate-300">•</span>
              <span className="text-xs text-slate-600">Total</span>
              <span className="text-sm font-semibold text-blue-700">{counts.total}</span>
            </div>
          </div>
        </header>

        <section className="rounded-3xl border border-blue-100 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <input
                ref={inputRef}
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") addTodo();
                }}
                placeholder="What do you need to do?"
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 pr-24 text-slate-900 placeholder:text-slate-400 shadow-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
              <button
                onClick={addTodo}
                className="absolute right-1 top-1 bottom-1 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow transition hover:bg-blue-700 active:bg-blue-800"
              >
                Add
              </button>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <nav className="flex flex-wrap gap-2" aria-label="Todo filters">
              <FilterButton
                label="All"
                active={filter === "all"}
                onClick={() => setFilter("all")}
              />
              <FilterButton
                label="Active"
                active={filter === "active"}
                onClick={() => setFilter("active")}
              />
              <FilterButton
                label="Completed"
                active={filter === "completed"}
                onClick={() => setFilter("completed")}
              />
            </nav>

            <div className="text-xs text-slate-500">
              {counts.total === 0 ? "No tasks yet." : `${visibleTodos.length} shown`}
            </div>
          </div>

          <div className="mt-5">
            {visibleTodos.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/30 p-6 text-center">
                <div className="text-sm font-semibold text-slate-800">
                  Nothing here.
                </div>
                <div className="mt-1 text-sm text-slate-600">
                  {filter === "completed"
                    ? "Complete a task to see it here."
                    : filter === "active"
                      ? "No active tasks right now."
                      : "Add your first task above."}
                </div>
              </div>
            ) : (
              <ul className="space-y-2">
                {visibleTodos.map((todo) => {
                  const isEditing = editingId === todo.id;
                  return (
                    <li
                      key={todo.id}
                      className="group rounded-2xl border border-slate-200 bg-white px-3 py-2 shadow-sm transition hover:border-blue-200"
                    >
                      <div className="flex items-start gap-3">
                        <label className="mt-1 flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 bg-white">
                          <input
                            type="checkbox"
                            checked={todo.completed}
                            onChange={() => toggleComplete(todo.id)}
                            className="h-4 w-4 accent-blue-600"
                            aria-label={todo.completed ? "Mark as not completed" : "Mark as completed"}
                          />
                        </label>

                        <div className="flex-1">
                          {!isEditing ? (
                            <div
                              className={
                                todo.completed
                                  ? "text-slate-500 line-through"
                                  : "text-slate-900"
                              }
                            >
                              <div className="break-words text-sm font-medium leading-6">
                                {todo.text}
                              </div>
                            </div>
                          ) : (
                            <div>
                              <input
                                ref={editRef}
                                value={editingText}
                                onChange={(e) => setEditingText(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") saveEdit();
                                  if (e.key === "Escape") cancelEdit();
                                }}
                                className="w-full rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none shadow-sm transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                              />
                              <div className="mt-1 text-xs text-slate-500">
                                Enter to save • Esc to cancel
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                          {!isEditing ? (
                            <>
                              <button
                                onClick={() => startEdit(todo)}
                                className="inline-flex items-center justify-center rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700 shadow-sm transition hover:bg-blue-50 active:bg-blue-100"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => deleteTodo(todo.id)}
                                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 active:bg-slate-100"
                              >
                                Delete
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={saveEdit}
                                className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow transition hover:bg-blue-700 active:bg-blue-800"
                              >
                                Save
                              </button>
                              <button
                                onClick={cancelEdit}
                                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 active:bg-slate-100"
                              >
                                Cancel
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {counts.total > 0 ? (
            <footer className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs text-slate-500">
                {counts.completed} completed • {counts.active} active
              </div>
              <button
                onClick={() => {
                  // quick clear completed
                  setTodos((prev) => prev.filter((t) => !t.completed));
                }}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 sm:w-auto"
              >
                Clear completed
              </button>
            </footer>
          ) : null}
        </section>

        <p className="mt-5 text-center text-xs text-slate-500">
          Stored locally in your browser.
        </p>
      </div>
    </div>
  );
}

function FilterButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={
        active
          ? "rounded-xl border border-blue-300 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 shadow-sm"
          : "rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
      }
      aria-pressed={active}
    >
      {label}
    </button>
  );
}

