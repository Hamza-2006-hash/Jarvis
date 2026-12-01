import Link from "next/link";
import { CoreOrb } from "../CoreOrb";
import { RichText } from "../RichText";
import { BRIEFING_KIND_LABELS, type Briefing } from "@/lib/briefings/types";

/**
 * Le centre de l'écran d'accueil : le noyau, le dernier rapport de JARVIS
 * et le bouton pour lui parler (dans Claude, compris dans votre forfait).
 */
export function HomeConsole({
  greeting,
  briefing,
  briefingDate,
  chatUrl,
}: {
  greeting: string;
  briefing: Briefing | null;
  briefingDate: string | null;
  chatUrl: string;
}) {
  return (
    <div className="flex min-h-[60dvh] flex-col items-center">
      <div className={`transition-all duration-500 ${briefing ? "scale-75 md:scale-90" : ""}`}>
        <CoreOrb state="idle" size={240} />
      </div>
      <p className="mt-2 max-w-md text-center text-muted">{greeting}</p>

      <a href={chatUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-5">
        Parler à JARVIS
      </a>

      <div className="mt-8 w-full max-w-2xl">
        {briefing ? (
          <article className="panel p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="label">{BRIEFING_KIND_LABELS[briefing.kind]}</span>
              {briefingDate && <span className="text-xs text-dim">{briefingDate}</span>}
            </div>
            <h2 className="mt-1 font-display text-lg text-text">{briefing.title}</h2>
            <div className="mt-3 text-sm text-text/90">
              <RichText text={briefing.body} />
            </div>
            <Link href="/jarvis" className="mt-3 inline-block text-sm text-cyan/80 hover:text-cyan">
              Tous les rapports →
            </Link>
          </article>
        ) : (
          <p className="panel p-4 text-center text-sm text-muted">
            Aucun rapport pour l&apos;instant. Les rapports de JARVIS apparaîtront ici dès qu&apos;il en aura écrit un.
          </p>
        )}
      </div>
    </div>
  );
}
