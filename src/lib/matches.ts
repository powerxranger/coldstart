import type { PrismaClient } from "@prisma/client";
import { computeMatch } from "./matching";
import { profileFromUser, toPersonView } from "./serialize";
import type { User } from "@prisma/client";

export async function recomputeMatches(
  prisma: PrismaClient,
  user: User,
): Promise<number> {
  const profile = profileFromUser(user);
  const people = await prisma.person.findMany({
    include: { startup: true, emailCandidates: true },
  });

  const scored = people
    .map((person) => {
      const personView = toPersonView(person);
      return {
        person,
        match: computeMatch(profile, personView),
      };
    })
    .sort((a, b) => b.match.score - a.match.score);

  for (const item of scored) {
    await prisma.match.upsert({
      where: {
        userId_personId: { userId: user.id, personId: item.person.id },
      },
      update: {
        score: item.match.score,
        connection: item.match.connection,
        reasons: JSON.stringify(item.match.reasons),
        breakdown: JSON.stringify(item.match.breakdown),
      },
      create: {
        userId: user.id,
        personId: item.person.id,
        score: item.match.score,
        connection: item.match.connection,
        reasons: JSON.stringify(item.match.reasons),
        breakdown: JSON.stringify(item.match.breakdown),
      },
    });
  }

  return scored.length;
}
