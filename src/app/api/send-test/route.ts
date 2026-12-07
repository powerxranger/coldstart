import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ensureDraftForPerson } from "@/lib/drafts";
import { emailToHtml } from "@/lib/email";
import { sendTestEmail, smtpConfigured } from "@/lib/smtp";

export const maxDuration = 60;

function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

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
      to?: string;
      subject?: string;
      body?: string;
    };
    if (!body.draftId && !body.personId && !body.personSlug) {
      return NextResponse.json({ ok: false, error: "Draft id required" }, { status: 400 });
    }

    let draft = body.draftId
      ? await prisma.emailDraft.findFirst({
          where: { id: body.draftId, userId: user.id },
          include: {
            person: { include: { startup: true, emailCandidates: true } },
          },
        })
      : null;

    if (!draft && (body.personSlug || body.personId)) {
      const prepared = await ensureDraftForPerson(
        user.id,
        body.personSlug ?? body.personId!,
      );
      draft = prepared.draft;
    }

    if (!draft) {
      return NextResponse.json({ ok: false, error: "Draft not found" }, { status: 404 });
    }

    // The request carries the live editor contents so a different warm instance
    // still tests exactly what the user sees, not an older seeded draft.
    if (body.subject || body.body) {
      draft = await prisma.emailDraft.update({
        where: { id: draft.id },
        data: {
          ...(body.subject ? { subject: body.subject.trim().slice(0, 240) } : {}),
          ...(body.body ? { body: body.body.trim().slice(0, 12000) } : {}),
        },
        include: {
          person: { include: { startup: true, emailCandidates: true } },
        },
      });
    }

    const to = (body.to ?? "").trim().toLowerCase();
    const testRecipient = process.env.TEST_RECIPIENT?.trim().toLowerCase() ?? "";

    if (!validEmail(to)) {
      return NextResponse.json(
        { ok: false, error: "Enter a valid email address for the test." },
        { status: 400 },
      );
    }

    // Hard guard #1: never send to a founder address, even if someone edits the request.
    const founderAddresses = (draft.person.emailCandidates ?? []).map((candidate) =>
      candidate.address.toLowerCase(),
    );
    if (founderAddresses.includes(to)) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Blocked: this is a guessed founder address. Test sends are only allowed to your own inbox.",
        },
        { status: 403 },
      );
    }

    // Hard guard #2: block the company's own domain outright.
    const domain = to.split("@")[1];
    if (domain === draft.person.startup.domain.toLowerCase()) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Blocked: that address belongs to the target company. Coldstart only sends tests to you.",
        },
        { status: 403 },
      );
    }

    // Hard guard #3: when a test recipient is configured, it is an allowlist of one.
    if (testRecipient && to !== testRecipient) {
      return NextResponse.json(
        {
          ok: false,
          error: `Test sends are locked to ${testRecipient}. Change TEST_RECIPIENT in your environment to use another inbox.`,
        },
        { status: 403 },
      );
    }

    if (smtpConfigured() && !testRecipient) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "SMTP is configured but TEST_RECIPIENT is empty. Set TEST_RECIPIENT before enabling real sending.",
        },
        { status: 400 },
      );
    }

    const subject = draft.subject.startsWith("[TEST]")
      ? draft.subject
      : `[TEST] ${draft.subject}`;

    const attachment =
      user.resumeData && user.resumeFileName
        ? {
            filename: user.resumeFileName,
            content: Buffer.from(user.resumeData, "base64"),
          }
        : undefined;

    let result;
    try {
      result = await sendTestEmail({
        to,
        subject,
        text: draft.body,
        html: emailToHtml(draft.body),
        attachment,
      });
    } catch (error) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "The mail transport rejected the message. Check your SMTP settings, or clear them to use the sandbox.",
          detail: error instanceof Error ? error.message : "Unknown error",
        },
        { status: 502 },
      );
    }

    const updated = await prisma.emailDraft.update({
      where: { id: draft.id },
      data: {
        status: "test_sent",
        testRecipient: to,
        testPreviewUrl: result.previewUrl,
        intendedRecipient: `${draft.person.name} · ${draft.person.startup.name}`,
      },
    });

    await prisma.outreachEvent.create({
      data: {
        draftId: draft.id,
        type: "test_sent",
        meta: JSON.stringify({
          to,
          mode: result.mode,
          transport: result.transport,
          messageId: result.messageId,
          previewUrl: result.previewUrl,
          intendedRecipient: updated.intendedRecipient,
          attachment: attachment?.filename ?? null,
        }),
      },
    });

    return NextResponse.json({
      ok: true,
      mode: result.mode,
      transport: result.transport,
      previewUrl: result.previewUrl,
      messageId: result.messageId,
      to,
      subject,
      attachment: attachment?.filename ?? null,
      note:
        result.mode === "sandbox"
          ? "This went to an Ethereal test inbox. Open the preview link to inspect it; nothing reached a real inbox."
          : result.mode === "outbox"
            ? "No network transport was available, so a local preview was saved. Nothing left this machine."
            : "Test email sent to your configured inbox.",
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: "Could not complete the test send.",
        detail: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}

export const dynamic = "force-dynamic";
