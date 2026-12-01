import { NextResponse } from "next/server";
import { z } from "zod";
import { createTask, listTasks } from "@/lib/tasks/repo";
import { handle, readJson } from "@/lib/http";

export async function GET(request: Request) {
  return handle(async () => {
    const includeDone = new URL(request.url).searchParams.get("all") === "1";
    return NextResponse.json({ tasks: await listTasks({ includeDone, limit: 300 }) });
  });
}

const Body = z.object({
  title: z.string().trim().min(1).max(500),
  notes: z.string().max(2000).optional(),
  priority: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  project: z.string().max(60).optional(),
});

export async function POST(request: Request) {
  return handle(async () => {
    const body = await readJson(request, Body);
    if (!body.ok) return body.response;
    return NextResponse.json({ task: await createTask(body.data, "hamza") }, { status: 201 });
  });
}
