import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CircleCheck,
  Database,
  FileText,
  Lock,
  Mail,
  PenLine,
  Quote,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { DemoButton } from "@/components/landing/demo-button";
import { HeroMatchCard } from "@/components/landing/hero-match-card";
import { Badge } from "@/components/ui/badge";
import { Logo } from "@/components/ui/logo";

const startupNames = [
  "Paytm",
  "Zomato",
  "Razorpay",
  "Zerodha",
  "Postman",
  "Wingify",
  "Dream11",
  "Shiprocket",
  "Freshworks",
  "Meesho",
  "Ather Energy",
  "Sarvam AI",
  "Dineout",
  "Nykaa",
  "BrowserStack",
  "Zepto",
];

const steps = [
  {
    number: "01",
    icon: FileText,
    title: "Add your CV, not a form",
    body: "Drop in a PDF or DOCX. Coldstart extracts the facts that matter: your work, your projects, your schools, your proof.",
    detail: "PDF · DOCX · paste",
  },
  {
    number: "02",
    icon: Users,
    title: "See who is actually relevant",
    body: "A ranked list of Indian startup founders, each with the specific reasons they surfaced. Same campus, shared focus, target city, stage.",
    detail: "Reasons, not a black box",
  },
  {
    number: "03",
    icon: PenLine,
    title: "Review the one AI sentence",
    body: "The email is a template you can trust. AI only rewrites the connection line, grounded in your facts and theirs. Every claim is inspectable.",
    detail: "One sentence. Editable.",
  },
  {
    number: "04",
    icon: Send,
    title: "Test it on yourself",
    body: "Send a copy to your own inbox through Brevo or the local sandbox. Founder addresses are blocked at the API, not just hidden in the UI.",
    detail: "Hard allowlist",
  },
];

const guards = [
  {
    icon: Mail,
    title: "A test recipient allowlist of one",
    body: "If TEST_RECIPIENT is set, every test send must match it exactly. No CCs, no BCCs, no founder addresses.",
    code: "to === process.env.TEST_RECIPIENT",
  },
  {
    icon: Lock,
    title: "Founder addresses are rejected",
    body: "Even if the request body is edited by hand, an address generated for a founder is refused before SMTP is reached.",
    code: "founderAddresses.includes(to) → 403",
  },
  {
    icon: ShieldCheck,
    title: "Company domains are blocked outright",
    body: "The send route refuses anything on the target startup's own domain. The guard lives server-side, where it belongs.",
    code: "to.endsWith(`@${startup.domain}`) → 403",
  },
];

