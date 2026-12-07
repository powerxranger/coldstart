import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  Check,
  CircleAlert,
  Database,
  GraduationCap,
  Mail,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

const statusOrder = ["verified", "mx_valid", "guessed", "risky", "invalid"];

const statusMeaning: Record<string, string> = {
  verified: "A paid provider says the inbox is deliverable. Only possible with a key.",
  mx_valid: "The domain publishes a valid MX record. It does not prove this person owns it.",
  guessed: "A generated pattern that has not been DNS-checked yet.",
  risky: "Catch-all domain or a provider flagged the address as risky.",
  invalid: "No MX record, or the provider says undeliverable. Do not use.",
};

function counted(values: (string | null | undefined)[]) {
  const map = new Map<string, number>();
  for (const value of values) {
    if (!value) continue;
    map.set(value, (map.get(value) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count);
}

function percent(part: number, total: number) {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}

export default async function DataHealthPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const [startups, people, candidates, aiRuns] = await Promise.all([
    prisma.startup.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        domain: true,
        sector: true,
        city: true,
        stage: true,
        sourceName: true,
        sourceUrl: true,
        lastVerifiedAt: true,
      },
    }),
    prisma.person.findMany({
      select: {
        id: true,
        name: true,
        startupId: true,
        education: true,
        hometown: true,
        skills: true,
        linkedinUrl: true,
        sourceUrl: true,
        lastVerifiedAt: true,
      },
    }),
    prisma.emailCandidate.findMany({
      select: {
        personId: true,
        status: true,
        confidence: true,
        provider: true,
        checkedAt: true,
      },
    }),
    prisma.aiRun.count().catch(() => 0),
  ]);

  const statusCounts = counted(candidates.map((candidate) => candidate.status));
  const statusMap = new Map(statusCounts.map((item) => [item.value, item.count]));
  const candidatesWithPattern = new Set(candidates.map((candidate) => candidate.personId)).size;
  const mxValid = statusMap.get("mx_valid") ?? 0;
  const verified = statusMap.get("verified") ?? 0;
  const invalid = statusMap.get("invalid") ?? 0;
  const guessed = statusMap.get("guessed") ?? 0;
  const checked = candidates.filter((candidate) => candidate.checkedAt);
  const lastChecked = checked.reduce<Date | null>((latest, candidate) => {
    if (!candidate.checkedAt) return latest;
    return !latest || candidate.checkedAt > latest ? candidate.checkedAt : latest;
  }, null);
  const avgConfidence =
    candidates.length > 0
      ? candidates.reduce((sum, candidate) => sum + candidate.confidence, 0) /
        candidates.length
      : 0;

  const educationCoverage = people.filter((person) => {
    try {
      return (JSON.parse(person.education) as string[]).length > 0;
    } catch {
      return false;
    }
  }).length;
  const skillsCoverage = people.filter((person) => {
    try {
      return (JSON.parse(person.skills) as string[]).length > 0;
    } catch {
      return false;
    }
  }).length;
  const linkedinCoverage = people.filter((person) => person.linkedinUrl).length;
  const hometownCoverage = people.filter((person) => person.hometown).length;
  const peopleByStartup = new Map<string, number>();
  for (const person of people) {
    peopleByStartup.set(person.startupId, (peopleByStartup.get(person.startupId) ?? 0) + 1);
  }
  const startupsWithFounder = startups.filter((startup) => peopleByStartup.has(startup.id)).length;
  const uniqueDomains = new Set(startups.map((startup) => startup.domain)).size;
  const sectors = counted(startups.map((startup) => startup.sector));
  const cities = counted(startups.map((startup) => startup.city));
  const stages = counted(startups.map((startup) => startup.stage));
  const sources = counted(startups.map((startup) => startup.sourceName));
  const maxSector = Math.max(1, ...sectors.map((item) => item.count));
  const dbUrl = process.env.DATABASE_URL ?? "";
  const dbLabel = dbUrl.startsWith("postgres")
    ? "Postgres · Neon-compatible"
    : dbUrl.startsWith("file:")
      ? "SQLite · local demo"
      : "Not configured";

  const gates = [
    {
      label: "Every startup has a public source URL",
      pass: startups.every((startup) => startup.sourceUrl.startsWith("http")),
      detail: `${startups.filter((startup) => startup.sourceUrl.startsWith("http")).length}/${startups.length}`,
    },
    {
      label: "Every founder has a source URL",
      pass: people.every((person) => person.sourceUrl.startsWith("http")),
      detail: `${people.filter((person) => person.sourceUrl.startsWith("http")).length}/${people.length}`,
    },
    {
      label: "Company domains are unique",
      pass: uniqueDomains === startups.length,
      detail: `${uniqueDomains}/${startups.length}`,
    },
    {
      label: "Every startup has at least one founder",
      pass: startupsWithFounder === startups.length,
      detail: `${startupsWithFounder}/${startups.length}`,
    },
    {
      label: "Every founder has at least one email pattern",
      pass: candidatesWithPattern >= people.length,
      detail: `${candidates.length} candidates total`,
    },
    {
      label: "Email guesses are labelled, not called verified",
      pass: verified === 0,
      detail: verified ? `${verified} provider-verified` : "MX-level only, by design",
    },
    {
      label: "Dataset is large enough to be useful",
      pass: startups.length >= 50 && people.length >= 100,
      detail: `${startups.length} startups · ${people.length} founders`,
    },
  ];
  const passing = gates.filter((gate) => gate.pass).length;

  return (
    <div>
      <PageHeader
        eyebrow="Data health · public honesty"
        title="Small data, held to a standard."
        description="This page is the receipt. It shows what is in the graph, where it came from, what has been checked, and what is still a guess. If a number is weak, it is not hidden."
        actions={
          <Link
            href="/settings"
            className={buttonStyles({ variant: "secondary", size: "md" })}
          >
            Environment status <ArrowUpRight className="h-4 w-4" />
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "Startups",
            value: startups.length,
            detail: `${sectors.length} sectors`,
            icon: Building2,
          },
          {
            label: "Founders",
            value: people.length,
            detail: `${(people.length / Math.max(1, startups.length)).toFixed(1)} per startup`,
            icon: Users,
          },
          {
            label: "Email patterns",
            value: candidates.length,
            detail: `avg confidence ${(avgConfidence * 100).toFixed(0)}%`,
            icon: Mail,
          },
          {
            label: "Domain valid",
            value: mxValid + verified,
            detail: `${invalid} invalid · ${guessed} unchecked`,
            icon: ShieldCheck,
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
              <div className="mt-0.5 text-[9.5px] text-ink/30">{stat.detail}</div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,0.85fr)]">
        <div className="min-w-0 space-y-5">
          <Card>
            <CardBody>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <div className="eyebrow text-saffron">Coverage</div>
                  <h2 className="mt-1 font-serif text-[25px] leading-tight text-ink">
                    What the records actually contain
                  </h2>
                </div>
                <Badge variant="sand">
                  {dbLabel}
                </Badge>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {[
                  {
                    label: "Education recorded",
                    value: educationCoverage,
                    total: people.length,
                    icon: GraduationCap,
                    note: "Drives campus ties",
                  },
                  {
                    label: "Skills recorded",
                    value: skillsCoverage,
                    total: people.length,
                    icon: Sparkles,
                    note: "Drives overlap reasons",
                  },
                  {
                    label: "Hometown recorded",
                    value: hometownCoverage,
                    total: people.length,
                    icon: MapPin,
                    note: "A rare, high-signal tie",
                  },
                  {
                    label: "LinkedIn recorded",
                    value: linkedinCoverage,
                    total: people.length,
                    icon: Users,
                    note: "Only when a public page exposed it",
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.label} className="rounded-xl border border-ink/8 p-3.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-[10.5px] font-medium text-ink/55">
                          <Icon className="h-3 w-3 text-ink/30" /> {item.label}
                        </div>
                        <span className="font-mono text-[10px] text-ink/40">
                          {percent(item.value, item.total)}%
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink/6">
                        <div
                          className="h-full rounded-full bg-forest/70"
                          style={{ width: `${percent(item.value, item.total)}%` }}
                        />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[9px] text-ink/30">
                        <span>
                          {item.value}/{item.total} founders
                        </span>
                        <span>{item.note}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardBody>
          </Card>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardBody>
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-[23px] text-ink">Sector spread</h2>
                  <span className="text-[10px] text-ink/30">{sectors.length} sectors</span>
                </div>
                <div className="mt-4 space-y-3">
                  {sectors.map((sector) => (
                    <div key={sector.value}>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-ink/60">{sector.value}</span>
                        <span className="font-mono text-ink/35">{sector.count}</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink/6">
                        <div
                          className="h-full rounded-full bg-saffron/65"
                          style={{ width: `${(sector.count / maxSector) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardBody>
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-[23px] text-ink">City spread</h2>
                  <span className="text-[10px] text-ink/30">{cities.length} cities</span>
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {cities.map((city) => (
                    <span
                      key={city.value}
                      className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-ink/[0.02] px-2.5 py-1.5 text-[10.5px] text-ink/55"
                    >
                      <MapPin className="h-2.5 w-2.5 text-ink/25" />
                      {city.value}
                      <span className="font-mono text-[9px] text-ink/30">{city.count}</span>
                    </span>
                  ))}
                </div>
                <div className="mt-5 border-t border-ink/8 pt-3">
                  <div className="text-[9.5px] uppercase tracking-[0.13em] text-ink/35">
                    Stage mix
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {stages.map((stage) => (
                      <span
                        key={stage.value}
                        className="rounded-full border border-ink/10 px-2 py-1 text-[10px] text-ink/50"
                      >
                        {stage.value} · {stage.count}
                      </span>
                    ))}
                  </div>
                </div>
              </CardBody>
            </Card>
          </div>

          <Card>
            <CardBody>
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <div className="eyebrow text-saffron">Email verification</div>
                  <h2 className="mt-1 font-serif text-[25px] leading-tight text-ink">
                    The honest labels
                  </h2>
                </div>
                <div className="text-right text-[10px] text-ink/30">
                  <div>last DNS check</div>
                  <div className="text-ink/50">{lastChecked ? formatDate(lastChecked) : "never"}</div>
                </div>
              </div>

              <div className="mt-4 overflow-hidden rounded-xl border border-ink/8">
                <div className="grid grid-cols-[110px_64px_1fr] gap-3 border-b border-ink/8 bg-cream/40 px-3 py-2 font-mono text-[8.5px] uppercase tracking-[0.13em] text-ink/35 sm:grid-cols-[130px_70px_1fr]">
                  <span>Status</span>
                  <span>Count</span>
                  <span>What it actually means</span>
                </div>
                {statusOrder.map((status) => (
                  <div
                    key={status}
                    className="grid grid-cols-[110px_64px_1fr] items-start gap-3 border-b border-ink/6 px-3 py-2.5 last:border-0 sm:grid-cols-[130px_70px_1fr]"
                  >
                    <Badge
                      variant={
                        status === "verified"
                          ? "forest"
                          : status === "mx_valid"
                            ? "sage"
                            : status === "invalid"
                              ? "clay"
                              : status === "risky"
                                ? "saffron"
                                : "sand"
                      }
                      className="w-fit"
                    >
                      {status.replace(/_/g, " ")}
                    </Badge>
                    <span className="font-mono text-[11px] text-ink/50">
                      {statusMap.get(status) ?? 0}
                    </span>
                    <span className="text-[10.5px] leading-relaxed text-ink/45">
                      {statusMeaning[status]}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex flex-col gap-2 text-[10px] text-ink/35 sm:flex-row sm:items-center sm:justify-between">
                <span>
                  {mxValid + verified} of {candidates.length} patterns are on domains that accept
                  mail. Ownership is still unproven.
                </span>
                <span className="font-mono uppercase tracking-wider">
                  provider credits used: {verified}
                </span>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <div className="flex items-center justify-between">
                <div>
                  <div className="eyebrow text-saffron">Provenance</div>
                  <h2 className="mt-1 font-serif text-[25px] leading-tight text-ink">
                    Where the rows came from
                  </h2>
                </div>
                <a
                  href="https://github.com/powerxranger"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[10.5px] font-medium text-forest hover:text-saffron"
                >
                  Data files <ArrowUpRight className="h-3 w-3" />
                </a>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {sources.map((source) => (
                  <div
                    key={source.value}
                    className="flex items-center justify-between gap-2 rounded-lg border border-ink/8 px-3 py-2.5"
                  >
                    <span className="flex items-center gap-1.5 text-[11px] text-ink/55">
                      <Database className="h-3 w-3 text-ink/25" /> {source.value}
                    </span>
                    <span className="font-mono text-[10px] text-ink/35">{source.count}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[10px] leading-relaxed text-ink/35">
                Sources are public company pages, Wikipedia, founder interviews and public
                alumni material. No private contact database, no purchased list, no scraping of
                logged-in profiles.
              </p>
            </CardBody>
          </Card>
        </div>

        <aside className="space-y-5">
          <Card>
            <CardBody>
              <div className="flex items-center justify-between">
                <div>
                  <div className="eyebrow text-saffron">Quality gates</div>
                  <div className="mt-1 font-serif text-[30px] leading-none text-ink">
                    {passing}/{gates.length}
                  </div>
                </div>
                <ShieldCheck className="h-6 w-6 text-forest/30" />
              </div>
              <div className="mt-4 space-y-2.5">
                {gates.map((gate) => (
                  <div key={gate.label} className="flex items-start gap-2">
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                        gate.pass
                          ? "bg-forest/10 text-forest"
                          : "bg-saffron/15 text-[#944011]"
                      }`}
                    >
                      {gate.pass ? (
                        <Check className="h-2.5 w-2.5" strokeWidth={3} />
                      ) : (
                        <CircleAlert className="h-2.5 w-2.5" strokeWidth={2.5} />
                      )}
                    </span>
                    <div>
                      <div className="text-[11px] leading-snug text-ink/60">{gate.label}</div>
                      <div className="font-mono text-[9px] text-ink/30">{gate.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <div className="eyebrow text-saffron">Known gaps</div>
              <h2 className="mt-1 font-serif text-[22px] leading-tight text-ink">
                What this data is not
              </h2>
              <ul className="mt-3 space-y-2.5">
                {[
                  "Not market coverage. 107 founders is a deliberately small, auditable sample.",
                  "Not a contact database. Every address is a labelled pattern guess.",
                  "Not live. Titles, stages and team sizes were checked on 6 Dec 2026.",
                  "Not LinkedIn-scraped. Profiles are only linked when a public page exposed them.",
                  "Not inbox-verified by default. MX proves the domain, not the person.",
                  "Not built for volume. There is no auto-send and no sequencer.",
                ].map((gap) => (
                  <li key={gap} className="flex items-start gap-2 text-[10.5px] leading-relaxed text-ink/45">
                    <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-saffron/60" />
                    {gap}
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>

          <Card className="bg-forest text-paper">
            <CardBody>
              <div className="eyebrow text-marigold">Refresh the data</div>
              <h2 className="mt-1 font-serif text-[22px] leading-tight text-paper">
                Reproducible in one command
              </h2>
              <pre className="mt-3 overflow-x-auto rounded-xl border border-paper/10 bg-paper/[0.04] p-3 text-[10px] leading-relaxed text-paper/65">
                <code>{`npm run db:seed
npm run verify:emails
npm run db:studio`}</code>
              </pre>
              <p className="mt-2.5 text-[10px] leading-relaxed text-paper/35">
                Seeding is idempotent by default. Pass <code>--reset</code> through the seed
                script to rebuild the graph from the JSON files.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <div className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink/40">
                <RefreshCw className="h-3.5 w-3.5" /> Runtime signals
              </div>
              <div className="mt-3 space-y-2 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="text-ink/45">Database</span>
                  <span className="font-mono text-[10px] text-ink/60">{dbLabel}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink/45">AI runs logged</span>
                  <span className="font-mono text-[10px] text-ink/60">{aiRuns}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink/45">Last checked</span>
                  <span className="font-mono text-[10px] text-ink/60">
                    {lastChecked ? formatDate(lastChecked) : "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink/45">Graph version</span>
                  <span className="font-mono text-[10px] text-ink/60">Dec 2026 · v1</span>
                </div>
              </div>
              <div className="mt-3 rounded-lg border border-ink/8 bg-cream/40 px-2.5 py-2 text-[9.5px] leading-relaxed text-ink/35">
                AI runs are logged with a prompt hash, model, latency and token counts. The app
                works with zero AI calls when no key is configured.
              </div>
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}
