import "dotenv/config";
import { forSpace } from "../src/lib/db";
import { resetDatabase, seedDemoData } from "../src/lib/seed";

async function main() {
  const db = forSpace("gabriel");
  await resetDatabase(db);
  await seedDemoData(db);
  console.log("Demo data seeded.");
}

main();
