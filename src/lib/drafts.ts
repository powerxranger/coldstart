import { prisma } from "./db";
import { buildDraftContent } from "./email";
import { computeMatch } from "./matching";
import { profileFromUser, toPersonView } from "./serialize";
import type { MatchView } from "./types";

export async function ensureDraftForPerson(userId: string, personRef: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error("User not found");
  // The compose client passes a slug, but API fallbacks may only know the id.
  const person = await prisma.person.findFirst({
    where: { OR: [{ slug: personRef }, { id: personRef }] },
    include: { startup: true, emailCandidates: true },
  });
  if (!person) throw new Error("Person not found");

  let match = await prisma.match.findUnique({
    where: { userId_personId: { userId, personId: person.id } },
    include: { person: { include: { startup: true, emailCandidates: true } } },
  });

  if (!match) {
    const profile = profileFromUser(user);
    const personView = toPersonView(person);
    const computed = computeMatch(profile, personView);
    // Upsert keeps the compose route safe if two renders race to create the match.
    match = await prisma.match.upsert({
      where: { userId_personId: { userId, personId: person.id } },
      update: {},
      create: {
        userId,
        personId: person.id,
        score: computed.score,
        connection: computed.connection,
        reasons: JSON.stringify(computed.reasons),
        breakdown: JSON.stringify(computed.breakdown),
      },
      include: { person: { include: { startup: true, emailCandidates: true } } },
    });
  }

  let draft = await prisma.emailDraft.findFirst({
    where: { userId, personId: person.id },
    orderBy: { updatedAt: "desc" },
    include: { person: { include: { startup: true, emailCandidates: true } } },
  });

  if (!draft) {
    const profile = profileFromUser(user);
    const matchView: MatchView = {
      id: match.id,
      score: match.score,
      connection: match.connection,
      reasons: JSON.parse(match.reasons),
      breakdown: JSON.parse(match.breakdown),
      person: toPersonView(match.person),
    };
    const content = buildDraftContent(profile, matchView.person, matchView);
    try {
      draft = await prisma.emailDraft.create({
        data: {
          userId,
          personId: person.id,
          subject: content.subject,
          body: content.body,
          connectionSentence: content.connectionSentence,
          usedSignalIds: JSON.stringify(content.usedSignalIds),
          groundedFacts: JSON.stringify(content.groundedFacts),
          status: "draft",
          model: content.model ?? "template",
        },
        include: { person: { include: { startup: true, emailCandidates: true } } },
      });
    } catch {
      // A concurrent render may have created the draft first. Use that one.
      draft = await prisma.emailDraft.findFirst({
        where: { userId, personId: person.id },
        orderBy: { updatedAt: "desc" },
        include: { person: { include: { startup: true, emailCandidates: true } } },
      });
      if (!draft) throw new Error("Draft could not be created");
    }
  }

  return { user, person, match, draft };
}
