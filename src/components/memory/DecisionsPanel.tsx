"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Icon } from "../Icon";

interface Decision {
  id: string;
  title: string;
  description: string;
  rationale: string | null;
  project: string | null;
  participants: string[];
  decided_on: string;
  source: string;
}

const fmtDay = (d: string) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(new Date(`${d}T12:00:00`));

/** Historique des décisions : qui a décidé quoi, quand et pourquoi. */
export function DecisionsPanel() {
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/decisions");
    if (res.ok) setDecisions((await res.json()).decisions);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function remove(d: Decision) {
    if (!confirm(`Supprimer définitivement la décision « ${d.title} » ?`)) return;
    await fetch(`/api/decisions/${d.id}`, { method: "DELETE" });
    await load();
  }

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <button className="btn btn-primary" onClick={() => setAdding(true)}>
          <Icon name="plus" /> Nouvelle décision
        </button>
      </div>
      {adding && (
        <DecisionForm
          onCancel={() => setAdding(false)}
          onSaved={async () => {
            setAdding(false);
            await load();
          }}
        />
      )}
      {decisions.length === 0 ? (
        <div className="panel p-6 text-center text-muted">
          Aucune décision enregistrée. JARVIS les note quand vous lui annoncez une décision importante.
        </div>
      ) : (
        <ol className="relative space-y-3 border-l border-line pl-5">
          {decisions.map((d) => (
            <li key={d.id} className="panel relative p-4">
              <span className="absolute -left-[27px] top-5 h-2.5 w-2.5 rounded-full bg-cyan shadow-[0_0_8px_var(--cyan)]" />
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs text-dim">{fmtDay(d.decided_on)}{d.project ? ` · ${d.project}` : ""}</div>
                  <h3 className="mt-0.5 font-medium text-text">{d.title}</h3>
                </div>
                <button className="p-1.5 text-dim hover:text-bad" onClick={() => remove(d)} aria-label="Supprimer la décision">
                  <Icon name="trash" size={16} />
                </button>
              </div>
              <p className="mt-2 text-sm text-text/90">{d.description}</p>
              {d.rationale && <p className="mt-1 text-sm text-muted">Pourquoi : {d.rationale}</p>}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {d.participants.map((p) => (
                  <span key={p} className="chip">{p}</span>
                ))}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function DecisionForm({ onCancel, onSaved }: { onCancel: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [rationale, setRationale] = useState("");
  const [project, setProject] = useState("celyne");
  const [participants, setParticipants] = useState("Hamza, Ismaïl");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/decisions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        description,
        rationale: rationale || undefined,
        project: project || undefined,
        participants: participants.split(",").map((p) => p.trim()).filter(Boolean),
      }),
    });
    if (res.ok) onSaved();
    else setError((await res.json().catch(() => ({}))).error ?? "Échec de l'enregistrement.");
  }

  return (
    <form onSubmit={submit} className="panel mb-4 space-y-3 p-4">
      <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Titre de la décision" required aria-label="Titre" />
      <textarea className="input min-h-20" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ce qui a été décidé" required aria-label="Description" />
      <textarea className="input" value={rationale} onChange={(e) => setRationale(e.target.value)} placeholder="Pourquoi (facultatif)" aria-label="Raison" />
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        <input className="input" value={project} onChange={(e) => setProject(e.target.value)} placeholder="Projet" aria-label="Projet" />
        <input className="input" value={participants} onChange={(e) => setParticipants(e.target.value)} placeholder="Participants, séparés par des virgules" aria-label="Participants" />
      </div>
      {error && <p className="text-sm text-bad">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Annuler</button>
        <button type="submit" className="btn btn-primary">Enregistrer</button>
      </div>
    </form>
  );
}
