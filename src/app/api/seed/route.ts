import { runSeed } from "@/lib/seed-data";
import { errorResponse, jsonResponse, optionsResponse } from "@/lib/cors";

export async function OPTIONS() {
  return optionsResponse();
}

function sanitizeError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.replace(/postgres(ql)?:\/\/[^\s"']+/gi, "[REDACTED_DB_URL]");
}

async function handleSeed() {
  try {
    const result = await runSeed();
    return jsonResponse({ ok: true, ...result }, 200);
  } catch (error) {
    console.error("Seed error:", error);
    return errorResponse(
      "Failed to seed database. Ensure DATABASE_URL is configured and migrations/schema are pushed.",
      500,
      sanitizeError(error)
    );
  }
}

export async function POST() {
  if (process.env.NODE_ENV === "production") {
    return errorResponse("Database seeding is disabled in production.", 403);
  }

  return handleSeed();
}
