import type { PrismaClient } from "@prisma/client";
import fintech from "../../data/startups-01-fintech.json";
import consumer from "../../data/startups-02-consumer.json";
import saas from "../../data/startups-03-saas-ai.json";
import health from "../../data/startups-04-health-edtech.json";
import logistics from "../../data/startups-05-logistics-mobility.json";
import travel from "../../data/startups-06-travel-gaming-d2c.json";
import additional from "../../data/startups-07-additional.json";
import { DEMO_SESSION_KEY, demoProfile } from "./demo-profile";
import { buildDraftContent } from "./email";
import { computeMatch } from "./matching";
import { profileToUserFields, toPersonView } from "./serialize";
import { generateCandidates } from "./verification";
import type { MatchView } from "./types";
import { slugify } from "./utils";

type RawPerson = {
  name: string;
  role: string;
  bio?: string;
  education?: string[];
  priorCompanies?: string[];
  skills?: string[];
  interests?: string[];
  languages?: string[];
  hometown?: string;
  sourceUrl?: string;
};

type RawStartup = {
  slug: string;
  name: string;
  domain: string;
  sector: string;
  subSector?: string;
  stage: string;
  city: string;
  foundedYear?: number;
  employeeRange?: string;
  description: string;
  tags?: string[];
  website: string;
  careersUrl?: string;
  sourceUrl: string;
  sourceName: string;
  people: RawPerson[];
};

export const rawStartups: RawStartup[] = [
  ...(fintech.startups as RawStartup[]),
  ...(consumer.startups as RawStartup[]),
  ...(saas.startups as RawStartup[]),
  ...(health.startups as RawStartup[]),
  ...(logistics.startups as RawStartup[]),
  ...(travel.startups as RawStartup[]),
  ...(additional.startups as RawStartup[]),
];

const VERIFIED_AT = new Date("2026-12-06T00:00:00.000Z");

async function clearDatabase(prisma: PrismaClient) {
  await prisma.outreachEvent.deleteMany();
  await prisma.emailDraft.deleteMany();
  await prisma.match.deleteMany();
  await prisma.emailCandidate.deleteMany();
  await prisma.person.deleteMany();
  await prisma.startup.deleteMany();
  await prisma.aiRun.deleteMany();
  await prisma.user.deleteMany();
}

export async function seedDatabase(
  prisma: PrismaClient,
  options: { reset?: boolean; verbose?: boolean } = {},
) {
  const { reset = false, verbose = false } = options;
  if (reset) {
    await clearDatabase(prisma);
    if (verbose) console.log("Cleared existing Coldstart data.");
  }

  const existing = await prisma.startup.count();
  if (existing > 0 && !reset) {
    if (verbose) console.log(`Dataset already seeded (${existing} startups).`);
    return { seeded: false };
  }

  for (const startup of rawStartups) {
    await prisma.startup.create({
      data: {
        slug: startup.slug,
        name: startup.name,
        domain: startup.domain,
        sector: startup.sector,
        subSector: startup.subSector ?? null,
        stage: startup.stage,
        city: startup.city,
        foundedYear: startup.foundedYear ?? null,
        employeeRange: startup.employeeRange ?? null,
        description: startup.description,
        tags: JSON.stringify(startup.tags ?? []),
        website: startup.website,
        careersUrl: startup.careersUrl ?? null,
        sourceUrl: startup.sourceUrl,
        sourceName: startup.sourceName,
        lastVerifiedAt: VERIFIED_AT,
        people: {
          create: startup.people.map((person) => ({
            slug: slugify(`${person.name}-${startup.slug}`),
            name: person.name,
            role: person.role,
            bio: person.bio ?? null,
            education: JSON.stringify(person.education ?? []),
            priorCompanies: JSON.stringify(person.priorCompanies ?? []),
            skills: JSON.stringify(person.skills ?? []),
            interests: JSON.stringify(person.interests ?? []),
            languages: JSON.stringify(person.languages ?? []),
            hometown: person.hometown ?? null,
            sourceUrl: person.sourceUrl ?? startup.sourceUrl,
            lastVerifiedAt: VERIFIED_AT,
          })),
        },
      },
    });
  }

  const people = await prisma.person.findMany({ include: { startup: true } });
  const candidateRows = people.flatMap((person) =>
    generateCandidates(person.name, person.startup.domain)
      .slice(0, 3)
      .map((candidate) => ({
        personId: person.id,
        address: candidate.address,
        pattern: candidate.pattern,
        status: "guessed",
        confidence: candidate.confidence,
      })),
  );
  if (candidateRows.length) {
    await prisma.emailCandidate.createMany({ data: candidateRows });
  }

  const demo = await ensureDemoUser(prisma);
  if (verbose) {
    console.log(
      `Seeded ${rawStartups.length} startups, ${people.length} people, ${candidateRows.length} email candidates.`,
    );
  }
  return { seeded: true, demo };
}

