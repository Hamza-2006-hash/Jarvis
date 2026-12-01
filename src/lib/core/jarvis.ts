import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { MODELS } from "@/lib/ai/models";
import { JARVIS_CONSTITUTION } from "@/lib/ai/persona";
import { recordUsage } from "@/lib/usage/budget";
import { buildContext } from "./context";
import { CORE_TOOLS, TOOL_LABELS, executeTool } from "./tools";

/** Événements envoyés à l'interface pendant que JARVIS répond. */
export type JarvisEvent =
  | { type: "text"; delta: string }
  | { type: "tool"; name: string; label: string }
  | { type: "error"; message: string };

export interface TurnInput {
  /** Historique récent, du plus ancien au plus récent (texte uniquement). */
  history: { role: "user" | "assistant"; content: string }[];
  userText: string;
  onEvent: (event: JarvisEvent) => void;
  /** Permet d'interrompre JARVIS (ex. : Hamza l'interrompt). */
  signal?: AbortSignal;
  /** Client injectable pour les tests. */
  client?: Anthropic;
}

export interface TurnResult {
  text: string;
  toolsUsed: string[];
  costUsd: number;
  stopReason: string | null;
}

const MAX_STEPS = 8;

let sharedClient: Anthropic | null = null;
function defaultClient(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new MissingApiKeyError();
  }
  sharedClient ??= new Anthropic();
  return sharedClient;
}

export class MissingApiKeyError extends Error {
  constructor() {
    super("La clé API Anthropic n'est pas encore configurée (ANTHROPIC_API_KEY).");
  }
}

/**
 * Un tour de conversation : JARVIS lit le contexte, peut utiliser ses outils
 * (mémoire, tâches...) plusieurs fois, puis répond. Le texte est diffusé
 * au fur et à mesure via onEvent.
 */
export async function runJarvisTurn(input: TurnInput): Promise<TurnResult> {
  const client = input.client ?? defaultClient();
  const context = await buildContext(input.userText);

  const messages: Anthropic.Beta.BetaMessageParam[] = [
    ...input.history.map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: input.userText },
  ];

  const toolsUsed: string[] = [];
  let text = "";
  let costUsd = 0;
  let stopReason: string | null = null;

  for (let step = 0; step < MAX_STEPS; step++) {
    const stream = client.beta.messages.stream(
      {
        model: MODELS.core,
        max_tokens: 16000,
        betas: ["server-side-fallback-2026-07-01"],
        // Si le modèle principal refuse une demande, l'API bascule seule sur un modèle de secours.
        fallbacks: "default",
        output_config: { effort: "medium" },
        system: [
          // Partie fixe, mise en cache (moins chère).
          { type: "text", text: JARVIS_CONSTITUTION, cache_control: { type: "ephemeral" } },
          // Partie variable : date, mémoire, tâches, connexions.
          { type: "text", text: context },
        ],
        tools: CORE_TOOLS,
        messages,
      },
      { signal: input.signal },
    );

    stream.on("text", (delta) => {
      text += delta;
      input.onEvent({ type: "text", delta });
    });

    const message = await stream.finalMessage();
    stopReason = message.stop_reason;
    costUsd += await recordUsage(message.model, "core.chat", {
      input: message.usage.input_tokens,
      output: message.usage.output_tokens,
      cacheRead: message.usage.cache_read_input_tokens ?? 0,
      cacheWrite: message.usage.cache_creation_input_tokens ?? 0,
    });

    if (message.stop_reason === "refusal") {
      const note = "\n\nJe ne peux pas donner suite à cette demande.";
      text += note;
      input.onEvent({ type: "text", delta: note });
      break;
    }
    if (message.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: message.content });
      continue;
    }

    const toolUses = message.content.filter(
      (b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use",
    );
    if (message.stop_reason !== "tool_use" || toolUses.length === 0) break;

    messages.push({ role: "assistant", content: message.content });
    const results: Anthropic.Beta.BetaToolResultBlockParam[] = [];
    for (const use of toolUses) {
      toolsUsed.push(use.name);
      input.onEvent({ type: "tool", name: use.name, label: TOOL_LABELS[use.name] ?? use.name });
      const result = await executeTool(use.name, use.input);
      results.push({ type: "tool_result", tool_use_id: use.id, content: result.content, is_error: result.isError });
    }
    messages.push({ role: "user", content: results });

    // Sépare visuellement le texte écrit avant et après l'utilisation d'outils.
    if (text && !text.endsWith("\n")) {
      text += "\n\n";
      input.onEvent({ type: "text", delta: "\n\n" });
    }
  }

  return { text: text.trim(), toolsUsed, costUsd, stopReason };
}

/** Donne un titre court à une conversation, avec le modèle le moins cher. */
export async function suggestTitle(firstMessage: string, client?: Anthropic): Promise<string | null> {
  try {
    const c = client ?? defaultClient();
    const res = await c.messages.create({
      model: MODELS.simple,
      max_tokens: 64,
      output_config: { effort: "low" },
      messages: [
        {
          role: "user",
          content: `Donne un titre de 2 à 6 mots, en français, sans guillemets ni ponctuation finale, pour une conversation qui commence par :\n\n${firstMessage.slice(0, 1000)}`,
        },
      ],
    });
    await recordUsage(res.model, "core.title", {
      input: res.usage.input_tokens,
      output: res.usage.output_tokens,
      cacheRead: res.usage.cache_read_input_tokens ?? 0,
      cacheWrite: res.usage.cache_creation_input_tokens ?? 0,
    });
    const block = res.content.find((b): b is Anthropic.TextBlock => b.type === "text");
    const title = block?.text.trim().replace(/^["«\s]+|["»\s.]+$/g, "");
    return title ? title.slice(0, 80) : null;
  } catch (err) {
    console.error("[titre] échec", err);
    return null;
  }
}
