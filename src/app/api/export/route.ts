import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { profileFromUser, toDraftView, toMatchView } from "@/lib/serialize";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "No session" }, { status: 401 });
  }

  const [matches, drafts, events] = await Promise.all([
    prisma.match.findMany({
      where: { userId: user.id },
      orderBy: { score: "desc" },
      include: { person: { include: { startup: true, emailCandidates: true } } },
    }),
    prisma.emailDraft.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      include: { person: { include: { startup: true, emailCandidates: true } } },
    }),
    prisma.outreachEvent.findMany({
      where: { draft: { userId: user.id } },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    profile: profileFromUser(user),
    matches: matches.map(toMatchView),
    drafts: drafts.map(toDraftView),
    events: events.map((event) => ({
      id: event.id,
      draftId: event.draftId,
      type: event.type,
      meta: event.meta,
      createdAt: event.createdAt.toISOString(),
    })),
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": 'attachment; filename="coldstart-export.json"',
    },
  });
}

export const dynamic = "force-dynamic";
