import "server-only";
import { sql } from "@/lib/db/client";

import type { Briefing } from "./types";

export * from "./types";

export async function listBriefings(limit = 20): Promise<Briefing[]> {
  return sql()<Briefing[]>`
    select id, kind, title, body, author, created_at from briefings
    order by created_at desc limit ${Math.min(limit, 100)}`;
}

export async function latestBriefing(): Promise<Briefing | null> {
  const [row] = await listBriefings(1);
  return row ?? null;
}
