import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";

// Local development runs on SQLite, production on Postgres. Pick the schema
// from the connection string so the same build command works in both places.
const databaseUrl = process.env.DATABASE_URL ?? "";
const schema =
  process.argv.includes("--postgres") || databaseUrl.startsWith("postgres")
    ? "prisma/schema.postgres.prisma"
    : "prisma/schema.prisma";

// The client can be generated without a database, but Prisma still expects the
// env var referenced by the schema to exist. Production supplies a Postgres URL;
// local builds and the temporary Vercel demo fall back to SQLite.
process.env.DATABASE_URL ||= "file:./dev.db";

// Run Prisma's JS entry point directly. Windows Node 24 refuses to spawnSync a
// .cmd shim without a shell, which broke `npm run build` silently.
const require = createRequire(import.meta.url);
const prismaCli = require.resolve("prisma/build/index.js");

const result = spawnSync(process.execPath, [prismaCli, "generate", "--schema", schema], {
  stdio: "inherit",
  env: process.env,
});

if (result.error) {
  console.error(result.error);
  process.exit(1);
}

process.exit(result.status ?? 1);
