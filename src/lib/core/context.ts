import "server-only";
import { coreFacts, searchFacts, type MemoryFact } from "@/lib/memory/repo";
import { listTasks } from "@/lib/tasks/repo";
import { listConnectorViews, STATUS_LABELS } from "@/lib/connectors/status";
import { nowInWords } from "@/lib/config";

/**
 * Construit le contexte variable envoyé à JARVIS à chaque message :
 * la date, les faits essentiels, les souvenirs liés à la question,
 * les tâches ouvertes et l'état des connexions.
 * Seuls les éléments utiles sont envoyés, pour garder les coûts bas.
 */
export async function buildContext(userText: string): Promise<string> {
  const [core, related, tasks, connectors] = await Promise.all([
    coreFacts(40),
    searchFacts({ query: userText.slice(0, 300), limit: 12 }).catch(() => [] as MemoryFact[]),
    listTasks({ limit: 15 }),
    listConnectorViews(),
  ]);

  const seen = new Set(core.map((f) => f.id));
  const extra = related.filter((f) => !seen.has(f.id));

  const fmt = (f: MemoryFact) =>
    `- [${f.id}] (${f.category}${f.project ? `, ${f.project}` : ""}, ${f.status}) ${f.content}`;

  const connected = connectors.filter((c) => c.status === "connected");
  const lines = [
    `# Contexte actuel`,
    `Date et heure pour Hamza : ${nowInWords()}.`,
    ``,
    `## Faits essentiels (mémoire)`,
    core.length ? core.map(fmt).join("\n") : "- Aucun fait essentiel enregistré pour l'instant.",
    ``,
    `## Souvenirs liés au message`,
    extra.length ? extra.map(fmt).join("\n") : "- Aucun autre souvenir lié trouvé.",
    ``,
    `## Tâches ouvertes`,
    tasks.length
      ? tasks
          .map((t) => `- [${t.id}] P${t.priority} ${t.title}${t.due_date ? ` (échéance ${t.due_date})` : ""}${t.project ? ` [${t.project}]` : ""}`)
          .join("\n")
      : "- Aucune tâche ouverte.",
    ``,
    `## Services externes`,
    connected.length
      ? connectors.map((c) => `- ${c.definition.name} : ${STATUS_LABELS[c.status]}`).join("\n")
      : "- Aucun service externe n'est connecté. Tu n'as donc aucune donnée Shopify, Meta, Gmail, Calendar, Analytics, Klaviyo ni bancaire.",
  ];
  return lines.join("\n");
}
