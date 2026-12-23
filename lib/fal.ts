// Server-only: this reads FAL_KEY, so never import it from a browser component.
import { createFalClient } from "@fal-ai/client";

/** Name of the skill that carries our instructions (see agent-instructions.md). */
export const SKILL_NAME = "artisan-ad-studio";

export function getFalClient() {
  const key = process.env.FAL_KEY;
  if (!key) {
    throw new Error("FAL_KEY is missing. Add it to .env.local (see .env.example).");
  }
  return createFalClient({ credentials: key });
}
