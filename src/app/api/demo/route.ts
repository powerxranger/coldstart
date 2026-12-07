import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getDemoUser, setSessionCookie } from "@/lib/auth";
import { prisma, usesEphemeralSqlite } from "@/lib/db";
import { buildDraftContent } from "@/lib/email";
import { profileFromUser, profileToUserFields, toPersonView } from "@/lib/serialize";
import { ensureSeeded } from "@/lib/seed-data";
import type { MatchView } from "@/lib/types";

export const maxDuration = 60;

/**
 * A demo click creates a private copy of the seeded demo workspace.
 * This keeps edits and test sends from leaking between evaluators.
 */
export async function POST() {
  try {
    await ensureSeeded(prisma);
    const source = await getDemoUser();
    if (!source) {
      return NextResponse.json(
        { ok: false, error: "Demo data could not be prepared. Run npm run db:seed." },
        { status: 500 },
      );
    }

    // On a temporary Vercel deploy the SQLite snapshot lives in /tmp and can
    // differ between warm instances. A shared demo session exists in every
    // copy, so it is the only reliable session there. Postgres keeps the
    // private per-visitor clone.
    if (usesEphemeralSqlite()) {
      const response = NextResponse.json({
        ok: true,
        redirect: "/dashboard",
        user: { name: source.name, isDemo: true },
        shared: true,
      });
      return setSessionCookie(response, source.sessionKey);
    }

    const demo = await prisma.user.create({
      data: {
        sessionKey: `demo_${randomUUID()}`,
        isDemo: true,
        rawCvText: source.rawCvText,
        resumeFileName: source.resumeFileName,
        resumeData: source.resumeData,
        ...profileToUserFields(profileFromUser(source)),
      },
    });

    const sourceMatches = await prisma.match.findMany({
      where: { userId: source.id },
      orderBy: { score: "desc" },
    });
    if (sourceMatches.length) {
      await prisma.match.createMany({
        data: sourceMatches.map((match) => ({
          userId: demo.id,
          personId: match.personId,
          score: match.score,
          connection: match.connection,
          reasons: match.reasons,
          breakdown: match.breakdown,
        })),
      });
    }

    const sourceDrafts = await prisma.emailDraft.findMany({
      where: { userId: source.id },
      orderBy: { createdAt: "asc" },
      take: 3,
    });

    if (sourceDrafts.length) {
      await prisma.emailDraft.createMany({
        data: sourceDrafts.map((draft) => ({
          userId: demo.id,
          personId: draft.personId,
          subject: draft.subject,
          body: draft.body,
          connectionSentence: draft.connectionSentence,
          groundedFacts: draft.groundedFacts,
          usedSignalIds: draft.usedSignalIds,
          status: "draft",
          model: draft.model,
        })),
      });
    } else if (sourceMatches.length) {
      const profile = profileFromUser(demo);
      const top = await prisma.match.findMany({
        where: { userId: demo.id },
        orderBy: { score: "desc" },
        take: 3,
        include: {
          person: { include: { startup: true, emailCandidates: true } },
        },
      });
      for (const match of top) {
        const matchView: MatchView = {
          id: match.id,
          score: match.score,
          connection: match.connection,
          reasons: JSON.parse(match.reasons),
          breakdown: JSON.parse(match.breakdown),
          person: toPersonView(match.person),
        };
        const content = buildDraftContent(profile, matchView.person, matchView);
        await prisma.emailDraft.create({
          data: {
            userId: demo.id,
            personId: match.personId,
            subject: content.subject,
            body: content.body,
            connectionSentence: content.connectionSentence,
            usedSignalIds: JSON.stringify(content.usedSignalIds),
            groundedFacts: JSON.stringify(content.groundedFacts),
            status: "draft",
            model: "template",
          },
        });
      }
    }

    const response = NextResponse.json({
      ok: true,
      redirect: "/dashboard",
      user: { name: demo.name, isDemo: demo.isDemo },
    });
    return setSessionCookie(response, demo.sessionKey);
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: "Could not load the demo. Check the database connection.",
        detail: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}

export const dynamic = "force-dynamic";
