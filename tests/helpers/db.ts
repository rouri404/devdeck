import { Pool } from "pg";
import { migrate } from "@/lib/store/db";

export const TEST_DB = process.env.TEST_DATABASE_URL;

export async function testPool(...tables: string[]): Promise<Pool> {
  const pool = new Pool({ connectionString: TEST_DB, max: 4 });
  await migrate(pool);
  if (tables.length) await pool.query(`truncate ${tables.join(", ")}`);
  return pool;
}
