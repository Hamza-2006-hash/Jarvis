"use client";

import { useState } from "react";

interface Item {
  id: string;
  kind: string;
  summary: string;
  requested_by: string;
  created_at: string;
}

/** File « À valider » : chaque action sensible attend votre décision. */
export function ApprovalList({ initial }: { initial: Item[] }) {
  const [items, setItems] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);

  async function decide(id: string, approve: boolean) {
    setBusy(id);
    const res = await fetch(`/api/approvals/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approve }),
    });
    if (res.ok) setItems((all) => all.filter((i) => i.id !== id));
    setBusy(null);
  }

  if (items.length === 0) {
    return (
      <div className="panel p-4 text-sm text-muted">
        Aucune action en attente. Quand JARVIS voudra envoyer un e-mail, dépenser ou modifier un réglage sensible, la demande apparaîtra ici.
      </div>
    );
  }

  return (
    <ul className="space-y-2">
      {items.map((i) => (
        <li key={i.id} className="panel flex flex-col gap-3 p-4 md:flex-row md:items-center">
          <div className="flex-1">
            <div className="text-text">{i.summary}</div>
            <div className="mt-1 text-xs text-dim">
              {i.kind} · demandé par {i.requested_by} ·{" "}
              {new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" }).format(new Date(i.created_at))}
            </div>
          </div>
          <div className="flex gap-2">
            <button className="btn btn-danger" disabled={busy === i.id} onClick={() => decide(i.id, false)}>Refuser</button>
            <button className="btn btn-primary" disabled={busy === i.id} onClick={() => decide(i.id, true)}>Approuver</button>
          </div>
        </li>
      ))}
    </ul>
  );
}
