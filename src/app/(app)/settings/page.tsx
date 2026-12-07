import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  CircleAlert,
  Code2,
  Database,
  Download,
  KeyRound,
  Mail,
  Send,
  ServerCog,
  ShieldCheck,
  Sparkles,
  TerminalSquare,
  UserRound,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import { DemoButton } from "@/components/landing/demo-button";
import { getSessionUser } from "@/lib/auth";
import { maskEmail } from "@/lib/utils";

export const dynamic = "force-dynamic";

function statusPill(active: boolean, labels = ["configured", "not set"]) {
  return (
    <Badge variant={active ? "forest" : "outline"}>
      <span
        className={`h-1.5 w-1.5 rounded-full ${active ? "bg-forest" : "bg-ink/25"}`}
      />
      {active ? labels[0] : labels[1]}
    </Badge>
  );
}

export default async function SettingsPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const aiConfigured = Boolean(process.env.OPENROUTER_API_KEY?.trim());
  const smtpConfigured = Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim(),
  );
  const verifierConfigured = Boolean(process.env.MILLIONVERIFIER_API_KEY?.trim());
  const testRecipient = process.env.TEST_RECIPIENT?.trim() ?? "";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
  const dbUrl = process.env.DATABASE_URL ?? "";
  const dbLabel = dbUrl.startsWith("postgres")
    ? "Postgres · Neon-compatible"
    : dbUrl.startsWith("file:")
      ? "SQLite · local demo"
      : "Not configured";
  const model = process.env.OPENROUTER_MODEL?.trim() || "free-model fallback list";

  const envRows = [
    {
      key: "OPENROUTER_API_KEY",
      label: "AI connection rewrites",
      status: aiConfigured,
      statusLabel: aiConfigured ? "on" : "template only",
      note: "Optional. The deterministic template works without it.",
    },
    {
      key: "OPENROUTER_MODEL",
      label: "Preferred free model",
      status: Boolean(process.env.OPENROUTER_MODEL?.trim()),
      statusLabel: model,
      note: "Falls back to a small list of free models if this one is unavailable.",
    },
    {
      key: "SMTP_HOST / USER / PASS",
      label: "Brevo SMTP test sends",
      status: smtpConfigured,
      statusLabel: smtpConfigured ? "Brevo" : "Ethereal sandbox",
      note: "Without SMTP, tests go to an Ethereal inbox and produce a preview link.",
    },
    {
      key: "TEST_RECIPIENT",
      label: "One-address allowlist",
      status: Boolean(testRecipient),
      statusLabel: testRecipient ? maskEmail(testRecipient) : "workspace email",
      note: "When set, every test send must match this address exactly.",
    },
    {
      key: "MILLIONVERIFIER_API_KEY",
      label: "Optional inbox verification",
      status: verifierConfigured,
      statusLabel: verifierConfigured ? "available" : "DNS only",
      note: "Consumes provider credits. MX checking is free and always runs.",
    },
    {
      key: "NEXT_PUBLIC_APP_URL",
      label: "Canonical app URL",
      status: Boolean(process.env.NEXT_PUBLIC_APP_URL?.trim()),
      statusLabel: appUrl.replace(/^https?:\/\//, ""),
      note: "Used for metadata and OpenRouter attribution headers.",
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Settings · guardrails"
        title="The boring parts, in the open."
        description="What is configured, what happens when it is not, and the exact server-side checks that make this build safe to demo. Nothing here is a hidden toggle."
        actions={
          <a href="/api/export" className={buttonStyles({ variant: "secondary", size: "md" })}>
            <Download className="h-4 w-4" /> Export workspace
          </a>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "AI",
            value: aiConfigured ? "On" : "Off",
            detail: aiConfigured ? "free model" : "template fallback",
            icon: Sparkles,
            active: aiConfigured,
          },
          {
            label: "SMTP",
            value: smtpConfigured ? "Brevo" : "Sandbox",
            detail: smtpConfigured ? "real test send" : "Ethereal preview",
            icon: Mail,
            active: smtpConfigured,
          },
          {
            label: "Allowlist",
            value: testRecipient ? "Locked" : "Workspace",
            detail: testRecipient ? maskEmail(testRecipient) : "falls back to your email",
            icon: ShieldCheck,
            active: Boolean(testRecipient),
          },
          {
            label: "Verifier",
            value: verifierConfigured ? "Ready" : "MX only",
            detail: verifierConfigured ? "paid credits" : "free DNS checks",
            icon: KeyRound,
            active: verifierConfigured,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="surface rounded-xl px-4 py-3.5">
              <div className="flex items-center justify-between">
                <span className="font-serif text-[24px] leading-none text-ink">
                  {item.value}
                </span>
                <Icon className={`h-4 w-4 ${item.active ? "text-forest" : "text-ink/25"}`} />
              </div>
              <div className="mt-1.5 text-[10.5px] font-medium uppercase tracking-[0.12em] text-ink/40">
                {item.label}
              </div>
              <div className="mt-0.5 truncate text-[9.5px] text-ink/30">{item.detail}</div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,0.85fr)]">
        <div className="min-w-0 space-y-5">
          <Card>
            <CardBody>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-forest" />
                <div>
                  <div className="eyebrow text-saffron">The send guard</div>
                  <h2 className="mt-0.5 font-serif text-[25px] leading-tight text-ink">
                    Test-only, enforced server-side
                  </h2>
                </div>
              </div>
              <p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-ink/50">
                The interface never offers a founder as a recipient. Even if the request body is
                edited by hand, four checks run before SMTP is reached. A failure means no
                message is sent.
              </p>

              <div className="mt-4 space-y-2">
                {[
                  {
                    n: "01",
                    title: "Generated founder addresses are rejected",
                    code: "founderAddresses.includes(to) → 403",
                  },
                  {
                    n: "02",
                    title: "The target company's domain is blocked",
                    code: "to.split('@')[1] === startup.domain → 403",
                  },
                  {
                    n: "03",
                    title: "The test recipient is an allowlist of one",
                    code: "TEST_RECIPIENT && to !== TEST_RECIPIENT → 403",
                  },
                  {
                    n: "04",
                    title: "Real SMTP cannot run without an allowlist",
                    code: "smtpConfigured() && !TEST_RECIPIENT → 400",
                  },
                ].map((check) => (
                  <div
                    key={check.n}
                    className="flex flex-col gap-2 rounded-xl border border-ink/8 bg-[#fffdf7] px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 font-mono text-[9px] tracking-wider text-saffron">
                        {check.n}
                      </span>
                      <span className="text-[11.5px] font-medium text-ink/65">
                        {check.title}
                      </span>
                    </div>
                    <code className="shrink-0 rounded-md bg-forest px-2.5 py-1.5 font-mono text-[9.5px] text-paper/70">
                      {check.code}
                    </code>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex flex-col gap-2 rounded-xl border border-forest/15 bg-forest/[0.035] px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="flex items-start gap-2 text-[10.5px] leading-relaxed text-ink/50">
                  <Check className="mt-0.5 h-3 w-3 shrink-0 text-forest" />
                  Every test subject is prefixed <code className="font-mono">[TEST]</code>, and
                  the send is logged as a test event, not outreach.
                </span>
                <Link
                  href="/outreach"
                  className="shrink-0 text-[10.5px] font-medium text-forest hover:text-saffron"
                >
                  See the log →
                </Link>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <div className="flex items-center gap-2">
                <ServerCog className="h-4 w-4 text-ink/40" />
                <div>
                  <div className="eyebrow text-saffron">Environment</div>
                  <h2 className="mt-0.5 font-serif text-[25px] leading-tight text-ink">
                    What is actually wired up
                  </h2>
                </div>
              </div>
              <div className="mt-4 divide-y divide-ink/8">
                {envRows.map((row) => (
                  <div
                    key={row.key}
                    className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between sm:gap-6"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11.5px] font-semibold text-ink/70">
                          {row.label}
                        </span>
                        <code className="rounded bg-ink/[0.035] px-1.5 py-0.5 font-mono text-[8.5px] text-ink/40">
                          {row.key}
                        </code>
                      </div>
                      <p className="mt-0.5 text-[10px] leading-relaxed text-ink/35">
                        {row.note}
                      </p>
                    </div>
                    {statusPill(row.status, [row.statusLabel, "not set"])}
                  </div>
                ))}
              </div>
              <p className="mt-4 text-[10px] leading-relaxed text-ink/30">
                Secrets are read from environment variables and never exposed to the client.
                Status is shown as on/off, not as a value.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-ink/40" />
                <div>
                  <div className="eyebrow text-saffron">Test transport</div>
                  <h2 className="mt-0.5 font-serif text-[25px] leading-tight text-ink">
                    Three graceful degradations
                  </h2>
                </div>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {[
                  {
                    title: "Brevo SMTP",
                    badge: "configured",
                    body: "Sends a real email to the allowlisted inbox. Subject prefixed [TEST]. This is the demo path.",
                    tone: "forest" as const,
                  },
                  {
                    title: "Ethereal sandbox",
                    badge: "no SMTP",
                    body: "Creates a throwaway inbox and a preview URL. Nothing reaches a real address.",
                    tone: "saffron" as const,
                  },
                  {
                    title: "Local outbox",
                    badge: "offline",
                    body: "If both transports fail, the HTML is written to /outbox and served locally.",
                    tone: "sand" as const,
                  },
                ].map((transport) => (
                  <div key={transport.title} className="rounded-xl border border-ink/8 p-3.5">
                    <Badge variant={transport.tone}>{transport.badge}</Badge>
                    <div className="mt-2 text-[12px] font-semibold text-ink/75">
                      {transport.title}
                    </div>
                    <p className="mt-1 text-[10.5px] leading-relaxed text-ink/45">
                      {transport.body}
                    </p>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <div className="flex items-center gap-2">
                <TerminalSquare className="h-4 w-4 text-ink/40" />
                <div>
                  <div className="eyebrow text-saffron">Run it locally</div>
                  <h2 className="mt-0.5 font-serif text-[25px] leading-tight text-ink">
                    From clone to demo in three commands
                  </h2>
                </div>
              </div>
              <pre className="mt-4 overflow-x-auto rounded-xl bg-forest p-4 text-[11px] leading-relaxed text-paper/75">
                <code>{`npm install
npm run setup    # generate client, push SQLite schema, seed 55 startups
npm run dev      # http://localhost:3000`}</code>
              </pre>
              <div className="mt-3 grid gap-2 text-[10px] text-ink/40 sm:grid-cols-3">
                <span className="rounded-lg border border-ink/8 px-2.5 py-2">
                  <code className="font-mono">npm run db:seed</code> resets the demo graph
                </span>
                <span className="rounded-lg border border-ink/8 px-2.5 py-2">
                  <code className="font-mono">npm run verify:emails</code> refreshes MX status
                </span>
                <span className="rounded-lg border border-ink/8 px-2.5 py-2">
                  <code className="font-mono">npm run build</code> production check
                </span>
              </div>
            </CardBody>
          </Card>
        </div>

        <aside className="space-y-5">
          <Card>
            <CardBody>
              <div className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink/40">
                <UserRound className="h-3.5 w-3.5" /> Your workspace
              </div>
              <div className="mt-3 space-y-2 text-[11px]">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-ink/45">Profile</span>
                  <span className="truncate font-medium text-ink/65">
                    {user.name || "empty"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-ink/45">Email</span>
                  <span className="truncate font-mono text-[10px] text-ink/55">
                    {user.email ? maskEmail(user.email) : "not set"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-ink/45">Mode</span>
                  <Badge variant={user.isDemo ? "saffron" : "forest"}>
                    {user.isDemo ? "demo copy" : "personal"}
                  </Badge>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-ink/45">Storage</span>
                  <span className="truncate font-mono text-[10px] text-ink/55">{dbLabel}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-ink/45">CV attached</span>
                  <span className="truncate font-mono text-[10px] text-ink/55">
                    {user.resumeFileName ?? "none"}
                  </span>
                </div>
              </div>
              <p className="mt-3 border-t border-ink/8 pt-2.5 text-[10px] leading-relaxed text-ink/35">
                Anonymous cookie session. No password, no public profile. Exporting gives you
                the profile, matches, drafts and event log as JSON.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <div className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink/40">
                <Database className="h-3.5 w-3.5" /> Cost snapshot
              </div>
              <div className="mt-3 space-y-2 text-[11px]">
                {[
                  ["Vercel Hobby", "₹0"],
                  ["Neon free Postgres", "₹0"],
                  ["OpenRouter free models", "₹0"],
                  ["Brevo free SMTP", "₹0"],
                  ["This demo at rest", "₹0"],
                  ["Optional verifier", "metered"],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between gap-2">
                    <span className="text-ink/45">{label}</span>
                    <span
                      className={`font-mono text-[10px] ${
                        value === "₹0" ? "text-forest" : "text-ink/55"
                      }`}
                    >
                      {value}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[10px] leading-relaxed text-ink/30">
                Brevo&apos;s free tier is enough for test sends. A paid inbox verifier is the only
                variable cost and is never required for the demo.
              </p>
            </CardBody>
          </Card>

          <Card className="grain relative overflow-hidden border-marigold/35 bg-marigold/25">
            <div className="pointer-events-none absolute inset-0 dot-grid opacity-20" />
            <CardBody className="relative z-10">
              <Sparkles className="h-5 w-5 text-[#8a5b0c]" />
              <h2 className="mt-2 font-serif text-[22px] leading-tight text-ink">
                Want a clean demo copy?
              </h2>
              <p className="mt-1.5 text-[10.5px] leading-relaxed text-ink/55">
                Loads a fresh private copy of Krish&apos;s profile with the top matches and three
                drafts. Your current workspace is left untouched.
              </p>
              <DemoButton
                label="Load a fresh demo"
                variant="primary"
                size="sm"
                className="mt-3"
              />
            </CardBody>
          </Card>

          <div className="rounded-xl border border-ink/10 bg-cream/40 px-3.5 py-3.5">
            <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-ink/55">
              <Code2 className="h-3.5 w-3.5" /> Methodology
            </div>
            <p className="mt-1 text-[10px] leading-relaxed text-ink/40">
              The public doc covers sourcing, email finding, matching, costs, trade-offs and the
              go-to-market idea. The README has the architecture and deployment steps.
            </p>
            <Link
              href="/data-health"
              className="mt-2 inline-flex items-center gap-1 text-[10.5px] font-medium text-forest hover:text-saffron"
            >
              Inspect the data <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
