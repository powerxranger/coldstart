import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  FileText,
  Mail,
  PenLine,
  Send,
  Sparkles,
  Users,
} from "lucide-react";
import { MatchCard } from "@/components/match-card";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { getSessionUser } from "@/lib/auth";
import { prisma, usesEphemeralSqlite } from "@/lib/db";
import { profileCompleteness } from "@/lib/profile";
import { profileFromUser, toMatchView } from "@/lib/serialize";
import {
  formatDate,
  firstName,
  outreachStatusLabel,
  outreachStatusTone,
  relativeDate,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

const activityLabels: Record<string, string> = {
  draft_updated: "edited a draft",
  connection_rewrite: "rewrote a connection line",
  test_sent: "sent a test email",
  status_sent_manually: "marked an email as sent",
  status_replied: "logged a reply",
  status_no_reply: "moved an email to no reply",
  status_archived: "archived an email",
};

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) return null;
  const sharedDemo = usesEphemeralSqlite();

  const [matches, drafts, events, startupCount, peopleCount] = await Promise.all([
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
      take: 6,
      include: { draft: { include: { person: true } } },
    }),
    prisma.startup.count(),
    prisma.person.count(),
  ]);

  const profile = profileFromUser(user);
  const completeness = profileCompleteness(profile);
  const matchViews = matches.map(toMatchView);
  const featured = matchViews[0];
  const rest = matchViews.slice(1, 5);
  const strong = matches.filter((match) => match.score >= 85).length;
  const tested = drafts.filter((draft) => draft.status === "test_sent").length;
  const replies = drafts.filter((draft) => draft.status === "replied").length;
  const hasProfile = Boolean(profile.name);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  if (!hasProfile) {
    return (
      <div>
        <PageHeader
          eyebrow="Your workspace"
          title="Start with one honest email."
          description="Coldstart needs a few facts about you before it can find founders who are actually relevant. Upload a CV or fill the profile by hand; the ranker runs instantly."
          actions={
            <Link href="/profile" className={buttonStyles({ size: "md" })}>
              Add your CV <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />

        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              icon: FileText,
              title: "1. Add your proof",
              body: "A CV, a project, a school, a city. The specifics are what make a cold email feel warm.",
            },
            {
              icon: Users,
              title: "2. Audit the ranking",
              body: "Every founder comes with the exact reasons they surfaced. No black box, no lead score.",
            },
            {
              icon: PenLine,
              title: "3. Keep the last word",
              body: "The email is editable. AI touches one connection sentence, never the whole message.",
            },
          ].map((step) => {
            const Icon = step.icon;
            return (
              <Card key={step.title} className="p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest/8 text-forest">
                  <Icon className="h-[18px] w-[18px]" />
                </div>
                <h3 className="mt-5 font-serif text-xl text-ink">{step.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-ink/55">{step.body}</p>
              </Card>
            );
          })}
        </div>

        <EmptyState
          className="mt-6"
          icon={<Sparkles className="h-5 w-5" />}
          title="The graph is already seeded"
          description={`${startupCount} Indian startups and ${peopleCount} founders are waiting. Your profile is the only missing input.`}
          action={
            <Link href="/profile" className={buttonStyles({})}>
              Build your profile <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow={`${greeting}, ${firstName(profile.name)} · ${formatDate(new Date())}`}
        title="Four founders worth your next hour."
        description={
          matches.length
            ? `Ranked from ${startupCount} Indian startups. Every score below is explained by the signals you can see, not a hidden model.`
            : "Your profile is saved. Add a little more detail to unlock ranked matches."
        }
        actions={
          <>
            <Link
              href="/people"
              className={buttonStyles({ variant: "secondary", size: "md" })}
            >
              All matches
            </Link>
            <Link href="/profile" className={buttonStyles({ size: "md" })}>
              Update profile <ArrowUpRight className="h-4 w-4" />
            </Link>
          </>
        }
      />

      {user.isDemo ? (
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-marigold/40 bg-marigold/15 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#8a5b0c]" />
            <p className="text-[12.5px] leading-relaxed text-ink/70">
              <span className="font-semibold text-ink">Demo workspace.</span>{" "}
              {sharedDemo
                ? "This temporary deployment shares one SQLite snapshot, so edits can be seen by other visitors. The Neon-backed build clones a private copy per visitor."
                : "This is a private copy of Krish's profile, so you can edit, rewrite and test-send without affecting anyone else."}
            </p>
          </div>
          <Link
            href="/profile"
            className="shrink-0 text-[12px] font-semibold text-[#8a5b0c] hover:text-ink"
          >
            Make it yours →
          </Link>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Ranked founders", value: matches.length, icon: Users },
          { label: "Strong fits (85+)", value: strong, icon: Sparkles },
          { label: "Drafts written", value: drafts.length, icon: PenLine },
          { label: "Test emails sent", value: tested, icon: Send },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="surface rounded-xl px-4 py-3.5">
              <div className="flex items-center justify-between">
                <span className="font-serif text-[32px] leading-none text-ink">
                  {stat.value}
                </span>
                <Icon className="h-4 w-4 text-ink/25" />
              </div>
              <div className="mt-1.5 text-[10.5px] font-medium uppercase tracking-[0.12em] text-ink/40">
                {stat.label}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,0.85fr)]">
        <div className="min-w-0 space-y-6">
          {featured ? (
            <section>
              <div className="mb-3 flex items-end justify-between">
                <div>
                  <div className="eyebrow text-saffron">Top of the graph</div>
                  <h2 className="mt-1 font-serif text-[26px] leading-tight text-ink">
                    Start here
                  </h2>
                </div>
                <span className="hidden text-[11px] text-ink/40 sm:block">
                  score = weighted public signals
                </span>
              </div>
              <MatchCard match={featured} featured />
            </section>
          ) : (
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="No matches yet"
              description="Add education, skills or interests to your profile and Coldstart will rank the founder graph against you."
              action={
                <Link href="/profile" className={buttonStyles({})}>
                  Complete profile <ArrowRight className="h-4 w-4" />
                </Link>
              }
            />
          )}

          {rest.length ? (
            <section>
              <div className="mb-3 flex items-end justify-between">
                <div>
                  <div className="eyebrow text-saffron">Next best fits</div>
                  <h2 className="mt-1 font-serif text-[26px] leading-tight text-ink">
                    Also worth a look
                  </h2>
                </div>
                <Link
                  href="/people"
                  className="text-[11.5px] font-medium text-forest hover:text-saffron"
                >
                  See all {matches.length} →
                </Link>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {rest.map((match) => (
                  <MatchCard key={match.id} match={match} />
                ))}
              </div>
            </section>
          ) : null}

          <section>
            <div className="mb-3 flex items-end justify-between">
              <div>
                <div className="eyebrow text-saffron">In progress</div>
                <h2 className="mt-1 font-serif text-[26px] leading-tight text-ink">
                  Recent drafts
                </h2>
              </div>
              <Link
                href="/outreach"
                className="text-[11.5px] font-medium text-forest hover:text-saffron"
              >
                Open outreach →
              </Link>
            </div>
            <Card className="overflow-hidden">
              {drafts.length ? (
                <div className="divide-y divide-ink/8">
                  {drafts.slice(0, 5).map((draft) => (
                    <div
                      key={draft.id}
                      className="flex flex-wrap items-center gap-3 px-4 py-3.5 transition-colors hover:bg-ink/[0.02] sm:flex-nowrap"
                    >
                      <Avatar name={draft.person.name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13.5px] font-semibold text-ink">
                          {draft.person.name}
                        </div>
                        <div className="truncate text-[11px] text-ink/45">
                          {draft.subject}
                        </div>
                      </div>
                      <Badge variant={outreachStatusTone(draft.status)}>
                        {outreachStatusLabel(draft.status)}
                      </Badge>
                      <span className="hidden w-20 text-right text-[10.5px] text-ink/35 sm:block">
                        {relativeDate(draft.updatedAt)}
                      </span>
                      <Link
                        href={`/people/${draft.person.slug}/compose`}
                        className="inline-flex items-center gap-1 rounded-lg border border-ink/12 px-2.5 py-1.5 text-[11px] font-medium text-ink/65 transition-colors hover:border-forest/30 hover:text-forest"
                      >
                        Edit <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="px-5 py-10 text-center">
                  <Mail className="mx-auto h-6 w-6 text-ink/20" />
                  <p className="mt-3 text-[13px] text-ink/50">
                    No drafts yet. Open a founder profile and write the first one.
                  </p>
                </div>
              )}
            </Card>
          </section>
        </div>

        <aside className="space-y-5">
          <Card>
            <CardBody>
              <div className="flex items-center justify-between">
                <div>
                  <div className="eyebrow text-saffron">Profile strength</div>
                  <div className="mt-1 font-serif text-[30px] leading-none text-ink">
                    {completeness.percent}%
                  </div>
                </div>
                <Link
                  href="/profile"
                  className="rounded-lg border border-ink/12 px-2.5 py-1.5 text-[11px] font-medium text-ink/60 hover:border-forest/30 hover:text-forest"
                >
                  Edit
                </Link>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/8">
                <div
                  className="h-full rounded-full bg-forest transition-all"
                  style={{ width: `${completeness.percent}%` }}
                />
              </div>
              <div className="mt-4 space-y-2">
                {completeness.checks.slice(0, 6).map((check) => (
                  <div key={check.key} className="flex items-start gap-2">
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                        check.done
                          ? "border-forest/25 bg-forest/10 text-forest"
                          : "border-ink/15 text-transparent"
                      }`}
                    >
                      <Check className="h-2.5 w-2.5" strokeWidth={3} />
                    </span>
                    <span
                      className={`text-[11.5px] leading-snug ${
                        check.done ? "text-ink/45 line-through" : "text-ink/65"
                      }`}
                    >
                      {check.label}
                    </span>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <div className="eyebrow text-saffron">Your angle</div>
              <p className="mt-2 text-[13px] font-semibold leading-snug text-ink">
                {profile.headline || "Add a headline"}
              </p>
              <p className="mt-2 line-clamp-4 text-[12px] leading-relaxed text-ink/50">
                {profile.summary || "Your summary gives the email its proof point."}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {profile.interests.slice(0, 4).map((interest) => (
                  <span
                    key={interest}
                    className="rounded-full border border-ink/10 bg-ink/[0.025] px-2 py-0.5 text-[10px] text-ink/50"
                  >
                    {interest}
                  </span>
                ))}
              </div>
              <div className="mt-4 border-t border-ink/8 pt-3 text-[10.5px] text-ink/40">
                {profile.schools[0] ?? "No school yet"} · {profile.location || "Location missing"}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <div className="eyebrow text-saffron">How ranking works</div>
              <div className="mt-3 space-y-2.5">
                {[
                  ["Same campus", "30"],
                  ["Sector + interests", "14"],
                  ["Skills + projects", "12"],
                  ["Hometown", "8"],
                  ["City + language", "8"],
                ].map(([label, weight]) => (
                  <div key={label}>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-ink/60">{label}</span>
                      <span className="font-mono text-ink/35">+{weight}</span>
                    </div>
                    <div className="mt-1 h-1 overflow-hidden rounded-full bg-ink/6">
                      <div
                        className="h-full rounded-full bg-saffron/60"
                        style={{ width: `${(Number(weight) / 30) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[10.5px] leading-relaxed text-ink/40">
                Rare ties carry the most weight. A shared campus beats a shared opinion,
                because you can prove it in one sentence.
              </p>
            </CardBody>
          </Card>

          <Card className="overflow-hidden bg-forest text-paper">
            <CardBody>
              <div className="eyebrow text-marigold">Graph snapshot</div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div>
                  <div className="font-serif text-[28px] leading-none">{startupCount}</div>
                  <div className="text-[9.5px] uppercase tracking-wider text-paper/35">
                    startups
                  </div>
                </div>
                <div>
                  <div className="font-serif text-[28px] leading-none">{peopleCount}</div>
                  <div className="text-[9.5px] uppercase tracking-wider text-paper/35">
                    founders
                  </div>
                </div>
                <div>
                  <div className="font-serif text-[28px] leading-none">{replies}</div>
                  <div className="text-[9.5px] uppercase tracking-wider text-paper/35">
                    replies
                  </div>
                </div>
                <div>
                  <div className="font-serif text-[28px] leading-none">0</div>
                  <div className="text-[9.5px] uppercase tracking-wider text-paper/35">
                    founders emailed
                  </div>
                </div>
              </div>
              <Link
                href="/data-health"
                className="mt-4 inline-flex items-center gap-1 text-[11px] font-medium text-marigold hover:text-paper"
              >
                Inspect the data <ArrowUpRight className="h-3 w-3" />
              </Link>
            </CardBody>
          </Card>

          {events.length ? (
            <Card>
              <CardBody>
                <div className="eyebrow text-saffron">Recent activity</div>
                <div className="mt-3 space-y-3">
                  {events.slice(0, 5).map((event) => (
                    <div key={event.id} className="flex gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-saffron/60" />
                      <div className="text-[11px] leading-snug text-ink/55">
                        <span className="font-semibold text-ink/75">
                          {event.draft.person.name}
                        </span>{" "}
                        {activityLabels[event.type] ?? event.type.replace(/_/g, " ")}
                        <div className="mt-0.5 text-[9.5px] text-ink/30">
                          {relativeDate(event.createdAt)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
