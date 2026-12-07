# Coldstart — Methodology

**A cold-emailing tool for the Indian startup ecosystem**
Built by Krish Aggarwal · [GitHub](https://github.com/powerxranger/coldstart) · [One-click deploy](https://vercel.com/new/clone?repository-url=https://github.com/powerxranger/coldstart)

> **Hosted demo:** deploy this repo with the one-click Vercel import (no keys required), then
> paste the resulting URL here. The local demo is identical. This document is the source text
> for the public Google Doc.
>
> Numbers below are measured from the seeded graph on 7 December 2026. Vendor prices are public
> list prices read in December 2026, before tax, and are cited only to explain the cost model.

---

## Approach

The brief looks like a cold-emailing tool. The hard part is not sending email; it is earning
the right to send one. Mapped's workflow makes that clear: add your background, rank people by
what you share, show each person's profile, draft a short email around a real connection, then
track what happened. I kept that spine and changed the substance for Indian startups.

**What I built.** Coldstart turns a CV into a reviewed profile, ranks a curated set of Indian
startup founders, explains why each person is relevant, drafts a 90–130-word email around one
grounded connection, and tracks outreach. Sending is test-only: the deployed app can send to
the user's own address, never to a founder.

**The problem as I understood it.** An early-career builder does not need another database of
200 million contacts. They need a small, trustworthy answer to three questions: Who is worth
writing to? Why me? What do I say that is true? Most tools optimise volume. The bottleneck is
relevance and trust.

**How I went from a minimal brief to a product.** Four decisions shaped the build:

1. **Database-first, not scraper-first.** A small, sourced, explainable graph beats a big
   scraped list. Every startup and founder row has a source URL and a last-verified date.
   Missing data is shown as missing.
2. **One true connection, not an AI essay.** The email is mostly a fixed template. The model
   may rewrite only one sentence, anchored to a specific shared fact. The rest is filled from
   structured data. This is how I kept the emails true.
3. **Deterministic core, AI where it earns its place.** Parsing, ranking, templating, sending,
   and tracking work without an LLM. The model improves extraction and phrasing; it is not a
   single point of failure.
4. **Test-safe by construction.** The send route has a hard allowlist. The UI says "test send"
   everywhere. No real founder can be emailed from the deployed app.

**What I cut.** Auth and teams, inbox sync, sequences and follow-ups, bulk sending, LinkedIn
scraping, and a large database. I would rather ship the whole loop on a small real sample than
fake scale. The brief says a working approach on a real sample matters more than a big
database; I took that literally.

**What "working" means here.** A reviewer can open the hosted app, explore a preloaded demo,
open a founder, read the reasoning, edit a draft, send a test to their own inbox, see the event
in the tracker, and inspect the data and send guard — without creating an account, adding a
key, or emailing a founder.

---

## Data sourcing

I sourced the sample from public pages: company websites (about, team, careers, contact),
Wikipedia company entries, Inc42, YourStory, Entrackr, founder interviews, accelerator
portfolios (Antler, 100X.VC, Blume, Accel Atoms), and publicly available alumni material. I did
not scrape LinkedIn or any site that disallows it. The seed files are hand-curated and
reviewed; there is no automated crawler in this build. Every row has a public URL a reviewer
can open.

**Selection criteria:**

- India-headquartered or India-founded.
- Pre-seed to public, roughly 10–5,000 people, with a mix of early, growth, and late-stage
  companies for contrast.
- Product- and engineering-led, active in the last 12 months.
- Founders publicly identifiable, with at least one public contact path.
- Relevant to a full-stack/AI builder: AI, devtools, fintech, SaaS, consumer, health, edtech,
  climate, commerce, logistics, HR tech.

**The sample, measured:**

| Metric | Value |
|---|---:|
| Startups | 55 |
| Founders | 107 |
| Sectors | 10 |
| Cities | 9 |
| Email candidates | 321 |
| Startups with at least one founder | 55 / 55 |
| Unique company domains | 55 / 55 |
| Founders with skills recorded | 107 / 107 |
| Founders with education recorded | 61 / 107 (57%) |
| Founders with hometown recorded | 8 / 107 (7.5%) |
| Founders with a public LinkedIn URL recorded | 0 / 107 |
| Founders with at least one email candidate | 107 / 107 |

**Sector spread:** Consumer 15, SaaS 10, Fintech 8, Healthtech 4, Edtech 4, Mobility 4, Travel
4, Logistics 3, Gaming 2, Manufacturing 1.

**City spread:** Bengaluru 21, Gurugram 11, Mumbai 9, Delhi 4, Noida 3, Chennai 3, Hyderabad 2,
Kolkata 1, Pune 1.

**Stage mix:** Late stage 23, Public 19, Growth 9, Bootstrapped 2, Acquired 2.

**Source mix in the seed:** Wikipedia 50, company website 4, Inc42 company profile 1. Each row
also has a founder-level source URL where available. The source is the page used to verify the
company and founder facts, not a claim that every fact came from a single page.

**Why these companies.** I optimised for two things: whether a founding engineer could add
value in the next six months, and whether the founder is publicly reachable. I included
growth-stage companies where the engineering bar is high, and early-stage companies where a
cold email is more likely to be read. I avoided companies with no public founder identity or
no product surface a junior builder could contribute to.

**Known gaps, not hidden.** Education is missing for 43 founders, hometown for 99, and LinkedIn
for all 107. The matching engine treats missing data as missing. The Data Health page shows
these percentages on purpose. A row with a source and a date is more useful than three rows
without either, and a gap is more honest than a guess.

**Maintenance.** Re-verify quarterly; mark rows stale after 90 days; dedupe by domain; keep a
change log. The graph is the moat, so provenance matters more than row count.

**Compliance.** Public professional data only; robots.txt respected during research; no
login-walled pages; no LinkedIn scraping; rate-limited fetches. On the Postgres build the demo
workspace is cookie-scoped and deletable; the keyless SQLite demo is shared and resets on a cold
start. For a production version I would add a DPDP/GDPR deletion path
and a suppression list before any real sending.

---

## Email-finding method

I treat an email as a hypothesis, not a fact.

1. **Find a public anchor.** Team page, contact page, press release, GitHub commit, package
   metadata, podcast notes, MCA filings. If the founder published an address, use it.
2. **Infer the domain pattern.** From anchors on the same domain, rank candidates: `first@`,
   `first.last@`, `firstlast@`, `f.last@`, `firstl@`, `first_last@`. Indian startups commonly
   use `first@` or `first.last@`.
3. **Check the domain.** Syntax, role/disposable account, MX records. This proves the domain
   accepts mail, not that the mailbox exists.
4. **Verify the mailbox.** SMTP RCPT probe from a dedicated verification host with catch-all
   detection, or a provider API. Never probe from the app's sending domain; Vercel blocks port
   25. For this assignment I ran MX checks on every domain and did not spend provider credits.
5. **Score and disclose.** `verified`, `mx_valid`, `guessed`, `risky`, `invalid`. The UI shows
   the status next to every address. The user confirms the address before a test send.
6. **Send safely.** Test-only allowlist; separate domain for any future real sending; SPF,
   DKIM, DMARC; warm-up; bounce suppression; unsubscribe; DPDP-compliant deletion.

**Current run, measured:**

- 107 founders, 321 generated candidates, 3 patterns per founder on average.
- **321 / 321 are `mx_valid`.** Every company domain publishes a valid MX record.
- **0 are `verified`.** No paid provider was used, so no address claims inbox ownership.
- Average pattern confidence: **71.3%**. Confidence reflects pattern popularity and public
  evidence, not a mailbox check.
- The 6 earlier `invalid` results were caused by one wrong domain (Zepto); the domain was
  corrected to `zeptonow.com`, and the whole graph was re-checked. All 55 domains now pass.

**Why I did not run an SMTP probe.** Vercel blocks outbound port 25, and probing from a random
VPS is both unreliable and ethically questionable at scale. A real product would use a
dedicated verification provider with catch-all detection, or a dedicated verification host
with proper rate limits and abuse controls. The app already supports a provider waterfall via
`MILLIONVERIFIER_API_KEY`; without a key, the UI stays at `mx_valid`.

**Cost per 1,000 founders** (public list prices read December 2026, before tax; $1 ≈ ₹90):

| Path | Cash per 1,000 | What it proves | Typical quality |
|---|---:|---|---|
| Pattern + MX in-house | ~$0–2 compute | Domain accepts mail | 50–70% domain-valid; mailbox unknown |
| MillionVerifier | $3.90 at 10k pack; $1.78 at 50k; $0.45 at 1M; 100 free | Mailbox valid/risky/invalid | 70–85% |
| ZeroBounce | $12.90 at 10k; $6.49 at 100k; $3.20 at 1M; 100 free/mo | Mailbox valid/risky/invalid | 70–85% |
| Hunter | $24.50/1k on Starter monthly ($49 for 2,000 credits); $17/1k yearly; verification costs 0.5 credit, so ~$12.25/1k monthly | Find + verify | 70–85% |
| Optional full-service finder | $50–150 | Find + verify + enrichment | 70–90% |

**Fully loaded, the expensive part is curation, not verification.** A hybrid run — automated
discovery and MX, paid verification, human review of the top 100 — takes about 20–30 hours per
1,000 at ₹300–500/hour (₹6,000–15,000, roughly $70–170) plus $5–20 in verification cash. A
fully managed list costs $50–150 per 1,000 but gives less control over relevance. My
recommendation: build the graph once, verify on demand, and spend human time on the top 100,
not on all 1,000. The marginal cash cost per 1,000 is about **$5–10**; a fully loaded,
human-reviewed list is about **$100–200**.

**Deliverability.** A real launch needs a separate sending domain, SPF/DKIM/DMARC, mailbox
warm-up, a 20–50/day ramp, bounce suppression, and unsubscribe handling. None of that is
needed for a test send, but pretending it is free would be dishonest. The assignment's
test-only constraint is also the right product default: nobody should be able to blast
founders from a demo. Brevo's free tier (300 emails/day) is enough for test sends.

---

## Matching and personalisation

**The profile is a set of facts, not a blob of CV text.** Education, experience, projects,
skills, interests, languages, hometown, and target preferences. Each fact has a source (resume
or answer) and an edit control. The profile page shows the extracted facts before ranking, so
the user can correct the machine before it writes anything.

**Matching is explainable and deterministic.** The score starts at 52 and adds points:

| Signal | Max points | How it is computed |
|---|---:|---|
| Same campus | 30 | Normalised school keys from education + explicit campus keys |
| Shared prior company | 20 | Normalised company names in profile experience vs founder history |
| Sector / sub-sector | 14 | Exact sector or sub-sector match; partial tag overlap gets 5–10 |
| Skill overlap | 12 | Token overlap across skills, interests, startup tags (4 per hit, capped) |
| Same hometown | 8 | City-key match; rare and high-signal |
| City fit | 4 | Startup city equals a target city or the profile's current city |
| Shared language | 4 | Normalised language match |
| Decision-maker role | 3 | Founder / CEO / CTO / COO / chief |
| Stage fit | 3 | Startup stage equals a target stage |
| Text adjacency | ~10 | TF-IDF cosine over profile and company/founder text (round to 0.1) |

The raw total is scaled into a **50–98** score: `clamp(52 + raw × 0.53, 50, 98)`. Every match
stores the full breakdown and up to four reason cards. The ranking is deliberately rare-tie
first: a shared campus (30) outranks every combination of generic sector and skill overlap.
That is why the demo's top three are DTU founders.

**Diversity and exclusions.** The people list can be filtered by sector, city, stage, and
signal; contacted people are not removed automatically because the reviewer needs to see the
whole graph. A production version would cap people per startup and suppress recently contacted
founders.

**The email is template-first.** The fixed parts come from facts: name, one-line proof, why this
company, the ask, the sign-off. The model may rewrite only the connection sentence, using one
matched signal, 18–34 words. The prompt is: "Use ONLY the facts in the user message. Never
invent a meeting, a shared employer, a post, a metric, or a personal detail. First person. No
greeting, no sign-off, no quotation marks, no emoji, no exclamation mark, no numbers."

Validation rejects a sentence if it:

- is outside 30–240 characters or contains digits;
- is not first-person;
- claims a meeting, a prior collaboration, a post, a podcast, or a tweet;
- is identical to the deterministic fallback.

If it fails, the deterministic sentence is used. The user can edit everything before sending.
This is deliberate. Mapped's own writing says the AI should write the connection line, not the
whole email; I agree, and I made the grounding check explicit. It is also why the emails read
like a person: 90–130 words, one ask, no "I hope this email finds you well", no praise of the
company's "impressive journey". The subject is short and honest: "DTU '26 → Wingify: a question
about marketing technology" beats "An exciting opportunity to revolutionize SaaS".

**Example.** For Krish (DTU IT '26, Researchspace, LangGraph/RAG) and Paras Chopra (Wingify,
DTU), the connection sentence is: "We're both DTU alumni; I spend most of my time building AI
products." The rest is filled: one line of proof, why Wingify, one ask. If the data does not
support a personal tie, the email says so and matches on sector/skills instead of inventing a
connection.

**Measured demo output (7 December 2026):**

| Rank | Founder | Company | Score | Primary reason |
|---:|---|---|---:|---|
| 1 | Paras Chopra | Wingify | 90.5 | Same campus (DTU) |
| 2 | Ankit Mehrotra | Dineout | 90.3 | Same campus (DTU) |
| 3 | Vijay Shekhar Sharma | Paytm | 86.1 | Same campus (DTU) |
| 4 | Vivek Raghavan | Sarvam AI | 74.9 | Sector + skills |
| 5 | Jitendra Gupta | Jupiter | 74.1 | Fintech + skills |
| 6 | Pratyush Kumar | Sarvam AI | 72.7 | AI + skills |
| 7 | Shashank Kumar | Razorpay | 72.5 | Fintech + skills |
| 8 | Rahul Chari | PhonePe | 72.4 | Fintech + skills |

I reviewed the demo's top eight matches and its three seeded drafts by hand: each reason is
traceable to a profile fact, each draft is under 130 words, and no draft contains a fact that
is not in the profile or the public founder record. The shipping database has **0 AI runs**;
the deterministic path produced every seeded draft. The OpenRouter path is implemented but
requires a key.

---

## Tools and AI used

| Tool | Use | Cost |
|---|---|---|
| OpenCode + DeepSeek V4.1 | Agentic coding, scaffolding, refactors, QA | Free |
| Next.js 16.5, React 19.3, Tailwind CSS 4 | App and design system | Free |
| Prisma 6.19 + SQLite / Neon Postgres | Data model and seed | Free |
| OpenRouter free models | CV extraction and one-sentence connection rewrites | $0 |
| Gemma 4 31B / Nemotron 3 Ultra / Flint 1.1 | Primary and fallback models | $0 |
| unpdf, mammoth | PDF/DOCX text extraction | Free |
| Nodemailer + Brevo | Test sends only | Free 300/day |
| Ethereal | Zero-key test inbox and preview URLs | Free |
| Vercel, GitHub, Google Docs, Loom | Hosting, source, doc, walkthrough | Free |

AI is used for two narrow jobs: extracting structured facts from CV text, and rewriting the
connection sentence. Every AI call has a deterministic fallback. No AI-generated founder or
email data is trusted without a source. I used the coding agent for speed, then reviewed the
schema, prompts, send guard, and UI states by hand.

**What AI did not do:** invent founder emails, invent education, choose recipients, send email,
or write whole drafts unattended. Those are product decisions and safety boundaries, not
prompts.

**AI observability.** Every model call is logged in `AiRun` with a prompt hash, model, status,
latency, token counts, and output excerpt. A failed model does not fail the product: the app
falls through Gemma 4 31B → Nemotron 3 Ultra → Flint 1.1 → deterministic template.

**Honest note on this build.** The shipped demo was verified with no OpenRouter key, so the AI
path is not represented as tested. The deterministic path is fully tested. This is a feature:
a reviewer can evaluate the product without a key, a credit card, or a model account.

---

## Tech stack and architecture

Next.js App Router + TypeScript + Tailwind CSS 4; Prisma + SQLite locally / Postgres on Neon;
Vercel for hosting; OpenRouter for free models; Brevo SMTP for test sends; unpdf/mammoth for
files; zod for validation. One codebase, one deploy, one language.

**Request flow:**

```
browser → Next.js server → Prisma → SQLite/Postgres
                      ├── /api/upload → unpdf/mammoth → heuristic parser → optional LLM → profile
                      ├── /api/profile → deterministic scorer → matches stored
                      ├── compose → template + optional connection sentence → draft
                      ├── /api/send-test → four guard checks → Brevo / Ethereal / outbox
                      └── /api/outreach → status transition + event log
```

**Data model:** `User` (session-scoped profile), `Startup`, `Person`, `EmailCandidate`, `Match`,
`EmailDraft`, `OutreachEvent`, `AiRun`. Both schemas store arrays and objects as JSON strings so
SQLite and Postgres behave identically. Sessions are anonymous httpOnly cookies; no passwords,
no team accounts. On Postgres, a demo click creates a private copy of the seeded workspace so
edits do not leak between evaluators. On the temporary SQLite deployment the seeded demo
workspace is shared, because each serverless instance has its own `/tmp` copy; the dashboard
says so in that mode.

**Why this stack:** one language and one deploy remove coordination cost; server components
keep the app fast; Prisma makes the schema and seed reproducible; SQLite makes local setup
zero-friction; Neon's free tier is enough for a demo; Vercel's free tier is reliable and fast;
OpenRouter's free models keep inference at zero. The trade-off is vendor concentration and
free-tier limits, which the fallback chain and deterministic core mitigate.

**Reliability:** three-model fallback chain, 25-second timeouts, deterministic fallbacks,
preloaded demo data, a test-send allowlist, idempotent seed, and clear error states. Secrets
live in environment variables; `.env.example` is committed and `.env` is gitignored. The app
never logs raw CV text or keys.

**Safety details.** The send route rejects (1) known founder addresses, (2) the target company's
domain, and (3) any address other than `TEST_RECIPIENT` when it is configured. It also refuses
to use real SMTP when `TEST_RECIPIENT` is empty. Test subjects are prefixed `[TEST]`, and test
sends are logged separately from manual outreach.

---

## Costs

**Build:** ₹0. The entire stack runs on free tiers. An optional domain is ~₹800/year and is not
needed for submission.

**Run at demo scale:** Vercel Hobby $0, Neon Free $0, OpenRouter free models $0, Brevo free
300/day $0, GitHub/Docs/Loom $0. Total **$0/month**. The only variable cost is optional inbox
verification.

**At 1,000 active users/month** (20 matches and 5 drafts each):

| Line item | Monthly |
|---|---:|
| Vercel Pro | $20 |
| Neon Launch | $19 |
| LLM (paid models; free models + caching can be $0) | $10–30 |
| Email / SMTP | $0–15 |
| Verification (on-demand, top slice) | $2–9 |
| Monitoring | $0–20 |
| **Total** | **~$50–110/month** |

At 10,000 users, roughly **$300–700/month**. The unit economics are dominated by verification
and human review, not inference. Caching, deterministic first passes, and on-demand
verification keep the marginal cost per user under $0.10 at demo scale.

**Verification unit economics.** Pattern generation and MX are compute-only. A paid mailbox
check is $0.45–$3.90 per 1,000 depending on provider and pack size. Human review is the real
cost: 20–30 hours per 1,000 at ₹300–500/hour is ₹6,000–15,000. That is why the product
verifies the top 100 on demand rather than pre-verifying the entire graph.

**What would make it cheaper:** cache every generation by input hash; call the LLM only for
the connection sentence; verify emails on demand; use one offline embedding pass instead of
per-request inference; batch provider verification; keep the top 100 human-reviewed while the
long tail stays `mx_valid`.

---

## Limitations and trade-offs

- **55 startups, not 2,200.** Deliberate: quality, provenance, and a complete loop over fake
  scale. The sample is enough to prove the method, not enough to be a business.
- **Email coverage is partial.** All 321 candidates are `mx_valid`, not `verified`. Ownership
  is unproven. The UI never hides this. A production system needs a provider waterfall and
  bounce feedback.
- **Coverage gaps are real.** Education is recorded for 57% of founders, hometown for 7.5%,
  LinkedIn for 0%. The matching engine degrades gracefully, but the shortlist is weaker for
  founders with thin public data.
- **No live inbox sync.** Replies are marked manually; the tracker is a pipeline, not a mail
  client. IMAP/Gmail sync is the next engineering step, not a fake feature.
- **Free LLM rate limits can degrade quality.** The deterministic template still works, and the
  UI says when a fallback was used.
- **Matching is rules + TF-IDF, not embeddings or learning-to-rank.** Explainable, cheap, less
  semantic. The upgrade path is an offline embedding index plus a learning-to-rank model
  trained on replies.
- **No auth, teams, sequences, scheduling, unsubscribe, or bulk send.** Test-only by design.
  Those are product and compliance work, not a one-day scope.
- **Data can go stale.** Last-verified dates and a 90-day stale badge mitigate, not eliminate,
  this.
- **The demo deployment is ephemeral.** A temporary Vercel deployment uses an SQLite snapshot
  copied to `/tmp`; durable multi-visitor state needs Neon. The repo is ready for that switch.
- **Deliverability is not production-grade.** A real launch needs a separate domain, warm-up,
  SPF/DKIM/DMARC, and compliance. The assignment forbids real sends, so I did not build a
  sender that could be misused.

The trade-off I would revisit first: replacing the hand-curated graph with a semi-automated
enrichment pipeline that keeps provenance. That is the difference between a demo and a data
product.

---

## Beyond the product (brownie points)

The product I would build is the **trust layer for early-career outreach in India**, not another
blaster.

- **Warm paths:** alumni, investors, portfolio companies, prior employers, and mutual
  connections, ranked by rarity. A shared college is a better reason than a shared industry.
- **Signals:** recent funding, hiring posts, product launches, founder interviews. Trigger a
  relevant email at the right time instead of a generic "congrats on the funding".
- **Reply intelligence:** Gmail/IMAP sync, reply classification, follow-up reminders, and a
  learning-to-rank loop trained on replies and positive responses.
- **Verification infrastructure:** provider waterfall, catch-all resolution, bounce feedback,
  suppression lists, and a confidence score that improves with every send. This is the part
  most tools hide; I would make it visible.
- **Scale:** a queue-based enrichment pipeline, entity resolution/dedupe, offline embeddings,
  multi-domain sending, and DPDP/GDPR controls.
- **Direction:** start with students and founding engineers, expand to startup recruiting and
  founder-led sales. Monetise verification credits and seats; the moat is the India founder
  graph plus reply data, not the email writer.
- **Metrics:** verified-email coverage, reply rate, positive reply rate, time-to-first-send,
  data freshness. The north star is positive replies per 100 reviewed emails, not emails sent.

If I owned the roadmap, the first three bets would be: (1) make every claim traceable to a
source, (2) make verification a first-class UI, and (3) close the reply loop so the ranking
learns from what actually worked. The email writer is a commodity; the graph and the feedback
loop are not.

---

*Built for the Proofr internship assignment, December 2026. No founder was contacted.*
