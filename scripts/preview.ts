import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.findUnique({ where: { sessionKey: "demo" } });
  if (!user) throw new Error("No demo user");
  const matches = await prisma.match.findMany({
    where: { userId: user.id },
    orderBy: { score: "desc" },
    take: 8,
    include: { person: { include: { startup: true } } },
  });
  console.log("TOP MATCHES");
  for (const match of matches) {
    console.log(
      match.score,
      match.person.name,
      "|",
      match.person.role,
      "@",
      match.person.startup.name,
      "|",
      match.connection,
      match.breakdown,
    );
  }
  const drafts = await prisma.emailDraft.findMany({
    where: { userId: user.id },
    take: 2,
    include: { person: true },
  });
  console.log("\nDRAFTS", drafts.length);
  for (const draft of drafts) {
    console.log("\nTO:", draft.person.name);
    console.log("SUBJECT:", draft.subject);
    console.log(draft.body);
  }
  const counts = await prisma.emailCandidate.groupBy({
    by: ["status"],
    _count: true,
  });
  console.log("\nEMAIL STATUS", counts);
}

main().finally(() => prisma.$disconnect());
