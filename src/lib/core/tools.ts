import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import {
  createFact,
  searchFacts,
  updateFact,
  FACT_CATEGORIES,
  FACT_STATUSES,
} from "@/lib/memory/repo";
import { recordDecision, listDecisions } from "@/lib/memory/decisions";
import { createTask, listTasks, setTaskStatus } from "@/lib/tasks/repo";
import { listConnectorViews, STATUS_LABELS } from "@/lib/connectors/status";
import { nowInWords } from "@/lib/config";

/**
 * Les outils de JARVIS Core en phase 1.
 * Aucun de ces outils ne peut envoyer, payer ou supprimer quoi que ce soit :
 * ils lisent et organisent. Les actions sensibles passeront par la file
 * « À valider » (src/lib/actions/pending.ts).
 */

type Tool = Anthropic.Beta.BetaTool;

const factCategory = z.enum(FACT_CATEGORIES);
const factStatus = z.enum(FACT_STATUSES);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const schemas = {
  search_memory: z.object({
    query: z.string().max(300).optional(),
    category: factCategory.optional(),
    project: z.string().max(60).optional(),
    include_obsolete: z.boolean().optional(),
  }),
  remember: z.object({
    content: z.string().min(1).max(2000),
    category: factCategory,
    project: z.string().max(60).optional(),
    status: z.enum(["confirmed", "hypothesis"]),
    source: z.string().min(1).max(300),
  }),
  update_memory: z.object({
    id: z.string().uuid(),
    content: z.string().min(1).max(2000).optional(),
    status: factStatus.optional(),
    reason: z.string().min(1).max(300),
  }),
  record_decision: z.object({
    title: z.string().min(1).max(200),
    description: z.string().min(1).max(2000),
    rationale: z.string().max(2000).optional(),
    project: z.string().max(60).optional(),
    participants: z.array(z.string().max(80)).max(10).optional(),
    decided_on: isoDate.optional(),
  }),
  list_decisions: z.object({ project: z.string().max(60).optional() }),
  list_tasks: z.object({ include_done: z.boolean().optional() }),
  create_task: z.object({
    title: z.string().min(1).max(500),
    notes: z.string().max(2000).optional(),
    priority: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).optional(),
    due_date: isoDate.optional(),
    project: z.string().max(60).optional(),
  }),
  update_task_status: z.object({
    id: z.string().uuid(),
    status: z.enum(["todo", "in_progress", "done", "cancelled"]),
  }),
  connector_status: z.object({}),
};

export type ToolName = keyof typeof schemas;

const categoryList = FACT_CATEGORIES.join(", ");

export const CORE_TOOLS: Tool[] = [
  {
    name: "search_memory",
    description:
      "Cherche dans la mémoire permanente de JARVIS (faits sur Hamza, ses projets, CÉLYNE, ses finances, ses préférences). " +
      "À utiliser avant de répondre qu'une information est inconnue. Sans query, renvoie les faits les plus récents du filtre.",
    input_schema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Mots-clés en français." },
        category: { type: "string", enum: [...FACT_CATEGORIES], description: `Une de : ${categoryList}` },
        project: { type: "string", description: "Projet, ex : celyne, llc, perso." },
        include_obsolete: { type: "boolean", description: "Inclure les informations obsolètes (historique)." },
      },
    },
  },
  {
    name: "remember",
    description:
      "Enregistre un fait durable dans la mémoire permanente. Statut 'confirmed' uniquement si Hamza l'a affirmé explicitement, sinon 'hypothesis'. " +
      "Vérifie d'abord avec search_memory qu'il n'existe pas déjà (sinon utilise update_memory).",
    input_schema: {
      type: "object",
      properties: {
        content: { type: "string", description: "Le fait, en une phrase autonome et précise (avec unités et dates)." },
        category: { type: "string", enum: [...FACT_CATEGORIES] },
        project: { type: "string", description: "Projet concerné (celyne, llc...), si applicable." },
        status: { type: "string", enum: ["confirmed", "hypothesis"] },
        source: { type: "string", description: "Origine, ex : « Dit par Hamza en conversation »." },
      },
      required: ["content", "category", "status", "source"],
    },
  },
  {
    name: "update_memory",
    description:
      "Corrige un fait existant (son identifiant vient de search_memory) ou change son statut, par exemple en 'obsolete' quand il est remplacé. L'ancienne version reste dans l'historique.",
    input_schema: {
      type: "object",
      properties: {
        id: { type: "string" },
        content: { type: "string" },
        status: { type: "string", enum: [...FACT_STATUSES] },
        reason: { type: "string", description: "Pourquoi la modification." },
      },
      required: ["id", "reason"],
    },
  },
  {
    name: "record_decision",
    description: "Inscrit une décision importante dans l'historique des décisions (qui, quoi, quand, pourquoi).",
    input_schema: {
      type: "object",
      properties: {
        title: { type: "string" },
        description: { type: "string" },
        rationale: { type: "string" },
        project: { type: "string" },
        participants: { type: "array", items: { type: "string" }, description: "Ex : [\"Hamza\", \"Ismaïl\"]" },
        decided_on: { type: "string", description: "AAAA-MM-JJ, par défaut aujourd'hui." },
      },
      required: ["title", "description"],
    },
  },
  {
    name: "list_decisions",
    description: "Liste les décisions enregistrées, éventuellement pour un projet.",
    input_schema: { type: "object", properties: { project: { type: "string" } } },
  },
  {
    name: "list_tasks",
    description: "Liste les tâches de Hamza, triées par priorité puis échéance.",
    input_schema: { type: "object", properties: { include_done: { type: "boolean" } } },
  },
  {
    name: "create_task",
    description: "Crée une tâche. Priorité : 1 critique, 2 haute, 3 normale, 4 basse.",
    input_schema: {
      type: "object",
      properties: {
        title: { type: "string" },
        notes: { type: "string" },
        priority: { type: "integer", enum: [1, 2, 3, 4] },
        due_date: { type: "string", description: "AAAA-MM-JJ" },
        project: { type: "string" },
      },
      required: ["title"],
    },
  },
  {
    name: "update_task_status",
    description: "Change le statut d'une tâche (todo, in_progress, done, cancelled).",
    input_schema: {
      type: "object",
      properties: {
        id: { type: "string" },
        status: { type: "string", enum: ["todo", "in_progress", "done", "cancelled"] },
      },
      required: ["id", "status"],
    },
  },
  {
    name: "connector_status",
    description:
      "Indique quels services externes (Shopify, Meta Ads, Gmail, Calendar, banque...) sont réellement connectés. À vérifier avant toute affirmation sur ces services.",
    input_schema: { type: "object", properties: {} },
  },
];

