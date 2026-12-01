import "server-only";
import { taskStats, listTasks, type Task } from "@/lib/tasks/repo";
import { memoryStats } from "@/lib/memory/repo";
import { countPending } from "@/lib/actions/pending";
import { listConnectorViews } from "@/lib/connectors/status";
import { budgetStatus } from "@/lib/usage/budget";
import { ownerTimeZone } from "@/lib/config";

export interface HomeSummary {
  generatedAt: string;
  tasks: { open: number; overdue: number; dueToday: number; doneToday: number; top: Task[] };
  memory: { total: number; confirmed: number; hypothesis: number };
  pendingApprovals: number;
  connectors: { connected: number; total: number };
  ai: { spentUsd: number; budgetUsd: number };
  apiKeyConfigured: boolean;
}

/** Les indicateurs de l'écran d'accueil. Toutes les valeurs viennent de la base, rien n'est estimé. */
export async function homeSummary(): Promise<HomeSummary> {
  const tz = ownerTimeZone();
  const [stats, top, memory, pending, connectors, budget] = await Promise.all([
    taskStats(tz),
    listTasks({ limit: 5 }),
    memoryStats(),
    countPending(),
    listConnectorViews(),
    budgetStatus(tz),
  ]);
  return {
    generatedAt: new Date().toISOString(),
    tasks: { ...stats, top },
    memory: { total: memory.total, confirmed: memory.confirmed, hypothesis: memory.hypothesis },
    pendingApprovals: pending,
    connectors: { connected: connectors.filter((c) => c.status === "connected").length, total: connectors.length },
    ai: { spentUsd: budget.spentUsd, budgetUsd: budget.budgetUsd },
    apiKeyConfigured: Boolean(process.env.ANTHROPIC_API_KEY),
  };
}
