import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { coreFacts } from "@/lib/memory/repo";
import { taskStats } from "@/lib/tasks/repo";
import { nowInWords, ownerName, ownerTimeZone } from "@/lib/config";
import { costUsd } from "./pricing";
import { monthlyBudgetUsd, recordUsage, spentThisMonthUsd } from "./usage";
import { TOOLS, runTool } from "./tools";

/** Modèle utilisé : Haiku 5.5 par défaut (le moins cher). Réglable avec JARVIS_MODEL. */
export function chatModel(): string {
  return process.env.JARVIS_MODEL || "claude-haiku-5-5";
}

export function brainConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export type ChatResult =
  | { ok: true; reply: string; spentUsd: number; budgetUsd: number }
  | { ok: false; reason: "not_configured" | "budget_reached"; message: string; spentUsd?: number; budgetUsd?: number };

/** Nombre maximum d'allers-retours avec les outils pour une seule réponse (garde-fou de coût). */
const MAX_STEPS = 5;

async function systemPrompt(): Promise<string> {
  const name = ownerName();
  const [facts, stats] = await Promise.all([coreFacts(30), taskStats(ownerTimeZone())]);
  const factLines = facts.length ? facts.map((f) => `- ${f.content}`).join("\n") : "- (aucun pour l'instant)";
  return `Tu es JARVIS, l'assistant personnel de ${name}. Tu es calme, précis, loyal, avec une pointe d'humour discret, comme un majordome très compétent.

Tu parles à ${name} À L'ORAL : ta réponse sera lue à voix haute par une voix de synthèse.
- Réponds en français, en phrases courtes et naturelles. Une à trois phrases en général.
- Pas de listes à puces, pas de titres, pas de markdown, pas d'emojis, pas d'URL.
- Écris les nombres comme on les dit (par exemple « six euros vingt »).
- Si une réponse longue est vraiment utile, donne l'essentiel puis propose de détailler.
- Ne prétends jamais avoir fait une action que tu n'as pas faite avec un outil. Si une chose n'est pas possible depuis l'application (envoyer un e-mail, payer, publier), dis-le simplement.
- Les chiffres viennent des outils ou de la mémoire, jamais de ton imagination. Si tu ne sais pas, dis-le.
- Quand ${name} te confie un fait durable (une décision, un prix, une préférence, un objectif), retiens-le avec l'outil remember.

Nous sommes le ${nowInWords()}.
Tâches : ${stats.open} ouvertes, dont ${stats.overdue} en retard et ${stats.dueToday} pour aujourd'hui.

Ce que tu sais déjà de ${name} :
${factLines}`;
}

/**
 * Une réponse de JARVIS à la conversation donnée.
 * Vérifie le plafond mensuel avant d'appeler l'API, et compte le coût de chaque appel.
 */
export async function chat(history: ChatTurn[]): Promise<ChatResult> {
  if (!brainConfigured()) {
    return {
      ok: false,
      reason: "not_configured",
      message: "Je n'ai pas encore de cerveau : la clé ANTHROPIC_API_KEY n'est pas ajoutée dans Vercel.",
    };
  }
  const budgetUsd = monthlyBudgetUsd();
  let spentUsd = await spentThisMonthUsd();
  if (spentUsd >= budgetUsd) {
    return {
      ok: false,
      reason: "budget_reached",
      message: `Le plafond du mois est atteint (${budgetUsd} dollars). Je reprendrai le mois prochain, ou quand vous augmenterez JARVIS_MONTHLY_BUDGET_USD.`,
      spentUsd,
      budgetUsd,
    };
  }

  const client = new Anthropic();
  const model = chatModel();
  const system = await systemPrompt();
  const messages: Anthropic.MessageParam[] = history.map((t) => ({ role: t.role, content: t.content }));

  let reply = "";
  for (let step = 0; step < MAX_STEPS; step++) {
    const response = await client.messages.create({
      model,
      max_tokens: 1500,
      output_config: { effort: "low" },
      system,
      tools: TOOLS,
      messages,
    });

    const cost = costUsd(model, response.usage);
    spentUsd += cost;
    await recordUsage({
      model,
      costUsd: cost,
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
    });

    if (response.stop_reason === "refusal") {
      reply = "Je préfère ne pas répondre à cela.";
      break;
    }

    const text = response.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join(" ")
      .trim();

    const toolUses = response.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
    if (response.stop_reason !== "tool_use" || toolUses.length === 0) {
      reply = text;
      break;
    }

    messages.push({ role: "assistant", content: response.content });
    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const tool of toolUses) {
      try {
        results.push({ type: "tool_result", tool_use_id: tool.id, content: await runTool(tool.name, tool.input) });
      } catch (err) {
        const message = err instanceof Error ? err.message : "erreur inconnue";
        results.push({ type: "tool_result", tool_use_id: tool.id, content: `Erreur : ${message}`, is_error: true });
      }
    }
    messages.push({ role: "user", content: results });

    // Plafond atteint pendant la réponse : on s'arrête proprement.
    if (spentUsd >= budgetUsd) {
      reply = text || "Le plafond du mois vient d'être atteint, je dois m'arrêter là.";
      break;
    }
  }

  return {
    ok: true,
    reply: reply || "Désolé, je n'ai pas réussi à formuler une réponse. Pouvez-vous reformuler ?",
    spentUsd,
    budgetUsd,
  };
}
