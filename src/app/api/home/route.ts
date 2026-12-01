import { NextResponse } from "next/server";
import { homeSummary } from "@/lib/home/summary";
import { handle } from "@/lib/http";

export async function GET() {
  return handle(async () => NextResponse.json(await homeSummary()));
}
