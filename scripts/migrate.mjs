// Runs `prisma migrate deploy` during the build.
// Migrations prefer a direct (unpooled) connection when the host provides one
// (Neon: DATABASE_URL_UNPOOLED, Vercel Postgres: POSTGRES_URL_NON_POOLING);
// otherwise DATABASE_URL is used.
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";

// Local runs: pick up .env (Vercel injects env vars directly).
if (existsSync(".env")) process.loadEnvFile(".env");

const env = { ...process.env };
const direct = env.DATABASE_URL_UNPOOLED || env.POSTGRES_URL_NON_POOLING;
if (direct) env.DATABASE_URL = direct;

if (!env.DATABASE_URL) {
  console.error(
    "\nDATABASE_URL is not set. Connect a Postgres database (Vercel → Storage → Neon) " +
      "to this project for all environments, then redeploy.\n",
  );
  process.exit(1);
}

const r = spawnSync("npx", ["prisma", "migrate", "deploy"], { stdio: "inherit", env, shell: true });
process.exit(r.status ?? 1);
