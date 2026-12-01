"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  CATEGORY_LABELS,
  FACT_CATEGORIES,
  STATUS_LABELS,
  type FactCategory,
  type FactStatus,
  type MemoryFact,
} from "@/lib/memory/types";
import { Icon } from "../Icon";
import { DecisionsPanel } from "./DecisionsPanel";

interface Stats {
  total: number;
  confirmed: number;
  hypothesis: number;
  obsolete: number;
}

interface Version {
  version: number;
  content: string;
  status: string;
  changed_by: string;
  change_reason: string | null;
  changed_at: string;
}

const STATUS_TONE: Record<FactStatus, string> = {
  confirmed: "border-good/50 text-good",
  hypothesis: "border-warn/50 text-warn",
  obsolete: "border-line text-dim line-through",
};

const fmtDate = (d: string | Date) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(d));

/** Écran MEMORY : recherche, ajout, correction, suppression et historique. */
export function MemoryManager() {
  const [tab, setTab] = useState<"facts" | "decisions">("facts");
  const [facts, setFacts] = useState<MemoryFact[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<FactCategory | "">("");
  const [status, setStatus] = useState<FactStatus | "">("");
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [history, setHistory] = useState<{ id: string; versions: Version[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ q, category, status });
    const res = await fetch(`/api/memory?${params}`);
    if (res.ok) {
      const data = await res.json();
      setFacts(data.facts);
      setStats(data.stats);
    } else setError("Impossible de charger la mémoire.");
    setLoading(false);
  }, [q, category, status]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  async function save(id: string | null, payload: Record<string, unknown>) {
    setError(null);
    const res = await fetch(id ? `/api/memory/${id}` : "/api/memory", {
      method: id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      setError((await res.json().catch(() => ({}))).error ?? "Échec de l'enregistrement.");
      return false;
    }
    setAdding(false);
    setEditing(null);
    await load();
    return true;
  }

  async function remove(f: MemoryFact) {
    if (!confirm(`Supprimer définitivement ce fait et tout son historique ?\n\n« ${f.content} »`)) return;
    await fetch(`/api/memory/${f.id}`, { method: "DELETE" });
    await load();
  }

  async function showHistory(id: string) {
    if (history?.id === id) return setHistory(null);
    const res = await fetch(`/api/memory/${id}`);
    if (res.ok) setHistory({ id, versions: (await res.json()).history });
  }

  return (
    <div>
      <div className="mb-5 flex gap-1 border-b border-line">
        {(["facts", "decisions"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm ${tab === t ? "border-cyan text-text" : "border-transparent text-muted hover:text-text"}`}
          >
            {t === "facts" ? "Faits mémorisés" : "Historique des décisions"}
          </button>
        ))}
      </div>

      {tab === "decisions" ? (
        <DecisionsPanel />
      ) : (
        <>
          {stats && (
            <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                ["Total", stats.total, "text-text"],
                ["Confirmés", stats.confirmed, "text-good"],
                ["Hypothèses", stats.hypothesis, "text-warn"],
                ["Obsolètes", stats.obsolete, "text-dim"],
              ].map(([label, value, tone]) => (
                <div key={label as string} className="panel p-3">
                  <div className="label">{label}</div>
                  <div className={`num mt-1 text-xl ${tone}`}>{value}</div>
                </div>
              ))}
            </div>
          )}

          <div className="mb-4 flex flex-col gap-2 md:flex-row">
            <div className="relative flex-1">
              <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-dim" />
              <input
                className="input pl-10"
                placeholder="Rechercher dans la mémoire…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                aria-label="Rechercher dans la mémoire"
              />
            </div>
            <select className="input md:w-48" value={category} onChange={(e) => setCategory(e.target.value as FactCategory | "")} aria-label="Catégorie">
              <option value="">Toutes catégories</option>
              {FACT_CATEGORIES.map((c) => (
                <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
              ))}
            </select>
            <select className="input md:w-44" value={status} onChange={(e) => setStatus(e.target.value as FactStatus | "")} aria-label="Fiabilité">
              <option value="">Toute fiabilité</option>
              {(Object.keys(STATUS_LABELS) as FactStatus[]).map((s) => (
                <option key={s} value={s}>{STATUS_LABELS[s]}</option>
              ))}
            </select>
            <button className="btn btn-primary justify-center" onClick={() => setAdding(true)}>
              <Icon name="plus" /> Ajouter
            </button>
          </div>

          {error && <p className="mb-3 text-sm text-bad">{error}</p>}

          {adding && <FactForm onCancel={() => setAdding(false)} onSave={(p) => save(null, p)} />}

          {loading && facts.length === 0 ? (
            <p className="text-muted">Chargement…</p>
          ) : facts.length === 0 ? (
            <div className="panel p-6 text-center text-muted">
              {q || category || status
                ? "Aucun fait ne correspond à cette recherche."
                : "La mémoire est vide. Parlez à JARVIS ou ajoutez un fait manuellement."}
            </div>
          ) : (
            <ul className="space-y-2">
              {facts.map((f) => (
                <li key={f.id} className="panel p-4">
                  {editing === f.id ? (
                    <FactForm fact={f} onCancel={() => setEditing(null)} onSave={(p) => save(f.id, p)} />
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <p className={`text-[0.95rem] ${f.status === "obsolete" ? "text-dim line-through" : "text-text"}`}>{f.content}</p>
                        <div className="flex shrink-0 gap-1">
                          <button className="p-1.5 text-dim hover:text-cyan" onClick={() => showHistory(f.id)} aria-label="Historique des modifications" title="Historique">
                            <Icon name="history" size={16} />
                          </button>
                          <button className="p-1.5 text-dim hover:text-cyan" onClick={() => setEditing(f.id)} aria-label="Corriger" title="Corriger">
                            <Icon name="edit" size={16} />
                          </button>
                          <button className="p-1.5 text-dim hover:text-bad" onClick={() => remove(f)} aria-label="Supprimer" title="Supprimer">
                            <Icon name="trash" size={16} />
                          </button>
                        </div>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className={`chip ${STATUS_TONE[f.status]}`}>{STATUS_LABELS[f.status]}</span>
                        <span className="chip">{CATEGORY_LABELS[f.category]}</span>
                        {f.project && <span className="chip">{f.project}</span>}
                        <span className="text-xs text-dim">
                          {f.source} · v{f.version} · {fmtDate(f.updated_at)}
                        </span>
                      </div>
                      {history?.id === f.id && (
                        <ol className="mt-3 space-y-2 border-l border-line pl-4">
                          {history.versions.map((v) => (
                            <li key={v.version} className="text-sm">
                              <div className="text-xs text-dim">
                                v{v.version} · {fmtDate(v.changed_at)} · par {v.changed_by}
                                {v.change_reason ? ` · ${v.change_reason}` : ""} · {STATUS_LABELS[v.status as FactStatus] ?? v.status}
                              </div>
                              <div className="text-muted">{v.content}</div>
                            </li>
                          ))}
                        </ol>
                      )}
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function FactForm({
  fact,
  onSave,
  onCancel,
}: {
  fact?: MemoryFact;
  onSave: (payload: Record<string, unknown>) => Promise<boolean>;
  onCancel: () => void;
}) {
  const [content, setContent] = useState(fact?.content ?? "");
  const [category, setCategory] = useState<FactCategory>(fact?.category ?? "business");
  const [project, setProject] = useState(fact?.project ?? "");
  const [status, setStatus] = useState<FactStatus>(fact?.status ?? "confirmed");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    const payload: Record<string, unknown> = { content, category, project: project || (fact ? null : undefined), status };
    if (fact) payload.reason = reason || "Correction par Hamza";
    await onSave(payload);
    setSaving(false);
  }

  return (
    <form onSubmit={submit} className={`${fact ? "" : "panel mb-4 p-4"} space-y-3`}>
      <textarea
        className="input min-h-20"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Ex : Le coût fournisseur du masque en soie est de 6,20 $ l'unité (devis de novembre 2026)."
        required
        aria-label="Contenu du fait"
      />
      <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
        <select className="input" value={category} onChange={(e) => setCategory(e.target.value as FactCategory)} aria-label="Catégorie">
          {FACT_CATEGORIES.map((c) => (
            <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
          ))}
        </select>
        <input className="input" value={project} onChange={(e) => setProject(e.target.value)} placeholder="Projet (ex : celyne)" aria-label="Projet" />
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value as FactStatus)} aria-label="Fiabilité">
          {(Object.keys(STATUS_LABELS) as FactStatus[]).map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s]}</option>
          ))}
        </select>
      </div>
      {fact && (
        <input className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Raison de la correction (facultatif)" aria-label="Raison" />
      )}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Annuler</button>
        <button type="submit" className="btn btn-primary" disabled={saving || !content.trim()}>
          {fact ? "Enregistrer la correction" : "Mémoriser"}
        </button>
      </div>
    </form>
  );
}
