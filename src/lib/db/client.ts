import "server-only";
import postgres from "postgres";

/**
 * Connexion unique à la base PostgreSQL (Supabase en production).
 * L'adresse vient de la variable d'environnement DATABASE_URL,
 * jamais écrite dans le code.
 */
declare global {
  var __jarvisSql: postgres.Sql | undefined;
  var __jarvisSqlLastUse: number | undefined;
}

/**
 * Sur Vercel, la fonction est mise en pause entre deux visites. Les connexions ouvertes
 * avant la pause peuvent être coupées en silence par Supabase : les réutiliser fait
 * planter ou bloquer la page. Après ce délai sans requête, on repart d'un client neuf.
 */
const STALE_AFTER_MS = 15_000;

function createClient(): postgres.Sql {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL manquant : ajoutez l'adresse de la base dans .env.local (voir README).",
    );
  }
  checkDatabaseUrl(url);
  return postgres(url, {
    max: 3,
    // Ferme vite les connexions inutilisées, et n'en garde aucune plus de 5 minutes.
    idle_timeout: 5,
    max_lifetime: 5 * 60,
    // Échoue au lieu de rester bloqué si la base ne répond pas.
    connect_timeout: 10,
    // Supabase (mode « transaction pooler ») ne supporte pas les requêtes préparées.
    prepare: false,
    transform: { undefined: null },
  });
}

/**
 * Vérifie que DATABASE_URL ressemble à une adresse PostgreSQL, avec un message clair en français.
 * Ne répète jamais la valeur elle-même : elle contient le mot de passe de la base,
 * et les messages d'erreur finissent dans les journaux de Vercel.
 */
export function checkDatabaseUrl(url: string): void {
  const value = url.trim();
  let parsed: URL | null = null;
  try {
    parsed = new URL(value);
  } catch {
    parsed = null;
  }
  if (!parsed || !/^postgres(ql)?:$/.test(parsed.protocol) || /\s/.test(value)) {
    throw new Error(
      "DATABASE_URL invalide : collez uniquement l'adresse qui commence par postgresql:// (Supabase > Connect > Transaction pooler), sans autre texte.",
    );
  }
  if (/YOUR-PASSWORD/i.test(value) || value.includes("[") || value.includes("]")) {
    throw new Error(
      "DATABASE_URL incomplet : remplacez [YOUR-PASSWORD] par le mot de passe de la base, sans les crochets.",
    );
  }
}

/** Retourne le client SQL partagé (réutilisé entre les rechargements en dev). */
export function sql(): postgres.Sql {
  const now = Date.now();
  const previous = globalThis.__jarvisSql;
  if (previous && now - (globalThis.__jarvisSqlLastUse ?? now) > STALE_AFTER_MS) {
    // On laisse aux requêtes éventuellement en cours le temps de finir, puis on ferme.
    previous.end({ timeout: 30 }).catch(() => {});
    globalThis.__jarvisSql = undefined;
  }
  if (!globalThis.__jarvisSql) {
    globalThis.__jarvisSql = createClient();
  }
  globalThis.__jarvisSqlLastUse = now;
  return globalThis.__jarvisSql;
}
