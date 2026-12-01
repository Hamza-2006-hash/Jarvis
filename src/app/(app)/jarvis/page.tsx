import { Page, PageHeader } from "@/components/PageHeader";
import { RichText } from "@/components/RichText";
import { listBriefings, BRIEFING_KIND_LABELS } from "@/lib/briefings/repo";
import { recentActions } from "@/lib/audit/log";
import { chatUrl, ownerTimeZone } from "@/lib/config";

const fmt = (d: Date) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: ownerTimeZone(), dateStyle: "long", timeStyle: "short" }).format(d);

export default async function JarvisPage() {
  const [briefings, actions] = await Promise.all([listBriefings(30), recentActions(100)]);
  const byJarvis = actions.filter((a) => a.actor === "jarvis" || a.actor.startsWith("agent:")).slice(0, 15);

  return (
    <Page wide>
      <PageHeader eyebrow="Jarvis" title="JARVIS" />

      <section className="panel panel-glow mb-8 p-5">
        <h2 className="font-display text-lg text-text">Parler à JARVIS</h2>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Le cerveau de JARVIS, c&apos;est Claude, compris dans votre forfait : aucun coût en plus. Vous lui parlez dans le projet
          JARVIS sur Claude (ordinateur ou application mobile, à l&apos;écrit ou à la voix). Il lit et met à jour la mémoire, les
          tâches et les décisions que vous voyez ici, et il y dépose ses rapports.
        </p>
        <a href={chatUrl()} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-4 inline-flex">
          Ouvrir JARVIS dans Claude
        </a>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <section>
          <h2 className="label mb-3">Rapports</h2>
          {briefings.length === 0 ? (
            <div className="panel p-4 text-sm text-muted">Aucun rapport pour l&apos;instant.</div>
          ) : (
            <div className="space-y-3">
              {briefings.map((b) => (
                <article key={b.id} className="panel p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="label">{BRIEFING_KIND_LABELS[b.kind]}</span>
                    <span className="text-xs text-dim">{fmt(b.created_at)}</span>
                  </div>
                  <h3 className="mt-1 font-display text-base text-text">{b.title}</h3>
                  <div className="mt-3 text-sm text-text/90">
                    <RichText text={b.body} />
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="label mb-3">Dernières actions de JARVIS</h2>
          {byJarvis.length === 0 ? (
            <div className="panel p-4 text-sm text-muted">Aucune action pour l&apos;instant.</div>
          ) : (
            <ul className="panel divide-y divide-line text-sm">
              {byJarvis.map((a) => (
                <li key={a.id} className="px-4 py-2">
                  <div className="text-text">{a.action}</div>
                  <div className="text-xs text-dim">{fmt(a.at)}</div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Page>
  );
}
