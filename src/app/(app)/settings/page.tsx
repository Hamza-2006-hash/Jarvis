import { Page, PageHeader } from "@/components/PageHeader";
import { listConnectorViews, STATUS_LABELS, type ConnectorStatus } from "@/lib/connectors/status";
import { CATEGORY_LABELS } from "@/lib/connectors/registry";
import { listPending } from "@/lib/actions/pending";
import { recentActions } from "@/lib/audit/log";
import { budgetStatus } from "@/lib/usage/budget";
import { MODELS } from "@/lib/ai/models";
import { ownerTimeZone } from "@/lib/config";
import { ApprovalList } from "@/components/settings/ApprovalList";

const TONE: Record<ConnectorStatus, string> = {
  not_configured: "border-line text-muted",
  ready: "border-cyan/50 text-cyan",
  connected: "border-good/60 text-good",
  expired: "border-warn/60 text-warn",
  error: "border-bad/60 text-bad",
};

const fmt = (d: Date) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: ownerTimeZone(), dateStyle: "short", timeStyle: "short" }).format(d);

export default async function SettingsPage() {
  const tz = ownerTimeZone();
  const [connectors, pending, actions, budget] = await Promise.all([
    listConnectorViews(),
    listPending(),
    recentActions(40),
    budgetStatus(tz),
  ]);
  const apiKey = Boolean(process.env.ANTHROPIC_API_KEY);

  return (
    <Page wide>
      <PageHeader eyebrow="Settings" title="Paramètres" />

      {/* SYSTÈME */}
      <section className="mb-10">
        <h2 className="label mb-3">Système</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="panel p-4">
            <div className="label">Intelligence (API Claude)</div>
            <div className={`mt-2 text-lg ${apiKey ? "text-good" : "text-warn"}`}>{apiKey ? "Clé configurée" : "Clé manquante"}</div>
            <div className="mt-1 text-xs text-muted">
              Core : {MODELS.core} · Agents : {MODELS.agent} · Tâches simples : {MODELS.simple}
            </div>
          </div>
          <div className="panel p-4">
            <div className="label">Budget IA du mois</div>
            <div className={`num mt-2 text-lg ${budget.ratio >= 0.8 ? "text-warn" : "text-text"}`}>
              {budget.spentUsd.toFixed(2)} $ / {budget.budgetUsd} $
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/5">
              <div className="h-full bg-cyan" style={{ width: `${Math.min(100, budget.ratio * 100)}%` }} />
            </div>
            <div className="mt-1 text-xs text-muted">JARVIS s&apos;arrête de lui-même si le plafond est atteint.</div>
          </div>
          <div className="panel p-4">
            <div className="label">Fuseau horaire</div>
            <div className="mt-2 text-lg text-text">{tz}</div>
            <div className="mt-1 text-xs text-muted">Modifiable avec la variable JARVIS_TIMEZONE.</div>
          </div>
        </div>
      </section>

      {/* À VALIDER */}
      <section id="validation" className="mb-10 scroll-mt-6">
        <h2 className="label mb-3">À valider</h2>
        <ApprovalList
          initial={pending.map((p) => ({ id: p.id, kind: p.kind, summary: p.summary, requested_by: p.requested_by, created_at: p.created_at.toISOString() }))}
        />
      </section>

      {/* CONNEXIONS */}
      <section className="mb-10">
        <h2 className="label mb-1">Connexions</h2>
        <p className="mb-4 max-w-3xl text-sm text-muted">
          Chaque service est un module indépendant. Un service non connecté ne bloque jamais le reste de JARVIS, et JARVIS ne prétend
          jamais avoir des données d&apos;un service qui n&apos;est pas connecté. Le code de connexion de chaque service arrive en phase 6 ;
          vous pourrez alors le brancher ici, sans rien reconstruire.
        </p>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {connectors.map((c) => (
            <article key={c.definition.id} id={c.definition.id} className="panel scroll-mt-6 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-dim">{CATEGORY_LABELS[c.definition.category]}</div>
                  <h3 className="font-medium text-text">{c.definition.name}</h3>
                </div>
                <span className={`chip ${TONE[c.status]}`}>{STATUS_LABELS[c.status]}</span>
              </div>
              <p className="mt-2 text-sm text-muted">{c.definition.description}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {c.definition.permissions.map((p) => (
                  <span key={p} className="chip">{p}</span>
                ))}
              </div>
              {c.lastSyncAt && <div className="mt-2 text-xs text-muted">Dernière synchronisation : {fmt(c.lastSyncAt)}</div>}
              {c.lastError && <div className="mt-2 text-xs text-bad">Dernière erreur : {c.lastError}</div>}
              <details className="mt-3 text-sm">
                <summary className="cursor-pointer text-cyan/80 hover:text-cyan">Comment le connecter</summary>
                <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted">
                  {c.definition.setupSteps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
                {c.definition.caveat && <p className="mt-2 text-xs text-warn/90">{c.definition.caveat}</p>}
                <p className="mt-2 text-xs text-dim">Module de connexion livré en phase {c.definition.integrationPhase}.</p>
              </details>
            </article>
          ))}
        </div>
      </section>

      {/* JOURNAL */}
      <section>
        <h2 className="label mb-3">Journal des actions</h2>
        {actions.length === 0 ? (
          <div className="panel p-4 text-sm text-muted">Aucune action enregistrée.</div>
        ) : (
          <div className="panel overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-dim">
                <tr>
                  <th className="px-4 py-2 font-normal">Date</th>
                  <th className="px-4 py-2 font-normal">Auteur</th>
                  <th className="px-4 py-2 font-normal">Action</th>
                  <th className="px-4 py-2 font-normal">Résultat</th>
                </tr>
              </thead>
              <tbody>
                {actions.map((a) => (
                  <tr key={a.id} className="border-t border-line">
                    <td className="num whitespace-nowrap px-4 py-2 text-muted">{fmt(a.at)}</td>
                    <td className="px-4 py-2">{a.actor}</td>
                    <td className="px-4 py-2 text-muted">{a.action}</td>
                    <td className={`px-4 py-2 ${a.outcome === "success" ? "text-good" : "text-bad"}`}>
                      {a.outcome === "success" ? "OK" : a.outcome === "blocked" ? "Bloquée" : "Échec"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </Page>
  );
}
