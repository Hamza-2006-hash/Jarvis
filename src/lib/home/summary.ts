import "server-only";
import { taskStats, listTasks, type Task } from "@/lib/tasks/repo";
import { memoryStats } from "@/lib/memory/repo";
import { countPending } from "@/lib/actions/pending";
import { listConnectorViews } from "@/lib/connectors/status";
import { latestBriefing, type Briefing } from "@/lib/briefings/repo";
import { ownerTimeZone } from "@/lib/config";

export interface HomeSummary {
  generatedAt: string;
  tasks: { open: number; overdue: number; dueToday: number; doneToday: number; top: Task[] };
  memory: { total: number; confirmed: number; hypothesis: number };
  pendingApprovals: number;
  connectors: { connected: number; total: number };
  briefing: Briefing | null;
}

/** Les indicateurs de l'écran d'accueil. Toutes les valeurs viennent de la base, rien n'est estimé. */
export async function homeSummary(): Promise<HomeSummary> {
  const tz = ownerTimeZone();
  const [stats, top, memory, pending, connectors, briefing] = await Promise.all([
    taskStats(tz),
    listTasks({ limit: 5 }),
    memoryStats(),
    countPending(),
    listConnectorViews(),
    latestBriefing(),
  ]);
  return {
    generatedAt: new Date().toISOString(),
    tasks: { ...stats, top },
    memory: { total: memory.total, confirmed: memory.confirmed, hypothesis: memory.hypothesis },
    pendingApprovals: pending,
    connectors: { connected: connectors.filter((c) => c.status === "connected").length, total: connectors.length },
    briefing,
  };
}
