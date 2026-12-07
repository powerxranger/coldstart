import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { generateConnectionSentence } from "@/lib/ai";
import { prisma } from "@/lib/db";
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
    const body = (await request.json()) as { draftId?: string };
    if (!body.draftId) {
      return NextResponse.json({ ok: false, error: "Draft id required" }, { status: 400 });
    }
    const draft = await prisma.emailDraft.findFirst({
      where: { id: body.draftId, userId: user.id },
      include: { person: { include: { startup: true, emailCandidates: true } } },
    });
    if (!draft) {
      return NextResponse.json({ ok: false, error: "Draft not found" }, { status: 404 });
    }
    const match = await prisma.match.findUnique({
      where: { userId_personId: { userId: user.id, personId: draft.personId } },
    });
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
