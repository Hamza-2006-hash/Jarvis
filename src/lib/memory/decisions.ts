import "server-only";
import { sql } from "@/lib/db/client";
import { logAction, type Actor } from "@/lib/audit/log";

export interface Decision {
  id: string;
  title: string;
  description: string;
  rationale: string | null;
  project: string | null;
  participants: string[];
  decided_on: string;
  status: "active" | "revised" | "cancelled";
  source: string;
  created_at: Date;
}

const COLUMNS = () =>
  sql()`id, title, description, rationale, project, participants, to_char(decided_on, 'YYYY-MM-DD') as decided_on, status, source, created_at`;

export interface NewDecision {
  title: string;
  description: string;
  rationale?: string | null;
  project?: string | null;
  participants?: string[];
  decidedOn?: string | null;
  source: string;
}

export async function recordDecision(input: NewDecision, actor: Actor): Promise<Decision> {
  if (!input.title.trim() || !input.description.trim()) {
    throw new Error("Une décision doit avoir un titre et une description.");
  }
  const [row] = await sql()<Decision[]>`
    insert into decisions (title, description, rationale, project, participants, decided_on, source)
    values (${input.title.trim()}, ${input.description.trim()}, ${input.rationale ?? null},
            ${input.project?.trim().toLowerCase() || null}, ${input.participants ?? []},
            coalesce(${input.decidedOn ?? null}::date, current_date), ${input.source})
    returning ${COLUMNS()}`;
  await logAction({ actor, action: "decision.record", target: row.id, details: { title: row.title } });
  return row;
}

export async function listDecisions(opts: { project?: string; limit?: number } = {}): Promise<Decision[]> {
  const project = opts.project?.trim().toLowerCase() || null;
  return sql()<Decision[]>`
    select ${COLUMNS()} from decisions
    where ${project}::text is null or project = ${project}
    order by decided_on desc, created_at desc
    limit ${Math.min(opts.limit ?? 50, 200)}`;
}

export async function deleteDecision(id: string, actor: Actor): Promise<boolean> {
  const rows = await sql()`delete from decisions where id = ${id} returning id`;
  await logAction({ actor, action: "decision.delete", target: id, outcome: rows.length ? "success" : "failure" });
  return rows.length > 0;
}
