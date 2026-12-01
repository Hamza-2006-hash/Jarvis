import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { z } from "zod";
import { chat } from "@/lib/brain/chat";
import { errorResponse, handle, readJson } from "@/lib/http";

// Une réponse avec outils peut prendre quelques secondes.
export const maxDuration = 60;

const Body = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(4000) }))
    .min(1)
    .max(40),
});

export async function POST(request: Request) {
  return handle(async () => {
    const body = await readJson(request, Body);
    if (!body.ok) return body.response;
    // On garde seulement les 20 derniers messages (le coût grandit avec la longueur).
    let history = body.data.messages.slice(-20);
    while (history.length && history[0].role !== "user") history = history.slice(1);
    if (!history.length || history[history.length - 1].role !== "user") {
      return errorResponse("La conversation doit se terminer par un message de votre part.");
    }
    let result;
    try {
      result = await chat(history);
    } catch (err) {
      const message = apiErrorMessage(err);
      if (!message) throw err;
      console.error("[chat]", err);
      return NextResponse.json({ ok: false, reason: "api_error", message }, { status: 502 });
    }
    if (!result.ok) {
      return NextResponse.json(result, { status: result.reason === "not_configured" ? 503 : 429 });
    }
    return NextResponse.json(result);
  });
}

/** Traduit les erreurs de l'API Claude en une phrase claire (jamais la clé elle-même). */
function apiErrorMessage(err: unknown): string | null {
  if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) {
    return "La clé de l'API Claude est refusée. Vérifiez ANTHROPIC_API_KEY dans Vercel.";
  }
  if (err instanceof Anthropic.RateLimitError) {
    return "Trop de demandes d'un coup, ou la limite de dépense de la console Anthropic est atteinte. Réessayez dans un instant.";
  }
  if (err instanceof Anthropic.BadRequestError && /credit|billing/i.test(err.message)) {
    return "Le crédit du compte Anthropic est épuisé. Ajoutez du crédit dans la console Anthropic.";
  }
  if (err instanceof Anthropic.APIError) {
    return "Le cerveau de JARVIS ne répond pas pour le moment. Réessayez dans un instant.";
  }
  return null;
}
