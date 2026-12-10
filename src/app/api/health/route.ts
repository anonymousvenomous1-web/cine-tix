import { prisma } from "@/lib/prisma";
import { jsonResponse, optionsResponse } from "@/lib/cors";

export async function OPTIONS() {
  return optionsResponse();
}

export async function GET() {
  let dbConnected = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbConnected = true;
  } catch {
    dbConnected = false;
  }

  return jsonResponse({
    status: "online",
    service: "cine-tix-api",
    database: dbConnected ? "connected" : "disconnected",
    timestamp: new Date().toISOString(),
  });
}
