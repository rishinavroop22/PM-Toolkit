import type { NextRequest } from "next/server";
import { generate } from "@/lib/ai/client";
import { handleAI } from "@/lib/ai/route";
import { STATUS_SYSTEM, statusUser } from "@/lib/ai/prompts";
import { explainStatusOutput, explainStatusRequest } from "@/lib/ai/schemas";

export const dynamic = "force-dynamic";
export const maxDuration = 35;

/** POST /api/ai/explain-status → plain-language EVA explanation from the computed values (SPEC §6.3). */
export function POST(req: NextRequest) {
  return handleAI(req, explainStatusRequest, (b) => generate({ system: STATUS_SYSTEM, user: statusUser(b), schema: explainStatusOutput, maxTokens: 4000 }));
}
