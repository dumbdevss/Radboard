/**
 * Applies db/schema.sql to the Neon database in DATABASE_URL_UNPOOLED (or DATABASE_URL).
 * Loads the same env files as `next dev`. Usage: npm run db:migrate
 */
import { readFile } from "node:fs/promises";
import nextEnv from "@next/env";
import pg from "pg";

nextEnv.loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production", { info() {}, error: console.error });
const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const sql = await readFile(new URL("../db/schema.sql", import.meta.url), "utf8");
const client = new pg.Client({ connectionString: connectionString.replace(/([?&])sslmode=(require|prefer|verify-ca)\b/, "$1sslmode=verify-full") });
await client.connect();
try {
  await client.query("begin");
  await client.query(sql);
  await client.query("commit");
  const { rows } = await client.query(
    "select table_name from information_schema.tables where table_schema = 'public' order by 1",
  );
  console.log("Schema applied. Public tables:", rows.map((r) => r.table_name).join(", "));
} catch (error) {
  await client.query("rollback").catch(() => {});
  console.error("Migration failed:", error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
