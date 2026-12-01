import { NextResponse } from "next/server";
import { z } from "zod";
import { decide } from "@/lib/actions/pending";
import { errorResponse, handle, readJson, uuid } from "@/lib/http";

const Body = z.object({ approve: z.boolean() });

/** Hamza approuve ou refuse une action en attente. */
export async function POST(request: Request, ctx: RouteContext<"/api/approvals/[id]">) {
  return handle(async () => {
    const { id } = await ctx.params;
    if (!uuid.safeParse(id).success) return errorResponse("Identifiant invalide.");
    const body = await readJson(request, Body);
    if (!body.ok) return body.response;
    const action = await decide(id, body.data.approve);
    return action ? NextResponse.json({ action }) : errorResponse("Action introuvable ou déjà traitée.", 404);
  });
}
