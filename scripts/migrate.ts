import { Pool } from "pg";
import { migrate, pgUrl } from "../src/lib/store/db";

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (!url) {
    console.log("Sem DATABASE_URL: migração pulada, duelos ficam na memória");
    return;
  }
  const pool = new Pool({ connectionString: pgUrl(url), max: 1 });
  try {
    await migrate(pool);
    console.log("Esquema do banco aplicado");
  } finally {
    await pool.end();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
