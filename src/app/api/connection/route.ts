import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { generateConnectionSentence } from "@/lib/ai";
import { prisma } from "@/lib/db";
import { ensureDraftForPerson } from "@/lib/drafts";
import { replaceConnection } from "@/lib/email";
import { profileFromUser, toPersonView } from "@/lib/serialize";
import { parseJson } from "@/lib/utils";
import type { MatchReason } from "@/lib/types";

export const maxDuration = 60;

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "No session" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      draftId?: string;
      personId?: string;
      personSlug?: string;
      subject?: string;
      body?: string;
    };
    if (!body.draftId && !body.personId && !body.personSlug) {
      return NextResponse.json({ ok: false, error: "Draft id required" }, { status: 400 });
    }

    let draft = body.draftId
      ? await prisma.emailDraft.findFirst({
          where: { id: body.draftId, userId: user.id },
          include: { person: { include: { startup: true, emailCandidates: true } } },
        })
      : null;
    let match: { reasons: string; connection: string } | null = null;

    if (!draft && (body.personSlug || body.personId)) {
      const prepared = await ensureDraftForPerson(
        user.id,
        body.personSlug ?? body.personId!,
      );
      draft = prepared.draft;
      match = prepared.match;
    }

    if (!draft) {
      return NextResponse.json({ ok: false, error: "Draft not found" }, { status: 404 });
    }

    // Keep the local instance's copy in sync with what the user currently sees.
    if (body.subject || body.body) {
      draft = await prisma.emailDraft.update({
        where: { id: draft.id },
        data: {
          ...(body.subject ? { subject: body.subject.trim().slice(0, 240) } : {}),
          ...(body.body ? { body: body.body.trim().slice(0, 12000) } : {}),
        },
        include: { person: { include: { startup: true, emailCandidates: true } } },
      });
    }

    if (!match) {
      match = await prisma.match.findUnique({
        where: { userId_personId: { userId: user.id, personId: draft.personId } },
      });
    }
    if (!match) {
      return NextResponse.json({ ok: false, error: "Match not found" }, { status: 404 });
    }

    const reasons = parseJson<MatchReason[]>(match.reasons, []);
    const basis = reasons.map((reason) => `${reason.label}: ${reason.detail}`).join(" ");
    const fallback = draft.connectionSentence ?? match.connection;
    const result = await generateConnectionSentence({
      profile: profileFromUser(user),
      person: toPersonView(draft.person),
      fallback,
      basis,
    });
    const newBody = replaceConnection(draft.body, fallback, result.sentence);

    const updated = await prisma.emailDraft.update({
      where: { id: draft.id },
      data: {
        connectionSentence: result.sentence,
        body: newBody,
        model: result.model,
      },
    });
    await prisma.outreachEvent.create({
      data: {
        draftId: draft.id,
        type: "connection_rewrite",
        meta: JSON.stringify({ model: result.model, status: result.status }),
      },
    });

    return NextResponse.json({
      ok: true,
      sentence: result.sentence,
      body: updated.body,
      model: result.model,
      status: result.status,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: "Could not rewrite the connection sentence.",
        detail: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}

export const dynamic = "force-dynamic";
