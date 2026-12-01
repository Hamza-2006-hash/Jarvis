"use client";

import { CoreOrb } from "@/components/CoreOrb";

/**
 * Si une page plante (par exemple la base qui ne répond pas un instant),
 * on l'explique simplement et on propose de réessayer, au lieu d'un écran bloqué.
 */
export default function AppError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center px-4 text-center">
      <CoreOrb state="idle" size={160} />
      <h1 className="mt-4 font-display text-xl text-text">Un instant, chef.</h1>
      <p className="mt-2 max-w-md text-sm text-muted">
        JARVIS n&apos;a pas pu joindre sa base de données. C&apos;est en général passager.
      </p>
      <button type="button" className="btn btn-primary mt-5" onClick={() => retry()}>
        Réessayer
      </button>
    </div>
  );
}