const faqs = [
  {
    q: "Is this just ChatGPT writing cold emails?",
    a: "No. Coldstart is template-first. The subject, structure, proof point and ask are deterministic. AI only rewrites one connection sentence, and that rewrite is checked against the facts before it is accepted. If the model is unavailable, the grounded template still works.",
  },
  {
    q: "Where does the founder data come from?",
    a: "A hand-built sample of 55 Indian startups and 107 founders, compiled from public company pages, Wikipedia, founder interviews and DTU's public alumni material. Each startup carries a source URL and a last-checked date. There is no scraped contact database.",
  },
  {
    q: "How do you find founder emails?",
    a: "Coldstart generates likely patterns from the company domain (first@, first.last@, firstlast@) and labels them as guesses. It can check DNS MX records for free and optionally call a paid verifier. Confidence is shown honestly: pattern guess, domain-valid, risky, verified or invalid. It never claims a guess is verified.",
  },
  {
    q: "Can it send an email to a founder?",
    a: "No. This build is test-only by design. The send route enforces a one-address allowlist, rejects generated founder addresses, and blocks the target company's domain. If SMTP is not configured, it falls back to an Ethereal sandbox or a local preview. That is a product decision, not a missing feature.",
  },
  {
    q: "Why Indian startups specifically?",
    a: "Because the best connection is often local and specific: the same campus, the same city, the same prior company, the same language. Generic global databases flatten those signals. A focused India graph can be small, sourced and honest, which is more useful than a million-row list nobody can audit.",
  },
  {
    q: "What does it cost to run?",
    a: "The stack is designed around free tiers: Vercel Hobby, Neon free Postgres, OpenRouter free models, Brevo's free SMTP allowance, and this repo's own seed data. Email verification with a paid provider is optional and metered separately. The methodology doc includes a cost-per-1,000 table.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-paper">
      <header className="sticky top-0 z-50 border-b border-ink/8 bg-paper/85 backdrop-blur-xl">
        <div className="container-x flex h-[68px] items-center justify-between gap-4">
          <Link href="/" aria-label="Coldstart home">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-7 text-[13px] text-ink/60 md:flex">
            <a href="#how" className="hover:text-ink">
              How it works
            </a>
            <a href="#data" className="hover:text-ink">
              The data
            </a>
            <a href="#safety" className="hover:text-ink">
              Safety
            </a>
            <a href="#faq" className="hover:text-ink">
              FAQ
            </a>
          </nav>
          <div className="flex items-center gap-2.5">
            <Link
              href="/profile"
              className="hidden text-[13px] font-medium text-ink/65 hover:text-ink sm:block"
            >
              Start with your CV
            </Link>
            <DemoButton label="Explore demo" size="sm" className="rounded-lg" />
          </div>
        </div>
      </header>

      <main>
        <section className="grain relative overflow-hidden border-b border-ink/8">
          <div className="pointer-events-none absolute inset-0 grid-paper opacity-60" />
          <div className="pointer-events-none absolute -right-32 -top-40 h-[520px] w-[520px] rounded-full bg-marigold/15 blur-[100px]" />
          <div className="pointer-events-none absolute -left-40 top-40 h-[420px] w-[420px] rounded-full bg-sage/20 blur-[100px]" />
          <div className="container-x relative z-10 grid items-center gap-14 pb-16 pt-14 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-10 lg:pb-24 lg:pt-20">
            <div className="max-w-[620px]">
              <div className="animate-rise inline-flex items-center gap-2 rounded-full border border-ink/12 bg-[#fffdf7]/80 px-3 py-1.5 text-[11px] font-medium text-ink/60">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-saffron opacity-50" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-saffron" />
                </span>
                A founder-outreach workspace for India
              </div>
              <h1 className="display animate-rise delay-1 mt-6 text-[58px] leading-[0.94] text-ink sm:text-[78px] lg:text-[86px]">
                Cold emails,
                <br />
                without the
                <br />
                <span className="italic text-saffron">cold start.</span>
              </h1>
              <p className="animate-rise delay-2 mt-6 max-w-[500px] text-[15.5px] leading-relaxed text-ink/62 sm:text-base">
                Coldstart reads your CV, finds the Indian founders worth your next 15 minutes,
                and writes the one sentence that proves you did the homework. The rest of the
                email stays yours.
              </p>
              <div className="animate-rise delay-3 mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <DemoButton label="Explore the live demo" />
                <Link
                  href="/profile"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-ink/15 bg-transparent px-5 text-[14px] font-medium text-ink/75 transition-colors hover:border-ink/30 hover:bg-white/50 hover:text-ink"
                >
                  Start with your CV
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="animate-rise delay-4 mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-ink/45">
                <span className="inline-flex items-center gap-1.5">
                  <CircleCheck className="h-3.5 w-3.5 text-forest/60" /> No login
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CircleCheck className="h-3.5 w-3.5 text-forest/60" /> 55 startups · 107 founders
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-forest/60" /> No founder is ever emailed
                </span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[430px] lg:mx-0">
              <div className="absolute -right-3 -top-5 hidden rotate-[4deg] rounded-2xl border border-ink/10 bg-cream p-4 shadow-lg lg:block">
                <div className="eyebrow text-ink/40">Data provenance</div>
                <div className="mt-2 flex items-center gap-2 text-[11px] text-ink/65">
                  <Database className="h-3.5 w-3.5 text-saffron" />
                  VWO company page
                </div>
                <div className="mt-1.5 font-mono text-[9.5px] text-ink/35">
                  last checked · 06 Dec 2026
                </div>
              </div>

              <div className="absolute -bottom-8 -left-5 z-20 hidden w-[240px] -rotate-[3deg] rounded-2xl border border-ink/10 bg-[#fffdf7] p-4 shadow-xl lg:block">
                <div className="flex items-center justify-between">
                  <div className="eyebrow text-ink/40">Email pattern</div>
                  <span className="rounded-full bg-sage/25 px-1.5 py-0.5 font-mono text-[8.5px] uppercase tracking-wider text-forest">
                    mx valid
                  </span>
                </div>
                <div className="mt-2 font-mono text-[13px] text-ink/80">p•••@vwo.com</div>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-ink/8">
                  <div className="h-full w-[78%] rounded-full bg-forest/60" />
                </div>
                <div className="mt-1.5 text-[9.5px] text-ink/40">
                  Domain accepts mail · verify before use
                </div>
              </div>

              <div className="animate-rise delay-2 relative z-10 rotate-[1deg] transition-transform duration-500 hover:rotate-0">
                <HeroMatchCard />
              </div>

              <div className="absolute -right-2 bottom-12 hidden h-16 w-16 text-saffron/50 lg:block">
                <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
                  <path
                    d="M32 2v60M2 32h60M10 10l44 44M54 10L10 54"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-ink/8 bg-cream/55 py-5">
          <div className="container-x flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="eyebrow shrink-0 text-ink/35">Public signals from</div>
            <div className="mask-fade-r overflow-hidden">
              <div className="animate-marquee flex w-max items-center gap-8">
                {[...startupNames, ...startupNames].map((name, index) => (
                  <span
                    key={`${name}-${index}`}
                    className="whitespace-nowrap font-serif text-lg text-ink/45"
                  >
                    {name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="container-x py-20 sm:py-28">
          <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
            <div>
              <div className="eyebrow mb-4 flex items-center gap-2 text-saffron">
                <span className="h-1 w-1 rounded-full bg-current" />
                The cold start problem
              </div>
              <h2 className="display text-[42px] leading-[1.02] text-ink sm:text-[54px]">
                The hard part was never the email.
              </h2>
              <p className="mt-5 max-w-md text-[15px] leading-relaxed text-ink/58">
                It is the fifteen tabs before it. The half-warm introduction you cannot find.
                The sentence that makes a busy founder think, “this person actually looked.”
              </p>
              <div className="mt-8 flex items-center gap-3">
                <div className="flex -space-x-2">
                  {["Paras Chopra", "Ankit Mehrotra", "Vijay Shekhar Sharma"].map((name) => (
                    <div
                      key={name}
                      className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-paper bg-forest text-[9px] font-semibold text-paper"
                    >
                      {name
                        .split(" ")
                        .slice(0, 2)
                        .map((part) => part[0])
                        .join("")}
                    </div>
                  ))}
                </div>
                <p className="text-[11px] leading-tight text-ink/45">
                  Three DTU alumni in the demo graph.
                  <br />
                  Three specific reasons to write.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="surface card-lift rounded-2xl p-6 sm:mt-10">
                <div className="font-serif text-[46px] leading-none text-saffron">20</div>
                <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.16em] text-ink/35">
                  tabs per founder
                </div>
                <h3 className="mt-5 text-[15px] font-semibold text-ink">The research tax</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink/55">
                  Company page, LinkedIn, a podcast, two funding posts. And still no warm angle
                  you can use in the first line.
                </p>
              </div>
              <div className="surface card-lift rounded-2xl p-6">
                <Quote className="h-7 w-7 text-forest/25" />
                <h3 className="mt-6 text-[15px] font-semibold text-ink">The generic tell</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink/55">
                  “I love what you are building” is not a reason. Founders can spot a template
                  from the subject line.
                </p>
                <div className="mt-5 rounded-lg border border-ink/8 bg-ink/[0.025] px-3 py-2 font-mono text-[10px] text-ink/40 line-through">
                  I came across your amazing startup…
                </div>
              </div>
              <div className="surface card-lift rounded-2xl p-6 sm:col-span-2 sm:ml-10">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-[15px] font-semibold text-ink">The wrong ask</h3>
                    <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-ink/55">
                      A 45-minute call before any trust exists. Coldstart optimises for the
                      smallest honest ask: fifteen minutes, specific questions, a clear opt-out.
                    </p>
                  </div>
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-saffron/10 text-saffron">
                    <Mail className="h-5 w-5" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="how" className="border-y border-ink/8 bg-[#fffdf7]">
          <div className="container-x py-20 sm:py-24">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <div>
                <div className="eyebrow mb-3 text-saffron">How Coldstart works</div>
                <h2 className="display max-w-xl text-[40px] leading-[1.03] text-ink sm:text-[52px]">
                  Four steps. One honest email.
                </h2>
              </div>
              <p className="max-w-sm text-[13.5px] leading-relaxed text-ink/50">
                No login wall, no scraping, no “AI sends 1,000 emails while you sleep.” This is
                a tool for a small number of better emails.
              </p>
            </div>

            <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-ink/10 bg-ink/10 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step) => {
                const Icon = step.icon;
                return (
                  <div key={step.number} className="group bg-[#fffdf7] p-6 transition-colors hover:bg-paper">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] tracking-widest text-ink/30">
                        {step.number}
                      </span>
                      <Icon className="h-4 w-4 text-forest/45" strokeWidth={1.7} />
                    </div>
                    <h3 className="mt-8 font-serif text-[23px] leading-tight text-ink">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-[12.5px] leading-relaxed text-ink/55">
                      {step.body}
                    </p>
                    <div className="mt-6 inline-flex rounded-full border border-ink/10 px-2.5 py-1 font-mono text-[9px] uppercase tracking-wider text-ink/40">
                      {step.detail}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="container-x py-20 sm:py-28">
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
            <div>
              <div className="eyebrow mb-3 text-saffron">Grounded, not generated</div>
              <h2 className="display text-[42px] leading-[1.02] text-ink sm:text-[54px]">
                One sentence is AI.
                <br />
                <span className="italic">The rest is you.</span>
              </h2>
              <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-ink/58">
                The best cold email is a short, specific argument. A model should not invent
                that argument, and it should not write the whole thing. Coldstart keeps the
                structure deterministic and gives AI one narrow, testable job.
              </p>
              <div className="mt-7 space-y-3.5">
                {[
                  "The subject, proof point and ask are built from a template, not a prompt.",
                  "The connection sentence is grounded in education, companies, city and public work.",
                  "Every generated line must pass a validation check or fall back to the template.",
                  "You can edit every word before it ever leaves the workspace.",
                ].map((item) => (
                  <div key={item} className="flex items-start gap-2.5 text-[13.5px] text-ink/65">
                    <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest/60" />
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="absolute -inset-3 rounded-[28px] border border-ink/8 bg-cream/50" />
              <div className="surface-strong relative rounded-[22px] p-5 sm:p-6">
                <div className="flex items-center justify-between border-b border-ink/8 pb-3.5">
                  <div className="eyebrow text-ink/35">Draft · Paras Chopra</div>
                  <Badge variant="sage">template + one AI line</Badge>
                </div>
                <div className="mt-4 space-y-3 text-[13px] leading-relaxed text-ink/70">
                  <p className="text-ink/40">Subject: DTU &apos;26 → Wingify: a question about marketing technology</p>
                  <p>Hi Paras,</p>
                  <p>
                    I&apos;m Krish, a full-stack + AI engineer. At Researchspace, I built
                    citation and podcast features for an AI research platform.
                  </p>
                  <p>
                    I&apos;ve been following Wingify&apos;s work in marketing technology,
                    especially A/B testing and SaaS.
                  </p>
                  <p className="rounded-lg border border-marigold/30 bg-marigold/10 px-3 py-2.5 text-ink/85">
                    We&apos;re both DTU alumni; I spend most of my time
                    building AI products.
                    <span className="ml-1.5 inline-flex translate-y-[1px] items-center rounded bg-marigold/40 px-1 font-mono text-[8px] uppercase tracking-wider text-[#6b4a0f]">
                      ai · grounded
                    </span>
                  </p>
                  <p>
                    I&apos;d love to ask you a few specific questions about how AI is changing
                    marketing technology. Would you have 15 minutes in the next two weeks?
                  </p>
                  <p className="text-ink/45">If this isn&apos;t relevant, just reply “no” and I won&apos;t follow up.</p>
                  <p>Thanks,<br />Krish</p>
                </div>
                <div className="mt-5 flex flex-wrap gap-1.5 border-t border-ink/8 pt-4">
                  {["DTU", "AI products", "Wingify · SaaS", "source attached"].map((fact) => (
                    <span
                      key={fact}
                      className="rounded-full border border-ink/10 bg-ink/[0.025] px-2 py-1 font-mono text-[9px] text-ink/45"
                    >
                      {fact}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="data" className="container-x pb-20 sm:pb-28">
          <div className="grain relative overflow-hidden rounded-[26px] bg-forest px-6 py-12 text-paper sm:px-10 sm:py-14 lg:px-14">
            <div className="pointer-events-none absolute inset-0 dot-grid opacity-[0.15]" />
            <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full bg-marigold/10 blur-3xl" />
            <div className="relative z-10 grid gap-12 lg:grid-cols-[1fr_0.9fr] lg:gap-16">
              <div>
                <div className="eyebrow mb-3 flex items-center gap-2 text-marigold">
                  <span className="h-1 w-1 rounded-full bg-current" />
                  The data
                </div>
                <h2 className="display text-[42px] leading-[1.02] text-paper sm:text-[54px]">
                  Small on purpose.
                  <br />
                  Sourced on purpose.
                </h2>
                <p className="mt-4 max-w-md text-[14px] leading-relaxed text-paper/55">
                  A focused, hand-built India graph beats a million rows nobody can verify.
                  Every startup carries a public source and a last-checked date. Every founder
                  record is a person, not a lead score.
                </p>
                <Link
                  href="/data-health"
                  className="mt-7 inline-flex items-center gap-2 text-[13px] font-medium text-marigold hover:text-paper"
                >
                  Open the data health page <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-paper/15 bg-paper/15">
                {[
                  { value: "55", label: "startups" },
                  { value: "107", label: "founders" },
                  { value: "9", label: "cities" },
                  { value: "10", label: "sectors" },
                ].map((stat) => (
                  <div key={stat.label} className="bg-forest p-5 sm:p-6">
                    <div className="font-serif text-[44px] leading-none text-paper">{stat.value}</div>
                    <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.18em] text-paper/35">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative z-10 mt-10 grid gap-3 border-t border-paper/10 pt-6 text-[11px] text-paper/40 sm:grid-cols-3">
              <div className="flex items-center gap-2">
                <Database className="h-3.5 w-3.5 text-marigold/70" />
                Source URL on every startup
              </div>
              <div className="flex items-center gap-2">
                <CircleCheck className="h-3.5 w-3.5 text-marigold/70" />
                Confidence shown for every email guess
              </div>
              <div className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-marigold/70" />
                No paid contact data in the demo
              </div>
            </div>
          </div>
        </section>

        <section id="safety" className="border-y border-ink/8 bg-[#fffdf7]">
          <div className="container-x py-20 sm:py-24">
            <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
              <div>
                <div className="eyebrow mb-3 text-saffron">Safety by construction</div>
                <h2 className="display text-[42px] leading-[1.02] text-ink sm:text-[52px]">
                  Built so it
                  <br />
                  <span className="italic">cannot spam.</span>
                </h2>
                <p className="mt-5 max-w-sm text-[14px] leading-relaxed text-ink/58">
                  This is a demo of judgment, not volume. The send guard is enforced in the
                  route handler, not just hidden in the interface. If a check fails, the request
                  fails.
                </p>
                <div className="mt-7 rounded-xl border border-clay/15 bg-clay/[0.045] p-4">
                  <div className="flex items-center gap-2 text-[11px] font-semibold text-clay">
                    <Lock className="h-3.5 w-3.5" />
                    No real founder emails were used
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-ink/50">
                    Email candidates are pattern guesses derived from public company domains.
                    They are labelled as guesses and never auto-filled as recipients.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {guards.map((guard) => {
                  const Icon = guard.icon;
                  return (
                    <div key={guard.title} className="surface flex gap-4 rounded-2xl p-5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest/7 text-forest">
                        <Icon className="h-4.5 w-4.5" strokeWidth={1.8} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[14px] font-semibold text-ink">{guard.title}</h3>
                        <p className="mt-1 text-[12.5px] leading-relaxed text-ink/55">
                          {guard.body}
                        </p>
                        <code className="mt-2.5 block overflow-x-auto rounded-lg bg-forest px-3 py-2 font-mono text-[10px] text-paper/65">
                          {guard.code}
                        </code>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section id="faq" className="container-x py-20 sm:py-28">
          <div className="grid gap-12 lg:grid-cols-[0.7fr_1.3fr] lg:gap-20">
            <div>
              <div className="eyebrow mb-3 text-saffron">Questions</div>
              <h2 className="display text-[40px] leading-[1.03] text-ink sm:text-[50px]">
                The honest
                <br />
                answers.
              </h2>
              <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-ink/50">
                For the longer version, the methodology doc covers sourcing, verification,
                costs and trade-offs.
              </p>
            </div>
            <div className="divide-y divide-ink/10 border-y border-ink/10">
              {faqs.map((faq) => (
                <details key={faq.q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-5 text-[14.5px] font-semibold text-ink marker:hidden">
                    {faq.q}
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-ink/15 text-ink/40 transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 max-w-2xl pr-8 text-[13px] leading-relaxed text-ink/55">
                    {faq.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="container-x pb-20">
          <div className="grain relative overflow-hidden rounded-[26px] border border-ink/10 bg-marigold/35 px-6 py-14 text-center sm:px-10 sm:py-20">
            <div className="pointer-events-none absolute inset-0 dot-grid opacity-25" />
            <div className="relative z-10 mx-auto max-w-2xl">
              <div className="eyebrow mb-4 text-ink/40">A better first email</div>
              <h2 className="display text-[44px] leading-[0.98] text-ink sm:text-[64px]">
                Your next cold email
                <br />
                <span className="italic">can start warm.</span>
              </h2>
              <p className="mx-auto mt-4 max-w-md text-[14px] leading-relaxed text-ink/55">
                Open the demo with Krish&apos;s profile preloaded, or bring your own CV and see
                who surfaces.
              </p>
              <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                <DemoButton label="Explore the demo" />
                <Link
                  href="/profile"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-ink/20 bg-[#fffdf7]/60 px-5 text-[14px] font-medium text-ink transition-colors hover:bg-[#fffdf7]"
                >
                  Start with my CV <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-ink/10 bg-cream/45">
        <div className="container-x flex flex-col gap-8 py-10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Logo />
            <p className="mt-2 max-w-xs text-[11.5px] leading-relaxed text-ink/45">
              Cold emails, without the cold start. A Proofr internship assignment by Krish
              Aggarwal.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] text-ink/50">
            <a href="#how" className="hover:text-ink">How it works</a>
            <a href="#data" className="hover:text-ink">The data</a>
            <a href="#safety" className="hover:text-ink">Safety</a>
            <a
              href="https://krish-portfolio-sepia-tau.vercel.app/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-ink"
            >
              Portfolio <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>
        </div>
        <div className="container-x flex flex-col gap-2 border-t border-ink/8 py-4 font-mono text-[9.5px] uppercase tracking-[0.14em] text-ink/30 sm:flex-row sm:items-center sm:justify-between">
          <span>Built for the Proofr assignment · 2026</span>
          <span>No founders were contacted in the making of this demo.</span>
        </div>
      </footer>
    </div>
  );
}