const conversationSource = () => `Conversation avec Hamza, ${nowInWords()}`;

/** Exécute un outil après avoir vérifié ses paramètres. Renvoie du texte (JSON) pour le modèle. */
export async function executeTool(name: string, rawInput: unknown): Promise<{ content: string; isError: boolean }> {
  if (!(name in schemas)) {
    return { content: `Outil inconnu : ${name}`, isError: true };
  }
  const parsed = schemas[name as ToolName].safeParse(rawInput ?? {});
  if (!parsed.success) {
    return { content: `Paramètres invalides : ${parsed.error.message}`, isError: true };
  }
  const input = parsed.data as Record<string, unknown>;
  try {
    const result = await run(name as ToolName, input);
    return { content: JSON.stringify(result), isError: false };
  } catch (err) {
    return { content: `Échec de l'outil ${name} : ${(err as Error).message}`, isError: true };
  }
}

async function run(name: ToolName, input: Record<string, unknown>): Promise<unknown> {
  switch (name) {
    case "search_memory": {
      const i = input as z.infer<typeof schemas.search_memory>;
      const facts = await searchFacts({
        query: i.query,
        category: i.category,
        project: i.project,
        includeObsolete: i.include_obsolete,
        limit: 15,
      });
      return facts.map((f) => ({
        id: f.id,
        fait: f.content,
        categorie: f.category,
        projet: f.project,
        fiabilite: f.status,
        source: f.source,
        mis_a_jour: f.updated_at,
      }));
    }
    case "remember": {
      const i = input as z.infer<typeof schemas.remember>;
      const fact = await createFact(
        { content: i.content, category: i.category, project: i.project, status: i.status, source: i.source || conversationSource(), sourceType: "jarvis" },
        "jarvis",
      );
      return { enregistre: true, id: fact.id };
    }
    case "update_memory": {
      const i = input as z.infer<typeof schemas.update_memory>;
      if (!i.content && !i.status) throw new Error("Rien à modifier.");
      const fact = await updateFact(i.id, { content: i.content, status: i.status }, "jarvis", i.reason);
      if (!fact) throw new Error("Fait introuvable.");
      return { modifie: true, id: fact.id, version: fact.version };
    }
    case "record_decision": {
      const i = input as z.infer<typeof schemas.record_decision>;
      const d = await recordDecision(
        {
          title: i.title,
          description: i.description,
          rationale: i.rationale,
          project: i.project,
          participants: i.participants,
          decidedOn: i.decided_on,
          source: conversationSource(),
        },
        "jarvis",
      );
      return { enregistre: true, id: d.id };
    }
    case "list_decisions": {
      const i = input as z.infer<typeof schemas.list_decisions>;
      return (await listDecisions({ project: i.project, limit: 30 })).map((d) => ({
        id: d.id, titre: d.title, description: d.description, raison: d.rationale,
        projet: d.project, participants: d.participants, date: d.decided_on, statut: d.status,
      }));
    }
    case "list_tasks": {
      const i = input as z.infer<typeof schemas.list_tasks>;
      return (await listTasks({ includeDone: i.include_done, limit: 50 })).map((t) => ({
        id: t.id, titre: t.title, statut: t.status, priorite: t.priority,
        echeance: t.due_date, projet: t.project, responsable: t.assignee,
      }));
    }
    case "create_task": {
      const i = input as z.infer<typeof schemas.create_task>;
      const t = await createTask(
        { title: i.title, notes: i.notes, priority: i.priority, dueDate: i.due_date, project: i.project },
        "jarvis",
      );
      return { cree: true, id: t.id };
    }
    case "update_task_status": {
      const i = input as z.infer<typeof schemas.update_task_status>;
      const t = await setTaskStatus(i.id, i.status, "jarvis");
      if (!t) throw new Error("Tâche introuvable.");
      return { modifie: true, id: t.id, statut: t.status };
    }
    case "connector_status": {
      const views = await listConnectorViews();
      return views.map((v) => ({
        service: v.definition.name,
        etat: STATUS_LABELS[v.status],
        derniere_synchronisation: v.lastSyncAt,
      }));
    }
  }
}

/** Libellés lisibles des outils, affichés pendant que JARVIS travaille. */
export const TOOL_LABELS: Record<string, string> = {
  search_memory: "Consultation de la mémoire",
  remember: "Mémorisation",
  update_memory: "Mise à jour de la mémoire",
  record_decision: "Enregistrement d'une décision",
  list_decisions: "Lecture des décisions",
  list_tasks: "Lecture des tâches",
  create_task: "Création d'une tâche",
  update_task_status: "Mise à jour d'une tâche",
  connector_status: "Vérification des connexions",
};
