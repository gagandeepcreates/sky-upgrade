import { getDb } from "./db";

(async () => {
  await getDb();
  console.log("Database initialized.");
})();
