import { NextResponse } from "next/server";
import { listConversations } from "@/lib/memory/conversations";
import { handle } from "@/lib/http";

export async function GET() {
  return handle(async () => NextResponse.json({ conversations: await listConversations(50) }));
}
