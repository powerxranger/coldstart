import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarClock,
  Check,
  Database,
  ExternalLink,
  GraduationCap,
  Languages,
  Link2,
  MapPin,
  MessageSquareQuote,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { EmailCandidatePanel } from "@/components/people/email-candidate-panel";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { ScoreDial } from "@/components/ui/score-dial";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { computeMatch } from "@/lib/matching";
import { profileFromUser, toMatchView, toPersonView } from "@/lib/serialize";
import { formatDate, scoreLabel, titleCase } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const person = await prisma.person.findUnique({
    where: { slug },
    include: { startup: true },
  });
  if (!person) return { title: "Founder not found" };
  return {
    title: `${person.name} · ${person.startup.name}`,
    description: `${person.role} at ${person.startup.name}. See the signals, the email guess and a grounded draft.`,
  };
}

const breakdownLabels: Record<string, string> = {
  campus: "Same campus",
  company: "Shared company",
  sector: "Sector / focus",
  skills: "Skills overlap",
  hometown: "Hometown",
  city: "Target city",
  language: "Shared language",
  role: "Decision-maker",
  stage: "Stage fit",
  adjacency: "Text adjacency",
};

const reasonIcons: Record<string, string> = {
  campus: "01",
  company: "02",
  sector: "03",
  skills: "04",
  hometown: "05",
  city: "06",
  language: "07",
  role: "08",
  stage: "09",
  adjacency: "10",
};

