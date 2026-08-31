import fs from "node:fs";
import path from "node:path";

import { db } from "@/database/client";

let applied = false;

export async function ensurePropertySoftDeleteSchema() {
  if (applied) {
    return;
  }

  const schemaPath = path.join(
    process.cwd(),
    "apps/api/src/database/schemas/044-property-soft-delete.sql",
  );
  const sql = fs.readFileSync(schemaPath, "utf8");
  await db.query(sql);
  applied = true;
}
