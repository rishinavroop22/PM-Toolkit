import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import type { z } from "zod";
import { AIError, aiEnabled } from "./client";
import { checkRateLimit } from "./rateLimit";

function clientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}

const fail = (error: string, status: number, headers?: Record<string, string>) => NextResponse.json({ error }, { status, headers });

/** Shared POST handler: key check → rate limit → body validation → run → friendly errors. */
export async function handleAI<Req>(req: NextRequest, requestSchema: z.ZodType<Req>, run: (body: Req) => Promise<unknown>) {
  if (!aiEnabled()) return fail("AI assistant not configured — add ANTHROPIC_API_KEY", 503);

  const limit = checkRateLimit(clientIp(req));
  if (!limit.ok) {
    return fail(`Too many AI requests. Try again in ${Math.ceil(limit.retryAfterSec / 60)} min.`, 429, { "Retry-After": String(limit.retryAfterSec) });
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return fail("The request body isn't valid JSON.", 400);
  }
  const body = requestSchema.safeParse(json);
  if (!body.success) return fail(body.error.issues[0]?.message ?? "Invalid request.", 400);

  try {
    return NextResponse.json(await run(body.data));
  } catch (err) {
    if (err instanceof AIError) return fail(err.message, err.status);
    console.error("[ai] route error:", err);
    return fail("Something went wrong with the AI assistant. Please try again.", 500);
  }
}
