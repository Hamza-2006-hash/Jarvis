import "server-only";
import postgres from "postgres";

/**
 * Connexion unique à la base PostgreSQL (Supabase en production).
 * L'adresse vient de la variable d'environnement DATABASE_URL,
 * jamais écrite dans le code.
 */
declare global {
  var __jarvisSql: postgres.Sql | undefined;
}

function createClient(): postgres.Sql {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL manquant : ajoutez l'adresse de la base dans .env.local (voir README).",
    );
  }
  return postgres(url, {
    max: 5,
    idle_timeout: 20,
    // Supabase (mode « transaction pooler ») ne supporte pas les requêtes préparées.
    prepare: false,
    transform: { undefined: null },
  });
}

/** Retourne le client SQL partagé (réutilisé entre les rechargements en dev). */
export function sql(): postgres.Sql {
  if (!globalThis.__jarvisSql) {
    globalThis.__jarvisSql = createClient();
  }
  return globalThis.__jarvisSql;
}
