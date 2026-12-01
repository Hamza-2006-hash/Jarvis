import { NextResponse } from "next/server";
import { z } from "zod";
import { deleteFact, factHistory, getFact, updateFact, FACT_CATEGORIES, FACT_STATUSES } from "@/lib/memory/repo";
import { errorResponse, handle, readJson, uuid } from "@/lib/http";

async function idFrom(ctx: RouteContext<"/api/memory/[id]">): Promise<string | null> {
  const { id } = await ctx.params;
  return uuid.safeParse(id).success ? id : null;
}

/** Un fait et tout son historique de modifications. */
export async function GET(_req: Request, ctx: RouteContext<"/api/memory/[id]">) {
  return handle(async () => {
    const id = await idFrom(ctx);
    if (!id) return errorResponse("Identifiant invalide.");
    const fact = await getFact(id);
    if (!fact) return errorResponse("Fait introuvable.", 404);
    return NextResponse.json({ fact, history: await factHistory(id) });
  });
}

const Patch = z.object({
  content: z.string().trim().min(1).max(2000).optional(),
  category: z.enum(FACT_CATEGORIES).optional(),
  project: z.string().max(60).nullable().optional(),
  status: z.enum(FACT_STATUSES).optional(),
  reason: z.string().trim().max(300).optional(),
});

/** Correction par Hamza. Une correction de Hamza confirme le fait, sauf s'il choisit un autre statut. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/memory/[id]">) {
  return handle(async () => {
    const id = await idFrom(ctx);
    if (!id) return errorResponse("Identifiant invalide.");
    const body = await readJson(request, Patch);
    if (!body.ok) return body.response;
    const { reason, ...patch } = body.data;
    const fact = await updateFact(id, patch, "hamza", reason || "Correction par Hamza");
    return fact ? NextResponse.json({ fact }) : errorResponse("Fait introuvable.", 404);
  });
}

/** Suppression définitive, à la demande de Hamza. */
export async function DELETE(_req: Request, ctx: RouteContext<"/api/memory/[id]">) {
  return handle(async () => {
    const id = await idFrom(ctx);
    if (!id) return errorResponse("Identifiant invalide.");
    const ok = await deleteFact(id, "hamza", "Suppression demandée par Hamza");
    return ok ? NextResponse.json({ ok }) : errorResponse("Fait introuvable.", 404);
  });
}
