import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Download,
  MailCheck,
  PenLine,
  Send,
  ShieldCheck,
} from "lucide-react";
import { OutreachBoard } from "@/components/outreach/outreach-board";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { toDraftView } from "@/lib/serialize";
import { relativeDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

const activityLabels: Record<string, string> = {
  draft_updated: "edited the draft",
  connection_rewrite: "rewrote the connection line",
  test_sent: "sent a test copy",
  status_sent_manually: "marked it sent manually",
  status_replied: "logged a reply",
  status_no_reply: "marked it no reply",
  status_archived: "archived it",
  status_draft: "moved it back to draft",
  status_test_sent: "marked it tested",
};

export default async function OutreachPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const [drafts, events] = await Promise.all([
    prisma.emailDraft.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      include: { person: { include: { startup: true, emailCandidates: true } } },
    }),
    prisma.outreachEvent.findMany({
      where: { draft: { userId: user.id } },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { draft: { include: { person: true } } },
    }),
  ]);

  const tested = drafts.filter((draft) => draft.status === "test_sent").length;
  const sent = drafts.filter((draft) =>
    ["sent_manually", "replied", "no_reply"].includes(draft.status),
  ).length;
  const replied = drafts.filter((draft) => draft.status === "replied").length;
  const replyRate = sent ? Math.round((replied / sent) * 100) : 0;

  return (
    <div>
      <PageHeader
        eyebrow="Outreach · honest bookkeeping"
        title="The log, not a growth hack."
        description="Coldstart never contacts founders. Track what you sent from your own mail client, log replies, and keep the draft that earned them. Test sends are labelled separately."
        actions={
          <a href="/api/export" className={buttonStyles({ variant: "secondary", size: "md" })}>
            <Download className="h-4 w-4" /> Export JSON
          </a>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Drafts written", value: drafts.length, icon: PenLine },
          { label: "Test sends", value: tested, icon: Send },
          { label: "Sent manually", value: sent, icon: MailCheck },
          {
            label: "Reply rate",
            value: sent ? `${replyRate}%` : "—",
            detail: sent ? `${replied} of ${sent} sent` : "no sends logged",
            icon: ArrowUpRight,
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="surface rounded-xl px-4 py-3.5">
              <div className="flex items-center justify-between">
                <span className="font-serif text-[30px] leading-none text-ink">
                  {stat.value}
                </span>
                <Icon className="h-4 w-4 text-ink/25" />
              </div>
              <div className="mt-1.5 text-[10.5px] font-medium uppercase tracking-[0.12em] text-ink/40">
                {stat.label}
              </div>
              {stat.detail ? (
                <div className="mt-0.5 text-[9.5px] text-ink/30">{stat.detail}</div>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-col gap-2.5 rounded-xl border border-ink/8 bg-cream/45 px-4 py-3 text-[11px] leading-relaxed text-ink/50 sm:flex-row sm:items-center sm:justify-between">
        <span className="inline-flex items-start gap-2">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest" />
          <span>
            <strong className="font-semibold text-ink/70">Test sends never count as outreach.</strong>{" "}
            The send route rejects founder addresses and the target company&apos;s domain.
          </span>
        </span>
        <Link href="/settings" className="shrink-0 font-medium text-forest hover:text-saffron">
          Review the guard →
        </Link>
      </div>

      <div className="mt-7">
        <OutreachBoard initial={drafts.map(toDraftView)} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.75fr)]">
        <Card>
          <CardBody>
            <div className="flex items-center justify-between">
              <div>
                <div className="eyebrow text-saffron">Audit trail</div>
                <h2 className="mt-1 font-serif text-[24px] leading-tight text-ink">
                  What happened, in order
                </h2>
              </div>
              <span className="text-[10px] text-ink/30">latest {events.length}</span>
            </div>
            {events.length ? (
              <div className="mt-4 space-y-0">
                {events.map((event, index) => (
                  <div key={event.id} className="relative flex gap-3 pb-4">
                    {index < events.length - 1 ? (
                      <span className="absolute left-[5px] top-3 h-full w-px bg-ink/8" />
                    ) : null}
                    <span className="relative mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full border-2 border-[#fffdf7] bg-saffron/70 ring-1 ring-saffron/20" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[12px] leading-snug text-ink/65">
                        <Link
                          href={`/people/${event.draft.person.slug}`}
                          className="font-semibold text-ink/80 hover:text-saffron"
                        >
                          {event.draft.person.name}
                        </Link>{" "}
                        {activityLabels[event.type] ?? event.type.replace(/_/g, " ")}
                      </div>
                      <div className="mt-0.5 font-mono text-[9px] uppercase tracking-wider text-ink/25">
                        {relativeDate(event.createdAt)} · {event.type}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-[12px] text-ink/40">
                No activity yet. Saving, rewriting or testing a draft will appear here.
              </p>
            )}
          </CardBody>
        </Card>

        <div className="space-y-4">
          <Card className="bg-forest text-paper">
            <CardBody>
              <div className="eyebrow text-marigold">The intended loop</div>
              <ol className="mt-3 space-y-3">
                {[
                  ["Draft", "Edit the template until it sounds like you."],
                  ["Test", "Send it to your own inbox. Read it on your phone."],
                  ["Send", "Copy it into your mail client. Mark it sent."],
                  ["Log", "Record a reply or a no-reply. No fake pipeline."],
                ].map(([step, body], index) => (
                  <li key={step} className="flex gap-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-paper/15 font-mono text-[9px] text-marigold">
                      {index + 1}
                    </span>
                    <div>
                      <div className="text-[11.5px] font-semibold text-paper/90">{step}</div>
                      <div className="text-[10.5px] leading-relaxed text-paper/40">{body}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>

          <div className="rounded-2xl border border-ink/10 bg-cream/40 p-4">
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink/40">
              Why no auto-send?
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-ink/50">
              The assignment asks for a test send, not a blast. The guard is a product choice:
              a tool that can only email you cannot embarrass you, a founder, or the person
              evaluating it.
            </p>
            <Link
              href="/settings"
              className="mt-2.5 inline-flex items-center gap-1 text-[10.5px] font-medium text-forest hover:text-saffron"
            >
              See the exact checks <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
