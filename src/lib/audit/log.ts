import "server-only";
import { sql } from "@/lib/db/client";

export type Actor = "hamza" | "jarvis" | "system" | `agent:${string}`;

export interface LogEntry {
  actor: Actor;
  action: string;
  target?: string | null;
  details?: Record<string, unknown>;
  outcome?: "success" | "failure" | "blocked";
}

/** Inscrit une action dans le journal. Ne fait jamais échouer l'action elle-même. */
export async function logAction(entry: LogEntry): Promise<void> {
  try {
    await sql()`
      insert into action_log (actor, action, target, details, outcome)
      values (${entry.actor}, ${entry.action}, ${entry.target ?? null},
              ${sql().json((entry.details ?? {}) as never)}, ${entry.outcome ?? "success"})`;
  } catch (err) {
    console.error("[journal] impossible d'enregistrer l'action", entry.action, err);
  }
}

export interface LogRow {
  id: number;
  at: Date;
  actor: string;
  action: string;
  target: string | null;
  details: Record<string, unknown>;
  outcome: string;
}

export async function recentActions(limit = 50): Promise<LogRow[]> {
  return sql()<LogRow[]>`
    select id, at, actor, action, target, details, outcome
    from action_log order by at desc limit ${limit}`;
}