export default async function PersonPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const user = await getSessionUser();
  if (!user) return null;
  const { slug } = await params;

  const person = await prisma.person.findUnique({
    where: { slug },
    include: { startup: true, emailCandidates: true },
  });
  if (!person) notFound();

  const match = await prisma.match.findUnique({
    where: { userId_personId: { userId: user.id, personId: person.id } },
    include: { person: { include: { startup: true, emailCandidates: true } } },
  });

  const personView = toPersonView(person);
  const ephemeral = match
    ? null
    : computeMatch(profileFromUser(user), personView);
  const matchView = match
    ? toMatchView(match)
    : {
        id: "",
        score: ephemeral?.score ?? 0,
        connection: ephemeral?.connection ?? "",
        reasons: ephemeral?.reasons ?? [],
        breakdown: ephemeral?.breakdown ?? {},
        person: personView,
      };

  const breakdown = Object.entries(matchView.breakdown)
    .filter(([, value]) => value > 0)
    .sort((a, b) => b[1] - a[1]);
  const maxBreakdown = Math.max(30, ...breakdown.map(([, value]) => value));
  const topReasons = matchView.reasons;
  const providerAvailable = Boolean(process.env.MILLIONVERIFIER_API_KEY?.trim());

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/people"
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink/50 transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> All matches
        </Link>
        <div className="flex items-center gap-1.5 text-[10.5px] text-ink/35">
          <Database className="h-3 w-3" />
          Person record last checked {formatDate(person.lastVerifiedAt)}
        </div>
      </div>

      <div className="surface-strong relative overflow-hidden rounded-3xl p-5 sm:p-7">
        <div className="pointer-events-none absolute right-0 top-0 h-48 w-48 rounded-full bg-marigold/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <Avatar name={person.name} size="xl" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="display text-[38px] leading-none text-ink sm:text-[46px]">
                  {person.name}
                </h1>
                {matchView.score >= 85 ? (
                  <Badge variant="saffron">Top tier</Badge>
                ) : matchView.score >= 75 ? (
                  <Badge variant="sage">Strong</Badge>
                ) : null}
              </div>
              <p className="mt-2 text-[14px] text-ink/65">
                {person.role} ·{" "}
                <a
                  href={person.startup.website}
                  target="_blank"
                  rel="noreferrer"
                  className="link-underline font-medium text-ink/80"
                >
                  {person.startup.name}
                </a>
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] text-ink/45">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> {person.startup.city}, India
                </span>
                <span className="inline-flex items-center gap-1">
                  <Building2 className="h-3.5 w-3.5" /> {person.startup.stage} ·{" "}
                  {person.startup.sector}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Languages className="h-3.5 w-3.5" />{" "}
                  {personView.languages.join(", ") || "Language unknown"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {person.linkedinUrl ? (
              <a
                href={person.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className={buttonStyles({ variant: "secondary", size: "sm" })}
              >
                LinkedIn <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            ) : null}
            <Link
              href={`/people/${person.slug}/compose`}
              className={buttonStyles({ size: "sm" })}
            >
              Write the email <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="relative mt-6 flex flex-wrap items-center gap-2 border-t border-ink/8 pt-4">
          {topReasons.map((reason, index) => (
            <Badge key={`${reason.kind}-${index}`} variant="outline" className="bg-[#fffdf7]">
              <Check className="h-2.5 w-2.5 text-forest" /> {reason.label}
            </Badge>
          ))}
          {!topReasons.length ? (
            <span className="text-[11px] text-ink/40">
              No strong overlap yet. Add more to your profile to sharpen this.
            </span>
          ) : null}
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,0.9fr)]">
        <div className="min-w-0 space-y-6">
          <section className="grain relative overflow-hidden rounded-2xl bg-forest p-5 text-paper sm:p-6">
            <div className="pointer-events-none absolute inset-0 dot-grid opacity-[0.12]" />
            <div className="relative z-10">
              <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-marigold">
                <MessageSquareQuote className="h-3.5 w-3.5" /> The one grounded line
              </div>
              <p className="mt-3 font-serif text-[24px] leading-[1.28] text-paper/95 sm:text-[28px]">
                “{matchView.connection}”
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {topReasons.map((reason, index) => (
                  <span
                    key={`${reason.kind}-${index}`}
                    className="rounded-full border border-paper/12 px-2.5 py-1 text-[10px] text-paper/55"
                  >
                    {reason.label} +{reason.weight.toFixed(reason.weight % 1 ? 1 : 0)}
                  </span>
                ))}
              </div>
            </div>
          </section>

          <section>
            <div className="mb-3 flex items-end justify-between">
              <div>
                <div className="eyebrow text-saffron">The reasoning</div>
                <h2 className="mt-1 font-serif text-[26px] leading-tight text-ink">
                  Why this founder surfaced
                </h2>
              </div>
              <span className="text-[10.5px] text-ink/35">{matchView.score} / 100</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {topReasons.map((reason, index) => (
                <div
                  key={`${reason.kind}-${index}`}
                  className="surface card-lift rounded-2xl p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[9px] tracking-[0.16em] text-ink/30">
                      {reasonIcons[reason.kind] ?? String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="rounded-full bg-ink/[0.035] px-2 py-0.5 font-mono text-[9px] text-ink/45">
                      +{reason.weight.toFixed(reason.weight % 1 ? 1 : 0)}
                    </span>
                  </div>
                  <h3 className="mt-3 text-[13.5px] font-semibold text-ink">
                    {reason.label}
                  </h3>
                  <p className="mt-1 text-[12px] leading-relaxed text-ink/55">
                    {reason.detail}
                  </p>
                </div>
              ))}
              {!topReasons.length ? (
                <Card className="p-4 sm:col-span-2">
                  <p className="text-[12.5px] text-ink/50">
                    This person has no strong overlap with your profile. That is useful too:
                    do not fake a connection you do not have.
                  </p>
                </Card>
              ) : null}
            </div>
          </section>

          <section>
            <div className="mb-3">
              <div className="eyebrow text-saffron">The person</div>
              <h2 className="mt-1 font-serif text-[26px] leading-tight text-ink">
                Public record
              </h2>
            </div>
            <Card>
              <CardBody className="space-y-5">
                <p className="text-[13.5px] leading-relaxed text-ink/65">
                  {person.bio ??
                    `${person.name} is ${person.role} at ${person.startup.name}. This record was compiled from public sources; the bio is intentionally short rather than invented.`}
                </p>

                <div className="grid gap-4 sm:grid-cols-2">
                  <InfoBlock
                    icon={<GraduationCap className="h-3.5 w-3.5" />}
                    label="Education"
                    values={personView.education}
                    empty="No public education record."
                  />
                  <InfoBlock
                    icon={<Building2 className="h-3.5 w-3.5" />}
                    label="Previously"
                    values={personView.priorCompanies}
                    empty="No prior companies recorded."
                  />
                </div>

                <div className="grid gap-4 border-t border-ink/8 pt-4 sm:grid-cols-2">
                  <div>
                    <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.13em] text-ink/35">
                      Public focus
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {Array.from(
                        new Set([...personView.skills, ...personView.interests]),
                      ).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-ink/10 bg-ink/[0.025] px-2 py-1 text-[10.5px] text-ink/55"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.13em] text-ink/35">
                      Languages &amp; roots
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {personView.languages.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-ink/10 bg-ink/[0.025] px-2 py-1 text-[10.5px] text-ink/55"
                        >
                          {tag}
                        </span>
                      ))}
                      {personView.hometown ? (
                        <span className="rounded-full border border-saffron/20 bg-saffron/[0.07] px-2 py-1 text-[10.5px] text-[#944011]">
                          {personView.hometown}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              </CardBody>
            </Card>
          </section>

          <section>
            <div className="mb-3 flex items-end justify-between">
              <div>
                <div className="eyebrow text-saffron">The company</div>
                <h2 className="mt-1 font-serif text-[26px] leading-tight text-ink">
                  {person.startup.name}
                </h2>
              </div>
              <a
                href={person.startup.website}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-forest hover:text-saffron"
              >
                Website <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <Card>
              <CardBody>
                <p className="text-[13.5px] leading-relaxed text-ink/65">
                  {person.startup.description}
                </p>
                <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-ink/8 bg-ink/8 sm:grid-cols-4">
                  {[
                    ["Sector", person.startup.sector],
                    ["Stage", person.startup.stage],
                    ["Founded", person.startup.foundedYear?.toString() ?? "—"],
                    ["Team", person.startup.employeeRange ?? "—"],
                  ].map(([label, value]) => (
                    <div key={label} className="bg-[#fffdf7] px-3 py-2.5">
                      <div className="text-[9px] uppercase tracking-[0.13em] text-ink/35">
                        {label}
                      </div>
                      <div className="mt-0.5 text-[12px] font-semibold text-ink/75">
                        {value}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {Array.from(new Set(personView.startup.tags)).map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-ink/10 px-2 py-1 text-[10px] text-ink/50"
                    >
                      {titleCase(tag)}
                    </span>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-ink/8 pt-3 text-[10.5px] text-ink/40">
                  <a
                    href={person.startup.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:text-ink"
                  >
                    <Database className="h-3 w-3" /> Source: {person.startup.sourceName}
                  </a>
                  {person.startup.careersUrl ? (
                    <a
                      href={person.startup.careersUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 hover:text-ink"
                    >
                      <Link2 className="h-3 w-3" /> Careers page
                    </a>
                  ) : null}
                </div>
              </CardBody>
            </Card>
          </section>
        </div>

        <aside className="space-y-5">
          <Card>
            <CardBody>
              <div className="flex items-start justify-between">
                <div>
                  <div className="eyebrow text-saffron">Alignment</div>
                  <div className="mt-1 font-serif text-[30px] leading-none text-ink">
                    {scoreLabel(matchView.score)}
                  </div>
                </div>
                <ScoreDial score={matchView.score} size="md" />
              </div>

              <div className="mt-4 space-y-2.5">
                {breakdown.map(([key, value]) => (
                  <div key={key}>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-ink/55">
                        {breakdownLabels[key] ?? titleCase(key)}
                      </span>
                      <span className="font-mono text-ink/35">
                        {value.toFixed(value % 1 ? 1 : 0)}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink/6">
                      <div
                        className={`h-full rounded-full ${
                          key === "campus"
                            ? "bg-forest"
                            : key === "adjacency"
                              ? "bg-sage"
                              : "bg-saffron/70"
                        }`}
                        style={{ width: `${Math.min(100, (value / maxBreakdown) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <p className="mt-4 border-t border-ink/8 pt-3 text-[10.5px] leading-relaxed text-ink/40">
                Score = 52 baseline + weighted rare ties. It is calibrated to rank this dataset,
                not to predict a reply. The reasons are the product.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <EmailCandidatePanel
                personId={person.id}
                initial={person.emailCandidates.map((candidate) => ({
                  id: candidate.id,
                  address: candidate.address,
                  pattern: candidate.pattern,
                  status: candidate.status,
                  confidence: candidate.confidence,
                  provider: candidate.provider,
                  checkedAt: candidate.checkedAt?.toISOString() ?? null,
                }))}
                providerAvailable={providerAvailable}
                companyDomain={person.startup.domain}
              />
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <div className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ink/40">
                <ShieldCheck className="h-3.5 w-3.5 text-forest" /> Provenance
              </div>
              <div className="mt-3 space-y-2.5 text-[11px]">
                <ProvenanceRow
                  icon={<Users className="h-3 w-3" />}
                  label="Person source"
                  value={person.sourceUrl}
                />
                <ProvenanceRow
                  icon={<Building2 className="h-3 w-3" />}
                  label="Company source"
                  value={person.startup.sourceUrl}
                />
                <ProvenanceRow
                  icon={<CalendarClock className="h-3 w-3" />}
                  label="Record checked"
                  value={formatDate(person.lastVerifiedAt)}
                  plain
                />
              </div>
              <p className="mt-3 text-[10px] leading-relaxed text-ink/35">
                Hand-compiled from public pages. No scraped contact database, no private
                profile data.
              </p>
            </CardBody>
          </Card>

          <div className="grain relative overflow-hidden rounded-2xl border border-ink/10 bg-marigold/25 p-5">
            <div className="pointer-events-none absolute inset-0 dot-grid opacity-20" />
            <div className="relative z-10">
              <Sparkles className="h-5 w-5 text-[#8a5b0c]" />
              <h3 className="mt-3 font-serif text-[22px] leading-tight text-ink">
                One sentence is AI. The rest is you.
              </h3>
              <p className="mt-2 text-[11.5px] leading-relaxed text-ink/60">
                Open the draft, edit every word, then send a test copy only to your own inbox.
              </p>
              <Link
                href={`/people/${person.slug}/compose`}
                className={buttonStyles({ size: "sm", className: "mt-4" })}
              >
                Open the draft <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function InfoBlock({
  icon,
  label,
  values,
  empty,
}: {
  icon: React.ReactNode;
  label: string;
  values: string[];
  empty: string;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.13em] text-ink/35">
        {icon} {label}
      </div>
      {values.length ? (
        <ul className="space-y-1">
          {values.map((value) => (
            <li key={value} className="text-[12px] leading-relaxed text-ink/65">
              {value}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[12px] text-ink/35">{empty}</p>
      )}
    </div>
  );
}

function ProvenanceRow({
  icon,
  label,
  value,
  plain = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  plain?: boolean;
}) {
  return (
    <div className="flex items-start gap-2">
      <span className="mt-0.5 text-ink/30">{icon}</span>
      <div className="min-w-0">
        <div className="text-[9.5px] uppercase tracking-[0.12em] text-ink/35">{label}</div>
        {plain ? (
          <div className="mt-0.5 text-ink/65">{value}</div>
        ) : (
          <a
            href={value}
            target="_blank"
            rel="noreferrer"
            className="mt-0.5 block truncate text-ink/60 hover:text-forest"
          >
            {value.replace(/^https?:\/\//, "").replace(/\/$/, "")}
          </a>
        )}
      </div>
    </div>
  );
}
