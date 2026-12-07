import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const root = process.cwd();
const envPath = join(root, ".env");
const examplePath = join(root, ".env.example");
const require = createRequire(import.meta.url);

if (!existsSync(envPath)) {
  copyFileSync(examplePath, envPath);
  console.log("Created .env from .env.example");
} else {
  console.log(".env already exists - leaving it alone");
}

// Local development always uses SQLite. Production env vars override this.
let env = readFileSync(envPath, "utf8");
if (!env.includes("DATABASE_URL=")) {
  env = `DATABASE_URL="file:./dev.db"\n${env}`;
  writeFileSync(envPath, env);
  console.log("Added local SQLite DATABASE_URL to .env");
}
process.env.DATABASE_URL ||= "file:./dev.db";

mkdirSync(join(root, "data", "outbox"), { recursive: true });

const prismaCli = require.resolve("prisma/build/index.js");
const tsxCli = require.resolve("tsx/cli");

function run(args, label, { optional = false } = {}) {
  console.log(`\n> ${label}`);
  const result = spawnSync(process.execPath, args, {
    stdio: "inherit",
    env: process.env,
    cwd: root,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    if (optional) {
      console.warn(`Skipped: ${label} (exit ${result.status ?? "?"})`);
      return false;
    }
    process.exit(result.status ?? 1);
  }
  return true;
}

run([prismaCli, "generate"], "Generating the Prisma client");
run([prismaCli, "db", "push"], "Creating the local SQLite database");
run([tsxCli, "prisma/seed.ts"], "Seeding 55 startups, 107 founders, 321 email candidates");
run(
  [tsxCli, "scripts/verify-emails.ts"],
  "Checking DNS MX for every founder domain (needs network)",
  { optional: true },
);

console.log("\nReady.");
console.log("  npm run dev     -> http://localhost:3000");
console.log("  npm run db:seed -> reset the graph and demo workspace");
