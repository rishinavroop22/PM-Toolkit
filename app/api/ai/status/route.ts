import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** GET /api/ai/status → { enabled } — SPEC §2. The app works fully without a key. */
export function GET() {
  return NextResponse.json({ enabled: Boolean(process.env.ANTHROPIC_API_KEY?.trim()) });
}
