import { after } from "next/server";
import { z } from "zod";
import {
  addMessage,
  createConversation,
  getConversation,
  recentMessages,
  renameConversation,
} from "@/lib/memory/conversations";
import { MissingApiKeyError, runJarvisTurn, suggestTitle, type JarvisEvent } from "@/lib/core/jarvis";
import { budgetStatus } from "@/lib/usage/budget";
import { ownerTimeZone } from "@/lib/config";
import { errorResponse, readJson } from "@/lib/http";

export const maxDuration = 300;

const Body = z.object({
  conversationId: z.string().uuid().optional(),
  message: z.string().trim().min(1).max(8000),
});

/**
 * Conversation avec JARVIS. La réponse est diffusée en direct sous forme
 * de lignes JSON (une par événement) : texte, outil utilisé, fin, erreur.
 */
export async function POST(request: Request) {
  const body = await readJson(request, Body);
  if (!body.ok) return body.response;

  const budget = await budgetStatus(ownerTimeZone());
  if (budget.exhausted) {
    return errorResponse(
      `Le budget IA du mois est atteint (${budget.spentUsd.toFixed(2)} $ sur ${budget.budgetUsd} $). Augmentez JARVIS_MONTHLY_AI_BUDGET_USD si vous souhaitez continuer.`,
      402,
    );
  }

  let conversation = body.data.conversationId ? await getConversation(body.data.conversationId) : null;
  const isNew = !conversation;
  conversation ??= await createConversation();
  const conversationId = conversation.id;

  const history = (await recentMessages(conversationId, 30)).map((m) => ({ role: m.role, content: m.content }));
  await addMessage(conversationId, "user", body.data.message);

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: JarvisEvent | { type: "start"; conversationId: string } | { type: "done"; costUsd: number }) => {
        controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      };
      send({ type: "start", conversationId });
      let partial = "";
      try {
        const result = await runJarvisTurn({
          history,
          userText: body.data.message,
          signal: request.signal,
          onEvent: (e) => {
            if (e.type === "text") partial += e.delta;
            send(e);
          },
        });
        await addMessage(conversationId, "assistant", result.text || "…", {
          tools: result.toolsUsed,
          costUsd: result.costUsd,
          stopReason: result.stopReason,
        });
        send({ type: "done", costUsd: result.costUsd });
      } catch (err) {
        const message =
          err instanceof MissingApiKeyError
            ? err.message + " Voir le guide de démarrage dans le README."
            : request.signal.aborted
              ? "Réponse interrompue."
              : "Je rencontre une difficulté technique. Réessayez dans un instant.";
        if (!(err instanceof MissingApiKeyError) && !request.signal.aborted) console.error("[chat]", err);
        if (partial.trim()) {
          await addMessage(conversationId, "assistant", partial.trim(), { interrupted: true }).catch(() => {});
        }
        try {
          send({ type: "error", message });
        } catch {
          // le navigateur s'est déjà déconnecté
        }
      } finally {
        try {
          controller.close();
        } catch {
          // déjà fermé
        }
      }
    },
  });

  if (isNew) {
    after(async () => {
      const title = await suggestTitle(body.data.message);
      if (title) await renameConversation(conversationId, title);
    });
  }

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
