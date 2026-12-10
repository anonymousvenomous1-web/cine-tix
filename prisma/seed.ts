import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { runSeed } from "../src/lib/seed-data";

async function main() {
  const result = await runSeed();
  console.log("Seed result:", JSON.stringify(result, null, 2));
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
