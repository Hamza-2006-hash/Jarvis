import { NextResponse } from "next/server";
import { z } from "zod";
import { listDecisions, recordDecision } from "@/lib/memory/decisions";
import { handle, readJson } from "@/lib/http";
import { nowInWords } from "@/lib/config";

export async function GET() {
  return handle(async () => NextResponse.json({ decisions: await listDecisions({ limit: 100 }) }));
}

const Body = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(2000),
  rationale: z.string().max(2000).optional(),
  project: z.string().max(60).optional(),
  participants: z.array(z.string().max(80)).max(10).optional(),
  decidedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export async function POST(request: Request) {
  return handle(async () => {
    const body = await readJson(request, Body);
    if (!body.ok) return body.response;
    const decision = await recordDecision({ ...body.data, source: `Saisi par Hamza, ${nowInWords()}` }, "hamza");
    return NextResponse.json({ decision }, { status: 201 });
  });
}
