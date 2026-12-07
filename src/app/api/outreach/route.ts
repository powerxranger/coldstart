import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

const STATUSES = new Set([
  "draft",
  "test_sent",
  "sent_manually",
  "replied",
  "no_reply",
  "archived",
]);

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "No session" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { draftId?: string; status?: string };
    if (!body.draftId || !body.status || !STATUSES.has(body.status)) {
      return NextResponse.json(
        { ok: false, error: "A valid draft id and status are required." },
        { status: 400 },
      );
    }
    const draft = await prisma.emailDraft.findFirst({
      where: { id: body.draftId, userId: user.id },
    });
    if (!draft) {
      return NextResponse.json({ ok: false, error: "Draft not found" }, { status: 404 });
    }
    const updated = await prisma.emailDraft.update({
      where: { id: draft.id },
      data: { status: body.status },
    });
    await prisma.outreachEvent.create({
      data: {
        draftId: draft.id,
        type: `status_${body.status}`,
        meta: JSON.stringify({ previous: draft.status, next: body.status }),
      },
    });
    return NextResponse.json({ ok: true, status: updated.status });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: "Could not update the outreach status.",
        detail: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}

export const dynamic = "force-dynamic";
