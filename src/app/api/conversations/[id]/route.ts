import { NextResponse } from "next/server";
import { deleteConversation, getConversation, recentMessages } from "@/lib/memory/conversations";
import { logAction } from "@/lib/audit/log";
import { errorResponse, handle, uuid } from "@/lib/http";

export async function GET(_req: Request, ctx: RouteContext<"/api/conversations/[id]">) {
  return handle(async () => {
    const { id } = await ctx.params;
    if (!uuid.safeParse(id).success) return errorResponse("Identifiant invalide.");
    const conversation = await getConversation(id);
    if (!conversation) return errorResponse("Conversation introuvable.", 404);
    const messages = await recentMessages(id, 200);
    return NextResponse.json({ conversation, messages });
  });
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/conversations/[id]">) {
  return handle(async () => {
    const { id } = await ctx.params;
    if (!uuid.safeParse(id).success) return errorResponse("Identifiant invalide.");
    const ok = await deleteConversation(id);
    await logAction({ actor: "hamza", action: "conversation.delete", target: id, outcome: ok ? "success" : "failure" });
    return ok ? NextResponse.json({ ok }) : errorResponse("Conversation introuvable.", 404);
  });
}
