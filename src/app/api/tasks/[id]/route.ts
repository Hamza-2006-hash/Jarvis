import { NextResponse } from "next/server";
import { z } from "zod";
import { deleteTask, setTaskStatus } from "@/lib/tasks/repo";
import { errorResponse, handle, readJson, uuid } from "@/lib/http";

const Patch = z.object({ status: z.enum(["todo", "in_progress", "done", "cancelled"]) });

export async function PATCH(request: Request, ctx: RouteContext<"/api/tasks/[id]">) {
  return handle(async () => {
    const { id } = await ctx.params;
    if (!uuid.safeParse(id).success) return errorResponse("Identifiant invalide.");
    const body = await readJson(request, Patch);
    if (!body.ok) return body.response;
    const task = await setTaskStatus(id, body.data.status, "hamza");
    return task ? NextResponse.json({ task }) : errorResponse("Tâche introuvable.", 404);
  });
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/tasks/[id]">) {
  return handle(async () => {
    const { id } = await ctx.params;
    if (!uuid.safeParse(id).success) return errorResponse("Identifiant invalide.");
    const ok = await deleteTask(id, "hamza");
    return ok ? NextResponse.json({ ok }) : errorResponse("Tâche introuvable.", 404);
  });
}
