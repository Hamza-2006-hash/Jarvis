import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { createFact, searchFacts } from "@/lib/memory/repo";
import { FACT_CATEGORIES } from "@/lib/memory/types";
import { createTask, listTasks, setTaskStatus } from "@/lib/tasks/repo";

/**
 * Les outils que JARVIS peut utiliser pendant une conversation dans l'application.
 * Lecture et écriture de la mémoire et des tâches uniquement : rien qui envoie un message,
 * dépense de l'argent ou touche un service extérieur.
 */
export const TOOLS: Anthropic.Tool[] = [
  {
    name: "search_memory",
    description:
      "Cherche dans la mémoire de JARVIS (faits sur Hamza, CÉLYNE, ses projets, ses préférences). À utiliser avant de répondre à une question sur un fait que tu ne connais pas déjà.",
    input_schema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Mots à chercher, en français. Vide pour les faits récents." },
        project: { type: "string", description: "Filtre facultatif par projet, par exemple celyne." },
      },
      additionalProperties: false,
    },
  },
  {
    name: "remember",
    description:
      "Retient un nouveau fait durable que Hamza vient de dire (une phrase claire et autonome). Ne retiens pas les banalités ni ce qui est déjà en mémoire.",
    input_schema: {
      type: "object",
      properties: {
        content: { type: "string", description: "Le fait, en une phrase complète." },
        category: { type: "string", enum: [...FACT_CATEGORIES] },
        status: {
          type: "string",
          enum: ["confirmed", "hypothesis"],
          description: "confirmed si Hamza l'a dit clairement, hypothesis si c'est une déduction.",
        },
        project: { type: "string", description: "Projet concerné, facultatif (ex. celyne)." },
      },
      required: ["content", "category", "status"],
      additionalProperties: false,
    },
  },
  {
    name: "list_tasks",
    description: "Liste les tâches ouvertes de Hamza, avec leur identifiant, priorité et échéance.",
    input_schema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "add_task",
    description: "Ajoute une tâche à la liste de Hamza quand il le demande.",
    input_schema: {
      type: "object",
      properties: {
        title: { type: "string" },
        priority: { type: "integer", enum: [1, 2, 3, 4], description: "1 critique, 2 haute, 3 normale, 4 basse." },
        due_date: { type: "string", description: "Échéance au format AAAA-MM-JJ, facultative." },
        project: { type: "string" },
      },
      required: ["title"],
      additionalProperties: false,
    },
  },
  {
    name: "set_task_status",
    description: "Change le statut d'une tâche (par exemple la marquer terminée). Utilise list_tasks pour trouver son identifiant.",
    input_schema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Identifiant de la tâche." },
        status: { type: "string", enum: ["todo", "in_progress", "done", "cancelled"] },
      },
      required: ["id", "status"],
      additionalProperties: false,
    },
  },
];

const SearchInput = z.object({ query: z.string().max(300).optional(), project: z.string().max(60).optional() });
const RememberInput = z.object({
  content: z.string().trim().min(1).max(1000),
  category: z.enum(FACT_CATEGORIES),
  status: z.enum(["confirmed", "hypothesis"]),
  project: z.string().max(60).optional(),
});
const AddTaskInput = z.object({
  title: z.string().trim().min(1).max(500),
  priority: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).optional(),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  project: z.string().max(60).optional(),
});
const StatusInput = z.object({
  id: z.string().uuid(),
  status: z.enum(["todo", "in_progress", "done", "cancelled"]),
});

/** Exécute un outil demandé par le modèle. Renvoie toujours un texte (ou lève une erreur lisible). */
export async function runTool(name: string, input: unknown): Promise<string> {
  switch (name) {
    case "search_memory": {
      const i = SearchInput.parse(input);
      const facts = await searchFacts({ query: i.query, project: i.project, limit: 15 });
      if (facts.length === 0) return "Aucun fait trouvé.";
      return facts
        .map((f) => `- ${f.content} (${f.status === "confirmed" ? "confirmé" : "hypothèse"}${f.project ? `, ${f.project}` : ""})`)
        .join("\n");
    }
    case "remember": {
      const i = RememberInput.parse(input);
      await createFact(
        {
          content: i.content,
          category: i.category,
          status: i.status,
          project: i.project,
          source: "Conversation avec Hamza dans l'application",
          sourceType: "jarvis",
        },
        "jarvis",
      );
      return "Fait enregistré.";
    }
    case "list_tasks": {
      const tasks = await listTasks({ limit: 40 });
      if (tasks.length === 0) return "Aucune tâche ouverte.";
      return tasks
        .map((t) => `- [${t.id}] ${t.title} (priorité ${t.priority}${t.due_date ? `, échéance ${t.due_date}` : ""}${t.status === "in_progress" ? ", en cours" : ""})`)
        .join("\n");
    }
    case "add_task": {
      const i = AddTaskInput.parse(input);
      const task = await createTask(
        { title: i.title, priority: i.priority, dueDate: i.due_date, project: i.project },
        "jarvis",
      );
      return `Tâche ajoutée (id ${task.id}).`;
    }
    case "set_task_status": {
      const i = StatusInput.parse(input);
      const task = await setTaskStatus(i.id, i.status, "jarvis");
      return task ? `Statut mis à jour : ${task.title} → ${i.status}.` : "Tâche introuvable.";
    }
    default:
      throw new Error(`Outil inconnu : ${name}`);
  }
}
