import { runSeed } from "@/lib/seed-data";
import { errorResponse, jsonResponse, optionsResponse } from "@/lib/cors";

export async function OPTIONS() {
  return optionsResponse();
}

async function handleSeed() {
  try {
    const result = await runSeed();
    return jsonResponse({ ok: true, ...result }, 200);
  } catch (error) {
    console.error("Seed error:", error);
    return errorResponse(
      "Failed to seed database. Ensure DATABASE_URL is configured and migrations/schema are pushed.",
      500
    );
  }
}

export async function POST() {
  return handleSeed();
}

export async function GET() {
  return handleSeed();
}