export async function ensureDemoUser(prisma: PrismaClient) {
  const existing = await prisma.user.findUnique({
    where: { sessionKey: DEMO_SESSION_KEY },
  });
  if (existing) {
    await ensureDemoDrafts(prisma, existing);
    return existing;
  }

  const user = await prisma.user.create({
    data: {
      sessionKey: DEMO_SESSION_KEY,
      isDemo: true,
      rawCvText: "Demo profile built from Krish Aggarwal's CV.",
      ...profileToUserFields(demoProfile),
    },
  });

  const people = await prisma.person.findMany({
    include: { startup: true, emailCandidates: true },
  });
  const scored = people
    .map((person) => {
      const personView = toPersonView(person);
      const match = computeMatch(demoProfile, personView);
      return { person, personView, match };
    })
    .sort((a, b) => b.match.score - a.match.score);

  for (const item of scored) {
    await prisma.match.create({
      data: {
        userId: user.id,
        personId: item.person.id,
        score: item.match.score,
        connection: item.match.connection,
        reasons: JSON.stringify(item.match.reasons),
        breakdown: JSON.stringify(item.match.breakdown),
      },
    });
  }

  await ensureDemoDrafts(prisma, user);
  return user;
}

/**
 * The temporary Vercel demo runs on a per-instance SQLite copy. A draft created
 * on demand exists only on the instance that rendered the page, so a save or
 * rewrite routed to another warm instance used to return 404. Seeding every
 * founder's draft keeps the demo stable across instances.
 */
async function ensureDemoDrafts(prisma: PrismaClient, user: { id: string }) {
  const [matches, existingDrafts] = await Promise.all([
    prisma.match.findMany({
      where: { userId: user.id },
      orderBy: { score: "desc" },
      include: { person: { include: { startup: true, emailCandidates: true } } },
    }),
    prisma.emailDraft.findMany({
      where: { userId: user.id },
      select: { personId: true },
    }),
  ]);

  const covered = new Set(existingDrafts.map((draft) => draft.personId));

  for (const match of matches) {
    if (covered.has(match.personId)) continue;
    const matchView: MatchView = {
      id: match.id,
      score: match.score,
      connection: match.connection,
      reasons: JSON.parse(match.reasons),
      breakdown: JSON.parse(match.breakdown),
      person: toPersonView(match.person),
    };
    const draft = buildDraftContent(demoProfile, matchView.person, matchView);
    await prisma.emailDraft.create({
      data: {
        userId: user.id,
        personId: match.personId,
        subject: draft.subject,
        body: draft.body,
        connectionSentence: draft.connectionSentence,
        usedSignalIds: JSON.stringify(draft.usedSignalIds),
        groundedFacts: JSON.stringify(draft.groundedFacts),
        status: "draft",
        model: "template",
      },
    });
  }
}

let seedLock: Promise<unknown> | null = null;

export async function ensureSeeded(prisma: PrismaClient) {
  const count = await prisma.startup.count();
  if (count === 0) {
    if (!seedLock) {
      seedLock = seedDatabase(prisma, { verbose: true }).finally(() => {
        seedLock = null;
      });
    }
    await seedLock;
    return true;
  }
  await ensureDemoUser(prisma);
  return false;
}
