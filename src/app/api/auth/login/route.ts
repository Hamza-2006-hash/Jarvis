import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyPassword } from "@/lib/auth/password";
import { SESSION_COOKIE, SESSION_DAYS, createSessionToken } from "@/lib/auth/session";
import { logAction } from "@/lib/audit/log";
import { errorResponse, readJson } from "@/lib/http";

const Body = z.object({ password: z.string().min(1).max(200) });

export async function POST(request: Request) {
  const body = await readJson(request, Body);
  if (!body.ok) return body.response;

  const stored = process.env.JARVIS_PASSWORD_HASH;
  if (!stored) {
    return errorResponse("JARVIS n'est pas encore configuré : JARVIS_PASSWORD_HASH manquant.", 503);
  }

  const ok = await verifyPassword(body.data.password, stored);
  if (!ok) {
    // Ralentit les essais répétés.
    await new Promise((r) => setTimeout(r, 1200));
    await logAction({ actor: "system", action: "auth.login", outcome: "failure" });
    return errorResponse("Mot de passe incorrect.", 401);
  }

  (await cookies()).set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 3600,
  });
  await logAction({ actor: "hamza", action: "auth.login" });
  return NextResponse.json({ ok: true });
}
