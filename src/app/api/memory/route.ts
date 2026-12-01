import { NextResponse } from "next/server";
import { z } from "zod";
import { createFact, memoryStats, searchFacts, FACT_CATEGORIES, FACT_STATUSES } from "@/lib/memory/repo";
import { handle, readJson } from "@/lib/http";
import { nowInWords } from "@/lib/config";

const Query = z.object({
  q: z.string().max(300).optional(),
  category: z.enum(FACT_CATEGORIES).optional(),
  status: z.enum(FACT_STATUSES).optional(),
  project: z.string().max(60).optional(),
});

/** Recherche dans la mémoire. */
export async function GET(request: Request) {
  return handle(async () => {
    const params = Object.fromEntries(
      [...new URL(request.url).searchParams.entries()].filter(([, v]) => v !== ""),
    );
    const q = Query.safeParse(params);
    const opts = q.success ? q.data : {};
    const [facts, stats] = await Promise.all([
      searchFacts({ query: opts.q, category: opts.category, status: opts.status, project: opts.project, includeObsolete: true, limit: 100 }),
      memoryStats(),
    ]);
    return NextResponse.json({ facts, stats });
  });
}

const NewFactBody = z.object({
  content: z.string().trim().min(1).max(2000),
  category: z.enum(FACT_CATEGORIES),
  project: z.string().max(60).optional(),
  status: z.enum(["confirmed", "hypothesis"]).default("confirmed"),
});

/** Ajout manuel d'un fait par Hamza (donc confirmé par défaut). */
export async function POST(request: Request) {
  return handle(async () => {
    const body = await readJson(request, NewFactBody);
    if (!body.ok) return body.response;
    const fact = await createFact(
      { ...body.data, source: `Saisi par Hamza dans MEMORY, ${nowInWords()}`, sourceType: "user" },
      "hamza",
    );
    return NextResponse.json({ fact }, { status: 201 });
  });
}
