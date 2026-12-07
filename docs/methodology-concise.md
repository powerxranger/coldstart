# Coldstart — Methodology

**A cold-emailing tool for the Indian startup ecosystem**
Built by Krish Aggarwal · [Live demo](https://coldstart-delta.vercel.app) · [GitHub](https://github.com/powerxranger/coldstart)

> **Read this in four lines.** Coldstart turns a CV into a ranked shortlist of Indian startup
> founders, explains every match, and drafts a short email around one true connection. Built on a
> hand-sourced graph of **55 startups and 107 founders**, with **321 email candidates** and
> **0 claimed as verified**. It works with no keys, no account, and no LLM — and it cannot email a
> founder.

Numbers are measured from the seeded graph on 7 December 2026. Vendor prices are public list
prices read in December 2026, before tax.

---

## Approach

The brief looks like a cold-emailing tool. The hard part is not sending email; it is earning the
right to send one. So I kept Mapped's spine — profile, ranked people, person page, draft, track —
and changed the substance for Indian startups.

Four decisions shaped the build:

1. **Database-first, not scraper-first.** A small, sourced graph beats a big scraped list. Every
   row has a source URL and a last-verified date. Missing data is shown as missing.
2. **One true connection, not an AI essay.** The email is a fixed template. The model may rewrite
   only the connection sentence, anchored to one shared fact.
3. **Deterministic core.** Parsing, ranking, templating, sending, and tracking all work without an
   LLM. AI improves phrasing; it is not a single point of failure.
4. **Test-safe by construction.** Hard allowlist on the send route, "test send" in the UI
   everywhere, and founder addresses rejected server-side.

I cut auth, teams, inbox sync, sequences, bulk sending, and a large database. A complete loop on a
real sample is worth more than fake scale.

---

## Data sourcing

Public pages only: company websites, Wikipedia, Inc42, YourStory, Entrackr, founder interviews,
accelerator portfolios, and public alumni material. No LinkedIn scraping, no login-walled pages.
The seed is hand-curated and reviewed — there is no crawler in this build.

| Metric | Value |
|---|---:|
| Startups / founders | 55 / 107 |
| Sectors / cities | 10 / 9 |
| Email candidates | 321 |
| Startups with a founder and a unique domain | 55 / 55 |
| Founders with skills recorded | 107 / 107 |
| Founders with education recorded | 61 / 107 (57%) |
| Founders with hometown recorded | 8 / 107 (7.5%) |

Selection criteria: India-founded, 10–5,000 people, product- and engineering-led, active in the
last 12 months, founder publicly identifiable, and relevant to a full-stack/AI builder.

**Gaps are not hidden.** Education is missing for 43 founders, hometown for 99, LinkedIn for all
107. The matcher treats missing data as missing, and the Data Health page publishes these
percentages. Re-verify quarterly, mark rows stale after 90 days, dedupe by domain.

---

## Email-finding method

I treat an email as a hypothesis, not a fact.

1. **Find a public anchor.** Team page, press release, GitHub, podcast notes, MCA filings.
2. **Infer the domain pattern.** `first@`, `first.last@`, `firstlast@`, `f.last@`, `firstl@`,
   `first_last@`, ranked by evidence on the same domain.
3. **Check the domain.** Syntax, role/disposable account, MX records. This proves the domain
   accepts mail — not that the mailbox exists.
4. **Verify the mailbox.** SMTP RCPT probe from a dedicated host, or a provider API. Never from
   the app's sending domain; Vercel blocks port 25. For this assignment I ran MX checks only.
5. **Score and disclose.** `verified`, `mx_valid`, `guessed`, `risky`, `invalid` — shown next to
   every address, and the user confirms before any test send.

**Measured:** 321 candidates, **321/321 `mx_valid`**, **0 `verified`**, average pattern confidence
**71.3%**. Six earlier `invalid` rows came from one wrong domain (Zepto); it was corrected to
`zeptonow.com` and the graph re-checked.

**Cost per 1,000 founders** (public list prices, December 2026, $1 ≈ ₹90):

| Path | Cash per 1,000 | What it proves |
|---|---:|---|
| Pattern + MX in-house | ~$0–2 compute | Domain accepts mail |
| MillionVerifier | $3.90 (10k) → $0.45 (1M) | Mailbox valid / risky / invalid |
| ZeroBounce | $12.90 (10k) → $3.20 (1M) | Mailbox valid / risky / invalid |
| Hunter | ~$12–24 | Find + verify |

The expensive part is curation, not verification. A hybrid run — automation plus paid
verification plus human review of the top 100 — costs about 20–30 hours per 1,000 plus $5–20 in
cash. **Marginal cash cost per 1,000: ~$5–10. Fully loaded and human-reviewed: ~$100–200.**

---

## Matching and personalisation

The profile is a set of structured facts, not a blob of CV text: education, experience, projects,
skills, interests, languages, hometown, targets. The user sees and corrects them before ranking.

The score starts at 52 and adds:

| Signal | Max | Signal | Max |
|---|---:|---|---:|
| Same campus | 30 | Same hometown | 8 |
| Shared prior company | 20 | City fit | 4 |
| Sector / sub-sector | 14 | Shared language | 4 |
| Skill overlap | 12 | Decision-maker role | 3 |
| Text adjacency (TF-IDF) | ~10 | Stage fit | 3 |

Raw total is scaled to **50–98**: `clamp(52 + raw × 0.53, 50, 98)`. Each match stores its full
breakdown and up to four reason chips. The weighting is deliberately rare-tie-first: a shared
campus (30) outranks any combination of generic sector and skill overlap.

**Top matches in the demo:** Paras Chopra 90.5, Ankit Mehrotra 90.3, Vijay Shekhar Sharma 86.1 —
all DTU, all matched on campus before anything else.

**The email is template-first.** Fixed parts come from facts: name, one-line proof, why this
company, the ask, the sign-off. The model rewrites only the connection sentence, 18–34 words,
under a prompt that forbids inventing a meeting, employer, post, metric, or personal detail. A
validator rejects digits, third person, claimed prior contact, or an ungrounded claim, and falls
back to the deterministic sentence. Result: 90–130 words, one ask, no "I hope this email finds
you well".

---

## Tools and AI used

| Tool | Use |
|---|---|
| Next.js 16.5, React 19.3, Tailwind 4 | App and design system |
| Prisma 6.19 + SQLite / Postgres | Data model and seed |
| OpenRouter free models | CV extraction, connection rewrites |
| unpdf, mammoth | PDF/DOCX text extraction |
| Nodemailer + Brevo / Ethereal | Test sends only |
| Vercel, GitHub, Google Docs, Loom | Hosting, source, doc, walkthrough |
| OpenCode + DeepSeek V4.1 | Agentic coding and QA |

AI does exactly two narrow jobs, both with deterministic fallbacks. It does **not** invent emails,
invent education, choose recipients, or send mail. Every model call is logged with prompt hash,
model, latency, and token counts, and falls through Gemma 4 31B → Nemotron 3 Ultra → Flint 1.1 →
template. The shipped demo was verified with **no OpenRouter key**, so reviewers can judge it
without a credit card.

---

## Tech stack and architecture

Next.js App Router + TypeScript + Tailwind 4; Prisma with SQLite locally and Postgres on Neon;
Vercel hosting; Brevo SMTP; zod validation. One language, one deploy.

```
browser → Next.js server → Prisma → SQLite/Postgres
   ├── /api/upload   → unpdf/mammoth → parser → optional LLM → profile
   ├── /api/profile  → deterministic scorer → matches stored
   ├── compose       → template + optional sentence → draft
   ├── /api/send-test→ four guard checks → Brevo / Ethereal / outbox
   └── /api/outreach → status transition + event log
```

Eight models: `User`, `Startup`, `Person`, `EmailCandidate`, `Match`, `EmailDraft`,
`OutreachEvent`, `AiRun`. Anonymous httpOnly cookie sessions — no passwords. Arrays are stored as
JSON strings so SQLite and Postgres behave identically.

**The send guard, in order:** the address must match `TEST_RECIPIENT` if set → it must not be a
known founder address → it must not be on the target company's domain → real SMTP is refused
when `TEST_RECIPIENT` is empty. Test subjects are prefixed `[TEST]` and logged separately from
manual outreach.

---

## Costs

**Build and demo: ₹0.** Every service is on a free tier: Vercel Hobby, Neon Free, OpenRouter free
models, Brevo 300/day, GitHub, Docs, Loom.

At 1,000 active users/month (20 matches and 5 drafts each):

| Line item | Monthly |
|---|---:|
| Vercel Pro + Neon Launch | $39 |
| LLM (paid; free models + caching can be $0) | $10–30 |
| Email / SMTP | $0–15 |
| Verification (on demand, top slice) | $2–9 |
| Monitoring | $0–20 |
| **Total** | **~$50–110** |

At 10,000 users, roughly $300–700/month. Cost is dominated by verification and human review, not
inference — which is why the product verifies the top 100 on demand instead of pre-verifying the
whole graph.

---

## Limitations and trade-offs

- **55 startups, not 2,200.** Deliberate: provenance and a complete loop over fake scale.
- **`mx_valid` is not `verified`.** Ownership is unproven and the UI never hides it.
- **Coverage gaps are real.** Education 57%, hometown 7.5%, LinkedIn 0%. Thin-data founders rank
  worse, by design rather than by silent guessing.
- **No live inbox sync.** Replies are marked manually; the tracker is a pipeline, not a mail
  client.
- **Rules + TF-IDF, not embeddings or learning-to-rank.** Explainable and cheap, less semantic.
- **The keyless demo is ephemeral.** A SQLite snapshot in `/tmp`; durable multi-visitor state
  needs Neon, and the repo is ready for that switch.
- **Deliverability is not production-grade.** A real launch needs a separate domain, warm-up,
  SPF/DKIM/DMARC, and compliance. The assignment forbids real sends, so I did not build a sender
  that could be misused.

The trade-off I would revisit first: replacing the hand-curated graph with a semi-automated
enrichment pipeline that keeps provenance.

---

## Beyond the product (brownie points)

The product I would build is the **trust layer for early-career outreach in India**, not another
blaster.

- **Warm paths:** alumni, investors, portfolio companies, mutual connections — ranked by rarity.
  A shared college is a better reason than a shared industry.
- **Signals:** funding, hiring posts, launches, interviews. Trigger a relevant email at the right
  moment instead of a generic "congrats on the funding".
- **Reply intelligence:** Gmail/IMAP sync, reply classification, follow-ups, and a learning-to-rank
  loop trained on what actually got answers.
- **Verification as a feature, not a secret:** provider waterfall, catch-all resolution, bounce
  feedback, suppression lists, and a confidence score that improves with every send.
- **Metrics that matter:** positive replies per 100 reviewed emails — not emails sent.

If I owned the roadmap, the first three bets would be: make every claim traceable to a source,
make verification a first-class part of the UI, and close the reply loop so ranking learns from
what worked. The email writer is a commodity; the India founder graph and the feedback loop are
not.

---

*Built for the Proofr internship assignment, December 2026. No founder was contacted.*
