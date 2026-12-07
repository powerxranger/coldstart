import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ensureDraftForPerson } from "@/lib/drafts";
import { toDraftView } from "@/lib/serialize";
import type { GroundedFact } from "@/lib/types";
import { parseJson } from "@/lib/utils";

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
      connectionSentence?: string;
    };
    if (!body.draftId && !body.personId && !body.personSlug) {
      return NextResponse.json(
        { ok: false, error: "A draft or person id is required." },
        { status: 400 },
      );
    }

    let existing = body.draftId
      ? await prisma.emailDraft.findFirst({
          where: { id: body.draftId, userId: user.id },
          include: { person: { include: { startup: true, emailCandidates: true } } },
        })
      : body.personId
        ? await prisma.emailDraft.findFirst({
            where: { userId: user.id, personId: body.personId },
            orderBy: { updatedAt: "desc" },
            include: { person: { include: { startup: true, emailCandidates: true } } },
          })
        : null;

    // A temporary Vercel instance may not have the draft that another warm
    // instance rendered. Recreate it from the person reference instead of 404.
    if (!existing && (body.personSlug || body.personId)) {
      const prepared = await ensureDraftForPerson(
        user.id,
        body.personSlug ?? body.personId!,
      );
      existing = prepared.draft;
    }

    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "Draft not found. Open the person and generate it first." },
        { status: 404 },
      );
    }

    const subject = (body.subject ?? existing.subject).trim().slice(0, 240);
    const text = (body.body ?? existing.body).trim().slice(0, 12000);
    const connection = (body.connectionSentence ?? existing.connectionSentence ?? "")
      .trim()
      .slice(0, 500);
    if (!subject || !text) {
      return NextResponse.json(
        { ok: false, error: "Subject and body cannot be empty." },
        { status: 400 },
      );
    }

    const facts = parseJson<GroundedFact[]>(existing.groundedFacts, []).map((fact) =>
      fact.label === "Connection" ? { ...fact, value: connection } : fact,
    );

    const updated = await prisma.emailDraft.update({
      where: { id: existing.id },
      data: {
        subject,
        body: text,
        connectionSentence: connection,
        groundedFacts: JSON.stringify(facts),
        editedByUser: true,
        status: existing.status === "draft" ? "draft" : existing.status,
      },
      include: { person: { include: { startup: true, emailCandidates: true } } },
    });

    await prisma.outreachEvent.create({
      data: {
        draftId: updated.id,
        type: "draft_updated",
        meta: JSON.stringify({ editedByUser: true }),
      },
    });

    return NextResponse.json({ ok: true, draft: toDraftView(updated) });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: "Could not save the draft.",
        detail: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}

export function PATCH(request: Request) {
  return POST(request);
}

export async function PUT(request: Request) {
  return POST(request);
}

export const dynamic = "force-dynamic";
