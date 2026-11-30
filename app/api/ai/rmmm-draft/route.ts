import type { NextRequest } from "next/server";
import { generate } from "@/lib/ai/client";
import { handleAI } from "@/lib/ai/route";
import { RMMM_SYSTEM, rmmmUser } from "@/lib/ai/prompts";
import { rmmmDraftOutput, rmmmDraftRequest } from "@/lib/ai/schemas";

export const dynamic = "force-dynamic";
export const maxDuration = 35;

/** POST /api/ai/rmmm-draft → mitigation / monitoring / management for one risk (SPEC §6.2). */
export function POST(req: NextRequest) {
  return handleAI(req, rmmmDraftRequest, (b) => generate({ system: RMMM_SYSTEM, user: rmmmUser(b), schema: rmmmDraftOutput, maxTokens: 4000 }));
}
