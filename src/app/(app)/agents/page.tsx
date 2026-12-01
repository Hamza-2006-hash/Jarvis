import { Page, PageHeader } from "@/components/PageHeader";
import { AGENTS } from "@/lib/agents/roster";
import { CONNECTORS } from "@/lib/connectors/registry";

export default function AgentsPage() {
  const connectorName = (id: string) => CONNECTORS.find((c) => c.id === id)?.name ?? id;
  return (
    <Page wide>
      <PageHeader eyebrow="Agents" title="L'équipe de JARVIS" />
      <p className="mb-6 max-w-2xl text-muted">
        JARVIS Core est actif. Les neuf départements spécialisés arrivent en phase 2 : leurs fiches de mission sont prêtes,
        et ils travailleront d&apos;abord sur votre mémoire, vos tâches et vos saisies, puis sur vos services dès qu&apos;ils seront connectés.
      </p>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {AGENTS.map((a) => (
          <article key={a.id} className={`panel p-4 ${a.active ? "panel-glow border-line-strong" : ""}`}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base tracking-wide text-text">{a.name}</h2>
              <span className={`chip ${a.active ? "border-good/60 text-good" : ""}`}>
                {a.active ? "Actif" : "Phase 2"}
              </span>
            </div>
            <p className="mt-2 text-sm text-muted">{a.mission}</p>
            <ul className="mt-3 space-y-1 text-sm text-text/85">
              {a.responsibilities.map((r) => (
                <li key={r} className="flex gap-2">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-cyan" />
                  {r}
                </li>
              ))}
            </ul>
            {a.connectors.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {a.connectors.map((c) => (
                  <span key={c} className="chip">{connectorName(c)}</span>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>
    </Page>
  );
}
