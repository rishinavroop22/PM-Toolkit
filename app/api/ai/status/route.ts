import { NextResponse } from "next/server";
import { aiEnabled, aiModel } from "@/lib/ai/client";

export const dynamic = "force-dynamic";

/** GET /api/ai/status → { enabled, model } — SPEC §2. The app works fully without a key. */
export function GET() {
  const enabled = aiEnabled();
  return NextResponse.json({ enabled, model: enabled ? aiModel() : null });
}
