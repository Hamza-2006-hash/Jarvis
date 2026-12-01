import { NextResponse } from "next/server";
import { deleteDecision } from "@/lib/memory/decisions";
import { errorResponse, handle, uuid } from "@/lib/http";

export async function DELETE(_req: Request, ctx: RouteContext<"/api/decisions/[id]">) {
  return handle(async () => {
    const { id } = await ctx.params;
    if (!uuid.safeParse(id).success) return errorResponse("Identifiant invalide.");
    const ok = await deleteDecision(id, "hamza");
    return ok ? NextResponse.json({ ok }) : errorResponse("Décision introuvable.", 404);
  });
}
