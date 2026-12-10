import { prisma } from "@/lib/prisma";
import { jsonResponse, optionsResponse } from "@/lib/cors";

export async function OPTIONS() {
  return optionsResponse();
}

export async function GET() {
  let dbConnected = false;
  let dbError: string | undefined;

  const hasDbEnv = Boolean(
    process.env.DATABASE_URL ||
      process.env.DATABASE_URL_POOLED ||
      process.env.POSTGRES_URL ||
      process.env.PRISMA_DATABASE_URL
  );

  try {
    await prisma.$queryRaw`SELECT 1`;
    dbConnected = true;
  } catch (err) {
    dbConnected = false;
    const msg = err instanceof Error ? err.message : String(err);
    dbError = msg.replace(/postgres(ql)?:\/\/[^\s"']+/gi, "[REDACTED_DB_URL]");
  }

  return jsonResponse({
    status: "online",
    service: "cine-tix-api",
    database: dbConnected ? "connected" : "disconnected",
    env_configured: hasDbEnv,
    ...(dbError ? { database_error: dbError } : {}),
    timestamp: new Date().toISOString(),
  });
}
