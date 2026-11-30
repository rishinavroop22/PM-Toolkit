import type { NextRequest } from "next/server";
import { generate } from "@/lib/ai/client";
import { handleAI } from "@/lib/ai/route";
import { REPORT_SYSTEM, reportUser } from "@/lib/ai/prompts";
import { reportSummaryOutput, reportSummaryRequest } from "@/lib/ai/schemas";

export const dynamic = "force-dynamic";
export const maxDuration = 35;

/** POST /api/ai/report-summary → executive summary from the computed results (SPEC §6.4). */
export function POST(req: NextRequest) {
  return handleAI(req, reportSummaryRequest, (b) => generate({ system: REPORT_SYSTEM, user: reportUser(b), schema: reportSummaryOutput, maxTokens: 6000 }));
}
