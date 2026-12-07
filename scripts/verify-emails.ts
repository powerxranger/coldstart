import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import {
  checkMx,
  confidenceFor,
  statusFor,
  verifyWithMillionVerifier,
} from "../src/lib/verification";

const prisma = new PrismaClient();
const apiKey = process.env.MILLIONVERIFIER_API_KEY ?? "";
const useProvider = process.argv.includes("--provider");

async function main() {
  const candidates = await prisma.emailCandidate.findMany({
    orderBy: { id: "asc" },
  });
  if (!candidates.length) {
    console.log("No email candidates found. Run npm run db:seed first.");
    return;
  }

  const domains = Array.from(
    new Set(candidates.map((candidate) => candidate.address.split("@")[1])),
  ).filter(Boolean);
  console.log(`Checking MX for ${domains.length} domains...`);

  const mxResults = new Map<string, Awaited<ReturnType<typeof checkMx>>>();
  for (const domain of domains) {
    const result = await checkMx(domain);
    mxResults.set(domain, result);
    console.log(
      `${result.hasMx ? "OK " : "NO "} ${domain}${result.provider ? ` (${result.provider})` : ""}`,
    );
  }

  const counts: Record<string, number> = {};
  let providerChecked = 0;

  for (const candidate of candidates) {
    const domain = candidate.address.split("@")[1];
    const mx = mxResults.get(domain);
    let provider = null;
    if (useProvider && apiKey && providerChecked < 100) {
      provider = await verifyWithMillionVerifier(candidate.address, apiKey);
      providerChecked += 1;
    }
    const status = statusFor(
      candidate.status === "guessed" ? "guessed" : candidate.status,
      Boolean(mx?.hasMx),
      provider,
    );
    const base = candidate.confidence;
    const confidence = confidenceFor(base, Boolean(mx?.hasMx), status);
    await prisma.emailCandidate.update({
      where: { id: candidate.id },
      data: {
        status,
        confidence,
        provider: provider ? "millionverifier" : mx?.provider ?? null,
        checkedAt: new Date(),
      },
    });
    counts[status] = (counts[status] ?? 0) + 1;
  }

  console.log("\nStatus distribution:", counts);
  console.log(
    useProvider && apiKey
      ? `Provider checks used: ${providerChecked}`
      : "Provider checks skipped (use --provider with MILLIONVERIFIER_API_KEY to enable).",
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
