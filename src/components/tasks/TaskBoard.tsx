"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { PRIORITY_LABELS, type Task, type TaskStatus } from "@/lib/tasks/types";
import { Icon } from "../Icon";

const PRIORITY_TONE: Record<Task["priority"], string> = {
  1: "border-bad/60 text-bad",
  2: "border-warn/60 text-warn",
  3: "border-line text-muted",
  4: "border-line text-dim",
};

const fmtDay = (d: string) =>
  new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(new Date(`${d}T12:00:00`));

/** Écran TASKS : ajouter, terminer, filtrer les tâches. */
export function TaskBoard({ today }: { today: string }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [showDone, setShowDone] = useState(false);
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Task["priority"]>(3);
  const [dueDate, setDueDate] = useState("");
  const [project, setProject] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const res = await fetch(`/api/tasks${showDone ? "?all=1" : ""}`);
    if (res.ok) setTasks((await res.json()).tasks);
    setLoading(false);
  }, [showDone]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, priority, dueDate: dueDate || undefined, project: project || undefined }),
    });
    setTitle("");
    setDueDate("");
    await load();
  }

  async function setStatus(t: Task, status: TaskStatus) {
    setTasks((all) => all.map((x) => (x.id === t.id ? { ...x, status } : x)));
    await fetch(`/api/tasks/${t.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await load();
  }

  async function remove(t: Task) {
    if (!confirm(`Supprimer la tâche « ${t.title} » ?`)) return;
    await fetch(`/api/tasks/${t.id}`, { method: "DELETE" });
    await load();
  }

  return (
    <div>
      <form onSubmit={add} className="panel mb-6 grid grid-cols-1 gap-2 p-3 md:grid-cols-[1fr_130px_150px_130px_auto]">
        <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Nouvelle tâche…" aria-label="Titre de la tâche" />
        <select className="input" value={priority} onChange={(e) => setPriority(Number(e.target.value) as Task["priority"])} aria-label="Priorité">
          {([1, 2, 3, 4] as const).map((p) => (
            <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>
          ))}
        </select>
        <input className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} aria-label="Échéance" />
        <input className="input" value={project} onChange={(e) => setProject(e.target.value)} placeholder="Projet" aria-label="Projet" />
        <button className="btn btn-primary justify-center" disabled={!title.trim()}>
          <Icon name="plus" /> Ajouter
        </button>
      </form>

      <div className="mb-3 flex items-center justify-between">
        <span className="label">{showDone ? "Toutes les tâches" : "Tâches ouvertes"}</span>
        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} className="accent-cyan" />
          Afficher les tâches terminées
        </label>
      </div>

      {loading ? (
        <p className="text-muted">Chargement…</p>
      ) : tasks.length === 0 ? (
        <div className="panel p-6 text-center text-muted">Aucune tâche. Ajoutez-en une ou demandez à JARVIS de s&apos;en charger.</div>
      ) : (
        <ul className="space-y-2">
          {tasks.map((t) => {
            const done = t.status === "done" || t.status === "cancelled";
            const overdue = !done && t.due_date !== null && t.due_date < today;
            return (
              <li key={t.id} className="panel flex items-center gap-3 p-3">
                <button
                  onClick={() => setStatus(t, done ? "todo" : "done")}
                  className={`grid h-6 w-6 shrink-0 place-items-center rounded-md border ${done ? "border-good bg-good/20 text-good" : "border-line-strong text-transparent hover:text-cyan"}`}
                  aria-label={done ? "Rouvrir la tâche" : "Marquer comme terminée"}
                >
                  <Icon name="check" size={14} />
                </button>
                <div className="min-w-0 flex-1">
                  <div className={`truncate ${done ? "text-dim line-through" : "text-text"}`}>{t.title}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className={`chip ${PRIORITY_TONE[t.priority]}`}>{PRIORITY_LABELS[t.priority]}</span>
                    {t.due_date && (
                      <span className={`chip ${overdue ? "border-bad/60 text-bad" : t.due_date === today ? "border-warn/60 text-warn" : ""}`}>
                        {overdue ? "En retard · " : t.due_date === today ? "Aujourd'hui · " : ""}
                        {fmtDay(t.due_date)}
                      </span>
                    )}
                    {t.project && <span className="chip">{t.project}</span>}
                    {t.created_by !== "hamza" && <span className="chip">créée par {t.created_by}</span>}
                  </div>
                </div>
                <button className="p-1.5 text-dim hover:text-bad" onClick={() => remove(t)} aria-label="Supprimer la tâche">
                  <Icon name="trash" size={16} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
