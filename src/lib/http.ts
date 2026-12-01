import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";

/** Réponse d'erreur uniforme pour les API. */
export function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** Lit et valide le corps JSON d'une requête. */
export async function readJson<T extends z.ZodType>(
  request: Request,
  schema: T,
): Promise<{ ok: true; data: z.infer<T> } | { ok: false; response: NextResponse }> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { ok: false, response: errorResponse("Corps de requête JSON invalide.") };
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return { ok: false, response: errorResponse(`Données invalides : ${parsed.error.issues.map((i) => i.message).join(", ")}`) };
  }
  return { ok: true, data: parsed.data };
}

/** Exécute un gestionnaire et transforme les erreurs inattendues en réponse 500 propre. */
export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (err) {
    console.error("[api]", err);
    return errorResponse("Erreur interne. Consultez les journaux du serveur.", 500);
  }
}

export const uuid = z.string().uuid();
