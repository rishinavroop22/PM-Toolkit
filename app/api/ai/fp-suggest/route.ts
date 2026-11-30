import type { NextRequest } from "next/server";
import { generate } from "@/lib/ai/client";
import { handleAI } from "@/lib/ai/route";
import { FP_SYSTEM, MODULES_SYSTEM, fpUser, modulesUser } from "@/lib/ai/prompts";
import { fpSuggestOutput, fpSuggestRequest, moduleSuggestOutput, moduleSuggestRequest } from "@/lib/ai/schemas";

export const dynamic = "force-dynamic";
export const maxDuration = 35;

/** POST /api/ai/fp-suggest → FP items + GSC ratings; ?target=modules → LOC module names (SPEC §6.1). */
export function POST(req: NextRequest) {
  if (req.nextUrl.searchParams.get("target") === "modules") {
    return handleAI(req, moduleSuggestRequest, (b) => generate({ system: MODULES_SYSTEM, user: modulesUser(b), schema: moduleSuggestOutput }));
  }
  return handleAI(req, fpSuggestRequest, (b) => generate({ system: FP_SYSTEM, user: fpUser(b), schema: fpSuggestOutput }));
}
