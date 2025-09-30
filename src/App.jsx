import { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "todos-v1";

const priorities = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

export default function App() {
  const [todos, setTodos] = useState(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    try { return raw ? JSON.parse(raw) : []; } catch { return []; }
  });
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("created");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  }, [todos]);

  useEffect(() => {
    document.body.style.background = "#f8fafc";
    document.body.style.overflowX = "hidden";
  }, []);

  const filtered = useMemo(() => {
    let list = [...todos];
    if (filter === "active") list = list.filter(t => !t.completed);
    if (filter === "completed") list = list.filter(t => t.completed);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(t => t.title.toLowerCase().includes(q) || t.notes?.toLowerCase().includes(q));
    }
    if (sortBy === "due") {
      list.sort((a, b) => (a.dueDate || "9999-12-31").localeCompare(b.dueDate || "9999-12-31"));
    } else if (sortBy === "priority") {
      const order = { high: 0, medium: 1, low: 2 };
      list.sort((a, b) => (order[a.priority] ?? 3) - (order[b.priority] ?? 3));
    } else {
      list.sort((a, b) => a.createdAt - b.createdAt);
    }
    return list;
  }, [todos, filter, query, sortBy]);

  function addTodo({ title, notes, dueDate, priority }) {
    const id = crypto.randomUUID();
    setTodos(prev => [...prev, { id, title, notes, dueDate, priority, completed: false, createdAt: Date.now() }]);
  }

  function updateTodo(id, patch) {
    setTodos(prev => prev.map(t => (t.id === id ? { ...t, ...patch } : t)));
  }

  function removeTodo(id) { setTodos(prev => prev.filter(t => t.id !== id)); }
  function clearCompleted() { setTodos(prev => prev.filter(t => !t.completed)); }

  const activeCount = todos.filter(t => !t.completed).length;
  const completedCount = todos.length - activeCount;

  return (
    <div className="min-h-screen flex flex-col text-slate-900">
      <Header />
      <main className="flex-1 px-4 sm:px-6 py-8">
        <div className="mx-auto max-w-3xl grid gap-6">
          <Creator onAdd={addTodo} />
          <Toolbar
            filter={filter}
            setFilter={setFilter}
            query={query}
            setQuery={setQuery}
            sortBy={sortBy}
            setSortBy={setSortBy}
            activeCount={activeCount}
            completedCount={completedCount}
            onClearCompleted={clearCompleted}
          />
          <List
            todos={filtered}
            onToggle={(id) => updateTodo(id, { completed: !todos.find(t => t.id === id)?.completed })}
            onEdit={(id, patch) => updateTodo(id, patch)}
            onDelete={removeTodo}
          />
        </div>
      </main>
      <Footer />
    </div>
  );
}

function Header() {
  return (
    <header className="border-b border-slate-200 bg-white/80 backdrop-blur sticky top-0 z-40">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="inline-block h-8 w-8 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600" />
          <span>Task Tracker</span>
        </div>
        <span className="text-sm text-slate-600 hidden sm:block">Stay organized. Ship faster.</span>
      </div>
    </header>
  );
}

