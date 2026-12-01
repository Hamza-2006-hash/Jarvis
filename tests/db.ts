import { sql } from "@/lib/db/client";

/** Vide toutes les tables entre deux tests. */
export async function resetDb() {
  await sql()`truncate memory_facts, memory_fact_versions, decisions, conversations, messages, tasks,
              action_log, pending_actions, connector_state, ai_usage restart identity cascade`;
}

/** Ferme la connexion à la fin d'un fichier de tests. */
export async function closeDb() {
  await sql().end();
  globalThis.__jarvisSql = undefined;
}
