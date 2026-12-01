import { homeSummary } from "@/lib/home/summary";
import { chatUrl, ownerName, ownerTimeZone } from "@/lib/config";
import { HomeConsole } from "@/components/home/HomeConsole";
import { StatCard } from "@/components/StatCard";

function greeting(name: string): string {
  const hour = Number(
    new Intl.DateTimeFormat("fr-FR", { timeZone: ownerTimeZone(), hour: "numeric", hourCycle: "h23" })
      .formatToParts(new Date())
      .find((p) => p.type === "hour")?.value ?? 12,
  );
  const moment = hour < 5 ? "Bonne nuit" : hour < 18 ? "Bonjour" : "Bonsoir";
  return `${moment}, ${name}.`;
}

function time(iso: string) {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: ownerTimeZone(), timeStyle: "short" }).format(new Date(iso));
}

function dateTime(d: Date) {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: ownerTimeZone(), dateStyle: "long", timeStyle: "short" }).format(d);
}

export default async function HomePage() {
  const s = await homeSummary();
  const at = `Données de ${time(s.generatedAt)}`;

  const left = (
    <>
      <StatCard
        label="Tâches ouvertes"
        value={s.tasks.open}
        detail={
          s.tasks.overdue > 0
            ? `${s.tasks.overdue} en retard · ${s.tasks.dueToday} pour aujourd'hui`
            : `${s.tasks.dueToday} pour aujourd'hui · ${s.tasks.doneToday} terminée(s)`
        }
        tone={s.tasks.overdue > 0 ? "warn" : "default"}
        href="/tasks"
      />
      <StatCard
        label="À valider"
        value={s.pendingApprovals}
        detail={s.pendingApprovals ? "Actions en attente de votre accord" : "Aucune action en attente"}
        tone={s.pendingApprovals ? "warn" : "muted"}
        href="/settings#validation"
      />
    </>
  );

  const right = (
    <>
      <StatCard
        label="Mémoire"
        value={s.memory.total}
        detail={`${s.memory.confirmed} confirmés · ${s.memory.hypothesis} hypothèses`}
        href="/memory"
      />
      <StatCard
        label="Connexions"
        value={`${s.connectors.connected}/${s.connectors.total}`}
        detail={s.connectors.connected ? "Services connectés" : "Aucun service connecté pour l'instant"}
        tone={s.connectors.connected ? "good" : "muted"}
        href="/settings"
      />
    </>
  );

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-7xl flex-col px-4 py-6 md:px-8">
      <div className="mb-4 flex items-center justify-between">
        <span className="label">Home</span>
        <span className="label">{at}</span>
      </div>
      <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-[220px_1fr_220px]">
        <div className="order-2 grid grid-cols-2 gap-3 lg:order-1 lg:grid-cols-1 lg:content-start">{left}</div>
        <div className="order-1 lg:order-2">
          <HomeConsole
            greeting={greeting(ownerName())}
            briefing={s.briefing}
            briefingDate={s.briefing ? dateTime(s.briefing.created_at) : null}
            chatUrl={chatUrl()}
          />
        </div>
        <div className="order-3 grid grid-cols-2 gap-3 lg:grid-cols-1 lg:content-start">{right}</div>
      </div>
    </div>
  );
}
