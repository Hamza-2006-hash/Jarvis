import "server-only";
import { sql } from "@/lib/db/client";
import { logAction, type Actor } from "@/lib/audit/log";

/**
 * File « À valider » : toute action sensible (envoyer un e-mail, dépenser,
 * modifier un budget...) est d'abord déposée ici. Elle ne s'exécute qu'après
 * l'approbation explicite de Hamza dans l'interface.
 */
export interface PendingAction {
  id: string;
  kind: string;
  summary: string;
  payload: Record<string, unknown>;
  requested_by: string;
  status: "pending" | "approved" | "rejected" | "executed" | "failed";
  created_at: Date;
  decided_at: Date | null;
}

export async function requestApproval(
  kind: string,
  summary: string,
  payload: Record<string, unknown>,
  requestedBy: Actor,
): Promise<PendingAction> {
  const [row] = await sql()<PendingAction[]>`
    insert into pending_actions (kind, summary, payload, requested_by)
    values (${kind}, ${summary}, ${sql().json(payload as never)}, ${requestedBy})
    returning *`;
  await logAction({ actor: requestedBy, action: "approval.request", target: row.id, details: { kind, summary } });
  return row;
}

export async function listPending(limit = 50): Promise<PendingAction[]> {
  return sql()<PendingAction[]>`
    select * from pending_actions where status = 'pending' order by created_at desc limit ${limit}`;
}

export async function countPending(): Promise<number> {
  const [row] = await sql()<{ n: number }[]>`select count(*)::int as n from pending_actions where status = 'pending'`;
  return row.n;
}

/**
 * Seul Hamza peut décider. En phase 1 aucune action n'a encore d'exécuteur :
 * l'approbation est enregistrée, l'exécution arrivera avec chaque connecteur.
 */
export async function decide(id: string, approve: boolean): Promise<PendingAction | null> {
  const [row] = await sql()<PendingAction[]>`
    update pending_actions
    set status = ${approve ? "approved" : "rejected"}, decided_at = now()
    where id = ${id} and status = 'pending'
    returning *`;
  if (row) {
    await logAction({ actor: "hamza", action: approve ? "approval.approve" : "approval.reject", target: id, details: { kind: row.kind } });
  }
  return row ?? null;
}
