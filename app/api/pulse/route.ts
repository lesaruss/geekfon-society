// GeekFon Pulse stories for the home page's From the Pulse shelf (Sean, 2026-12-07).
import { NextResponse } from "next/server";
import { loadPulse } from "@/lib/server/artistPage";

export const dynamic = "force-dynamic";

export async function GET() {
  const stories = await loadPulse();
  return NextResponse.json({ stories }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
}
