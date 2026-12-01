import "server-only";
import { sql } from "@/lib/db/client";
import { logAction, type Actor } from "@/lib/audit/log";
import type { Task, TaskStatus } from "./types";

export * from "./types";

const COLUMNS = () =>
  sql()`id, title, notes, status, priority, to_char(due_date, 'YYYY-MM-DD') as due_date, project, assignee, created_by, created_at, completed_at`;

export interface NewTask {
  title: string;
  notes?: string | null;
  priority?: 1 | 2 | 3 | 4;
  dueDate?: string | null; // AAAA-MM-JJ
  project?: string | null;
  assignee?: string;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function createTask(input: NewTask, actor: Actor): Promise<Task> {
  const title = input.title.trim();
  if (!title) throw new Error("Une tâche doit avoir un titre.");
  if (input.dueDate && !DATE_RE.test(input.dueDate)) throw new Error("Date d'échéance invalide (format AAAA-MM-JJ).");
  const [task] = await sql()<Task[]>`
    insert into tasks (title, notes, priority, due_date, project, assignee, created_by)
    values (${title}, ${input.notes ?? null}, ${input.priority ?? 3}, ${input.dueDate ?? null},
            ${input.project?.trim().toLowerCase() || null}, ${input.assignee ?? "hamza"}, ${actor})
    returning ${COLUMNS()}`;
  await logAction({ actor, action: "task.create", target: task.id, details: { title } });
  return task;
}

export async function setTaskStatus(id: string, status: TaskStatus, actor: Actor): Promise<Task | null> {
  const [task] = await sql()<Task[]>`
    update tasks set status = ${status},
      completed_at = case when ${status} = 'done' then now() else null end
    where id = ${id}
    returning ${COLUMNS()}`;
  if (task) await logAction({ actor, action: "task.status", target: id, details: { status } });
  return task ?? null;
}

export async function deleteTask(id: string, actor: Actor): Promise<boolean> {
  const rows = await sql()`delete from tasks where id = ${id} returning id`;
  await logAction({ actor, action: "task.delete", target: id, outcome: rows.length ? "success" : "failure" });
  return rows.length > 0;
}

/** Tâches ouvertes, triées par priorité puis par échéance. */
export async function listTasks(opts: { includeDone?: boolean; limit?: number } = {}): Promise<Task[]> {
  const limit = Math.min(opts.limit ?? 100, 500);
  const includeDone = opts.includeDone ?? false;
  return sql()<Task[]>`
    select ${COLUMNS()} from tasks
    where ${includeDone} or status in ('todo', 'in_progress')
    order by (status in ('done', 'cancelled')), priority, due_date nulls last, created_at
    limit ${limit}`;
}

export interface TaskStats {
  open: number;
  overdue: number;
  dueToday: number;
  doneToday: number;
}

/** Compteurs pour l'écran d'accueil. « Aujourd'hui » est calculé dans le fuseau de Hamza. */
export async function taskStats(timeZone: string): Promise<TaskStats> {
  const [row] = await sql()<TaskStats[]>`
    with today as (select (now() at time zone ${timeZone})::date as d)
    select
      count(*) filter (where status in ('todo', 'in_progress'))::int as open,
      count(*) filter (where status in ('todo', 'in_progress') and due_date < (select d from today))::int as overdue,
      count(*) filter (where status in ('todo', 'in_progress') and due_date = (select d from today))::int as "dueToday",
      count(*) filter (where status = 'done' and (completed_at at time zone ${timeZone})::date = (select d from today))::int as "doneToday"
    from tasks`;
  return row;
}
