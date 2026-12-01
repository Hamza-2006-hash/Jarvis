import Link from "next/link";
import { Page, PageHeader } from "./PageHeader";
import { listConnectorViews, STATUS_LABELS } from "@/lib/connectors/status";

/**
 * Page d'un module pas encore livré. Elle dit honnêtement ce qui arrive,
 * quand, et de quels services le module dépendra. Aucune donnée fictive.
 */
export async function ModulePlanned({
  eyebrow,
  title,
  phase,
  intro,
  features,
  connectorIds,
}: {
  eyebrow: string;
  title: string;
  phase: string;
  intro: string;
  features: string[];
  connectorIds: string[];
}) {
  const views = (await listConnectorViews()).filter((v) => connectorIds.includes(v.definition.id));
  return (
    <Page>
      <PageHeader eyebrow={eyebrow} title={title}>
        <span className="chip border-cyan/40 text-cyan">{phase}</span>
      </PageHeader>
      <div className="panel p-5">
        <p className="text-text/90">{intro}</p>
        <div className="label mb-2 mt-5">Ce que ce module affichera</div>
        <ul className="grid grid-cols-1 gap-1.5 text-sm text-muted md:grid-cols-2">
          {features.map((f) => (
            <li key={f} className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-cyan" />
              {f}
            </li>
          ))}
        </ul>
      </div>
      {views.length > 0 && (
        <div className="mt-4">
          <div className="label mb-2">Services nécessaires</div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {views.map((v) => (
              <Link key={v.definition.id} href={`/settings#${v.definition.id}`} className="panel flex items-center justify-between p-3 hover:border-line-strong">
                <span className="text-sm">{v.definition.name}</span>
                <span className="chip">{STATUS_LABELS[v.status]}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
      <p className="mt-6 text-sm text-dim">
        En attendant, vous pouvez déjà donner ces informations à JARVIS dans la conversation : il les garde en mémoire.
      </p>
    </Page>
  );
}
