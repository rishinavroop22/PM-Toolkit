import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";

/** The spec's default model; override with ANTHROPIC_MODEL. */
export const DEFAULT_MODEL = "claude-sonnet-5-5";
const TIMEOUT_MS = 30_000;

export function aiEnabled(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
}

export function aiModel(): string {
  return process.env.ANTHROPIC_MODEL?.trim() || DEFAULT_MODEL;
}

let client: Anthropic | null = null;
function getClient(): Anthropic {
  // The route enforces the 30 s budget; the SDK doesn't retry on its own so one slow call can't run past it.
  client ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout: TIMEOUT_MS, maxRetries: 0 });
  return client;
}

/** A failure the user can read. `status` is the HTTP status the route returns. */
export class AIError extends Error {
  constructor(
    message: string,
    public status = 502,
  ) {
    super(message);
  }
}

/**
 * One structured request: the response must match `schema` (structured outputs + Zod).
 * On a refusal, truncation or validation failure it retries once, then throws a friendly AIError.
 * Server-side refusal fallback is on ("default"), so a declined request is re-run on a fallback model.
 */
export async function generate<T>({
  system,
  user,
  schema,
  maxTokens = 8000,
}: {
  system: string;
  user: string;
  schema: z.ZodType<T>;
  maxTokens?: number;
}): Promise<T> {
  const deadline = Date.now() + TIMEOUT_MS;
  let lastProblem = "The assistant's answer didn't match the expected format.";

  for (let attempt = 0; attempt < 2; attempt++) {
    const remaining = deadline - Date.now();
    if (remaining < 3_000) break;
    try {
      const res = await getClient().beta.messages.parse(
        {
          model: aiModel(),
          max_tokens: maxTokens,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          // Short, well-specified tasks under a 30 s budget: keep reasoning light.
          output_config: { effort: "low", format: betaZodOutputFormat(schema) },
          system,
          messages: [{ role: "user", content: user }],
        },
        { timeout: remaining },
      );

      if (res.stop_reason === "refusal") {
        lastProblem = "The assistant declined this request. Try rewording the project description.";
        continue;
      }
      if (res.stop_reason === "max_tokens") {
        lastProblem = "The assistant's answer was cut off.";
        continue;
      }
      const parsed = schema.safeParse(res.parsed_output);
      if (parsed.success) return parsed.data;
      lastProblem = "The assistant's answer didn't match the expected format.";
    } catch (err) {
      if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) {
        throw new AIError("The AI assistant's API key was rejected. Check ANTHROPIC_API_KEY.", 503);
      }
      if (err instanceof Anthropic.NotFoundError) {
        throw new AIError(`The model "${aiModel()}" isn't available. Check ANTHROPIC_MODEL.`, 503);
      }
      if (err instanceof Anthropic.RateLimitError) {
        throw new AIError("The AI service is busy right now. Try again in a minute.", 503);
      }
      if (err instanceof Anthropic.APIConnectionTimeoutError) {
        throw new AIError("The AI assistant took longer than 30 seconds. Try again.", 504);
      }
      if (err instanceof Anthropic.BadRequestError) {
        console.error("[ai] bad request:", err.message);
        throw new AIError("The AI request was rejected. Try a shorter description.", 502);
      }
      if (err instanceof Anthropic.APIError || err instanceof Anthropic.APIConnectionError) {
        console.error("[ai] api error:", err.message);
        lastProblem = "The AI service had a problem.";
        continue;
      }
      // Parse errors from the SDK helper count as a format failure: retry once.
      console.error("[ai] unexpected:", err);
      lastProblem = "The assistant's answer didn't match the expected format.";
    }
  }
  throw new AIError(`${lastProblem} Please try again.`);
}
