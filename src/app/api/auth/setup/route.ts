import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword } from "@/lib/auth/password";
import { errorResponse, readJson } from "@/lib/http";

const Body = z.object({ password: z.string().min(12).max(200) });

/**
 * Première configuration : calcule l'empreinte du mot de passe choisi et un secret de session,
 * pour que Hamza les colle dans les réglages de Vercel. Rien n'est enregistré ici.
 * Désactivé dès que JARVIS_PASSWORD_HASH est configuré.
 */
export async function POST(request: Request) {
  if (process.env.JARVIS_PASSWORD_HASH) {
    return errorResponse("JARVIS est déjà configuré.", 403);
  }
  const body = await readJson(request, Body);
  if (!body.ok) return body.response;
  return NextResponse.json(
    {
      passwordHash: await hashPassword(body.data.password),
      sessionSecret: randomBytes(32).toString("hex"),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
