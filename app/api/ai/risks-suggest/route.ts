import type { NextRequest } from "next/server";
import { generate } from "@/lib/ai/client";
import { handleAI } from "@/lib/ai/route";
import { RISKS_SYSTEM, risksUser } from "@/lib/ai/prompts";
import { risksSuggestOutput, risksSuggestRequest } from "@/lib/ai/schemas";

export const dynamic = "force-dynamic";
export const maxDuration = 35;

/** POST /api/ai/risks-suggest → 6–10 draft risks (SPEC §6.2). */
export function POST(req: NextRequest) {
  return handleAI(req, risksSuggestRequest, (b) => generate({ system: RISKS_SYSTEM, user: risksUser(b), schema: risksSuggestOutput }));
}