function Creator({ onAdd }) {
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState("medium");

  function submit(e) {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    onAdd({ title: t, notes: notes.trim() || "", dueDate: dueDate || null, priority });
    setTitle(""); setNotes(""); setDueDate(""); setPriority("medium");
  }

  return (
    <section aria-labelledby="add-task" className="card">
      <h2 id="add-task" className="font-semibold">Add Task</h2>
      <form onSubmit={submit} className="mt-3 grid gap-3 md:grid-cols-2">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Task title *" className="input md:col-span-2" />
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (optional)" rows={3} className="textarea md:col-span-2" />
        <div className="grid grid-cols-2 gap-3">
          <input type="date" value={dueDate || ""} onChange={(e) => setDueDate(e.target.value)} className="input" />
          <select value={priority} onChange={(e) => setPriority(e.target.value)} className="select">
            {priorities.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
        </div>
        <div className="md:col-span-2">
          <button type="submit" className="btn-primary w-full md:w-auto">Add Task</button>
        </div>
      </form>
    </section>
  );
}

function Toolbar({ filter, setFilter, query, setQuery, sortBy, setSortBy, activeCount, completedCount, onClearCompleted }) {
  return (
    <section className="card">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 p-1">
          {[
            { key: "all", label: `All (${activeCount + completedCount})` },
            { key: "active", label: `Active (${activeCount})` },
            { key: "completed", label: `Completed (${completedCount})` },
          ].map(tab => (
            <button key={tab.key} onClick={() => setFilter(tab.key)} className={`filter-btn ${filter === tab.key ? "active" : ""}`}>
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search tasks..." className="input min-w-[220px]" />
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="select">
            <option value="created">Sort: Created</option>
            <option value="due">Sort: Due Date</option>
            <option value="priority">Sort: Priority</option>
          </select>
          <button onClick={onClearCompleted} className="btn-outline">Clear Completed</button>
        </div>
      </div>
    </section>
  );
}

function List({ todos, onToggle, onEdit, onDelete }) {
  if (!todos.length) {
    return (
      <section className="card border-dashed text-center text-slate-500">
        No tasks yet. Add your first task above.
      </section>
    );
  }
  return (
    <section className="grid gap-3">
      {todos.map(t => (
        <Item key={t.id} todo={t} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} />
      ))}
    </section>
  );
}

function Item({ todo, onToggle, onEdit, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(todo.title);
  const [notes, setNotes] = useState(todo.notes || "");
  const [dueDate, setDueDate] = useState(todo.dueDate || "");
  const [priority, setPriority] = useState(todo.priority || "medium");

  function save() {
    const t = title.trim();
    if (!t) return;
    onEdit(todo.id, { title: t, notes: notes.trim(), dueDate: dueDate || null, priority });
    setEditing(false);
  }

  return (
    <article className="card card-hover">
      <div className="flex items-start gap-3">
        <input type="checkbox" checked={todo.completed} onChange={() => onToggle(todo.id)} className="mt-1 h-5 w-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
        <div className="flex-1 min-w-0">
          {!editing ? (
            <div>
              <div className={`font-medium ${todo.completed ? "line-through text-slate-400" : ""}`}>{todo.title}</div>
              {todo.notes && <div className="mt-1 text-sm text-slate-600 whitespace-pre-wrap">{todo.notes}</div>}
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                {todo.dueDate && <span className="pill">Due: {formatDate(todo.dueDate)}</span>}
                <span className="pill">Priority: {titleCase(todo.priority)}</span>
                <button onClick={() => setEditing(true)} className="underline hover:text-indigo-600">Edit</button>
                <button onClick={() => onDelete(todo.id)} className="underline hover:text-red-600">Delete</button>
              </div>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              <input value={title} onChange={(e) => setTitle(e.target.value)} className="input md:col-span-2" />
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="textarea md:col-span-2" />
              <div className="grid grid-cols-2 gap-3">
                <input type="date" value={dueDate || ""} onChange={(e) => setDueDate(e.target.value)} className="input" />
                <select value={priority} onChange={(e) => setPriority(e.target.value)} className="select">
                  {priorities.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                </select>
              </div>
              <div className="md:col-span-2 flex gap-2">
                <button onClick={save} className="btn-primary">Save</button>
                <button onClick={() => setEditing(false)} className="btn-outline">Cancel</button>
              </div>
            </div>
          )}
        </div>
        <PriorityDot priority={todo.priority} />
      </div>
    </article>
  );
}

function PriorityDot({ priority }) {
  const color = priority === "high" ? "bg-red-500" : priority === "medium" ? "bg-amber-500" : "bg-emerald-500";
  return <span title={`Priority: ${titleCase(priority)}`} className={`mt-1 h-3 w-3 rounded-full ${color}`} />;
}

function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white/70">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-6 text-sm text-slate-600 flex items-center justify-between">
        <span>© {new Date().getFullYear()} Devone Charles</span>
        <span className="hidden sm:inline">Local data only • Stored in your browser</span>
      </div>
    </footer>
  );
}

function titleCase(s = "") { return s.slice(0,1).toUpperCase() + s.slice(1); }
function formatDate(iso) {
  try { const d = new Date(iso + "T00:00:00"); return d.toLocaleDateString([], { month: "short", day: "numeric" }); } catch { return iso; }
}
