<div align="center">

<img src="screenshots/01-landing-hero.png" alt="Coldstart landing page" width="100%" />

# Coldstart

**Cold emails, without the cold start.**

A cold-emailing tool for the Indian startup ecosystem. Upload a CV, get a ranked shortlist of
founders worth writing to, read why each one surfaced, and draft a short email built on one
true connection — then send a test to yourself and track the outreach.

Built by **Krish Aggarwal** for the Proofr internship assignment.

[One-click deploy](https://vercel.com/new/clone?repository-url=https://github.com/powerxranger/coldstart) · [GitHub](https://github.com/powerxranger/coldstart) · [Methodology](docs/methodology.md) · [Loom walkthrough](docs/loom-script.md)

</div>

> **Hosted demo.** Click **One-click deploy**, authorize Vercel, and accept the defaults. No
> environment variables or database are required for the demo: the seeded SQLite snapshot is
> copied to `/tmp` on first request. Vercel gives you a URL in about two minutes. For durable
> state and a private demo workspace per visitor, add a free Neon `DATABASE_URL` and set the
> build command to `npm run build:prod`.

> **Test mode by design.** Coldstart cannot email a founder. The only address it will deliver
> to is the one configured in `TEST_RECIPIENT` (or, locally, an Ethereal sandbox inbox).
> See [the send guard](#the-send-guard) for the exact checks.

---

## Why this exists

The brief asks for a working cold-emailing tool for Indian startups. The hard part is not
sending email — it is earning the right to send one. An early-career builder does not need
another 200-million-contact database. They need a small, trustworthy answer to three questions:

1. **Who is worth writing to?**
2. **Why me?**
3. **What do I say that is true?**

Coldstart answers those three questions and stops. It does not auto-send, sequence, scrape
LinkedIn, or pretend a guessed email is verified.

## The flow

| Step | What happens | Where |
|---|---|---|
| 1. Add your CV | PDF, DOCX, TXT or Markdown. The parser extracts facts; the user reviews every field. | `/profile` |
| 2. See the graph | 55 Indian startups and 107 founders, ranked against the profile with reasons and a score breakdown. | `/people` |
| 3. Read a person | Public bio, education, prior companies, startup snapshot, shared signals, and labelled email candidates. | `/people/[slug]` |
| 4. Write the email | A deterministic 90–130-word template plus one optional AI connection sentence, fully editable. | `/people/[slug]/compose` |
| 5. Test send | A real email to your own inbox via Brevo, an Ethereal preview link, or a local outbox file. | Compose page |
| 6. Track it | Draft → test sent → sent manually → replied / no reply / archived, with an event log and JSON export. | `/outreach` |
| 7. Inspect the data | Coverage, sources, MX results, quality gates, and known gaps. | `/data-health` |

### Screenshots

| Dashboard | Ranked founders |
|---|---|
| ![Dashboard](screenshots/03-dashboard.png) | ![People](screenshots/04-people.png) |

| Founder profile | Compose + test send |
|---|---|
| ![Person](screenshots/05-person.png) | ![Compose](screenshots/06-compose.png) |

| Profile editor | Data health |
|---|---|
| ![Profile](screenshots/07-profile.png) | ![Data health](screenshots/09-data-health.png) |

## What makes it different

### 1. An owned, sourced India graph — not a global contact dump

The seed contains **55 startups, 107 founders, 10 sectors and 9 cities**. Every startup and
founder row carries a `sourceUrl`, `sourceName`, and `lastVerifiedAt`. The data was compiled
from public company pages, Wikipedia company entries, Inc42, founder interviews, and public
alumni material. No LinkedIn scraping, no purchased contact database, no login-walled pages.

The **/data-health** page is the receipt: sector/city/stage mix, coverage bars, source mix,
MX results, and a list of what the data is *not*.

### 2. Explainable matching

The ranker is deterministic and auditable. It starts at a base score of 52 and adds:

| Signal | Max points | Why |
|---|---:|---|
| Same campus | 30 | The strongest cold-email reason in India |
| Shared prior company | 20 | A real shared context |
| Sector / sub-sector overlap | 14 | What the company works on |
| Skill overlap | 12 | What the founder values |
| Same hometown | 8 | Rare and human |
| City fit | 4 | Practical for coffee / internships |
| Shared language | 4 | A natural opener |
| Decision-maker role | 3 | Founder / CTO / CEO |
| Stage fit | 3 | The profile's target stage |
| TF-IDF text adjacency | ~10 | Semantic overlap without an embedding bill |

The raw points are scaled into a 50–98 score. Every match stores its full breakdown and up to
four reason cards. A shared campus always beats a generic "AI is interesting" overlap — which
is exactly why the demo's top three are DTU founders.

### 3. One grounded AI sentence, not an AI essay

The email is a template filled from structured facts: intro, proof point, why this company,
one question, one opt-out, signature. The model is allowed to rewrite **only the connection
sentence**, with the matched signal and the profile as its entire world.

The generated sentence is rejected if it:

- is outside 30–240 characters, or contains digits;
- is not first-person;
- claims a meeting, a prior collaboration, a post, a podcast, or a tweet;
- is identical to the deterministic fallback.

If the model is unavailable, rate-limited, or fails validation, the template sentence is used.
The app never needs an API key to work. Every call and fallback is logged in `AiRun`.

### 4. Email confidence is visible, not hidden

Every candidate address is labelled:

| Label | Meaning |
|---|---|
| `verified` | A paid provider says the inbox is deliverable |
| `mx_valid` | The domain publishes a valid MX record — proves the domain, not the person |
| `guessed` | A generated pattern that has not been DNS-checked |
| `risky` | Catch-all domain, or a provider flagged it |
| `invalid` | No MX record, or a provider says undeliverable |

The current seed has **321 candidates, all `mx_valid`**, generated from public name/domain
patterns and checked against DNS. **Zero provider credits were spent**, so no address claims
to be `verified`. The methodology doc explains the paid path and cost per 1,000.

### 5. Test-safe by construction

This is not a disclaimer buried in a footer. It is enforced in the API.

## The send guard

`POST /api/send-test` runs these checks before SMTP is reached:

1. **Known founder addresses are rejected.** If the recipient matches any `EmailCandidate`
   for that person, return `403`.
2. **The target company's domain is blocked.** If the recipient's domain equals the startup
   domain, return `403`.
3. **When `TEST_RECIPIENT` is set, it is an allowlist of one.** Any other address returns
   `403`.
4. **Real SMTP cannot run without an allowlist.** If SMTP is configured and
   `TEST_RECIPIENT` is empty, return `400`.

Every test subject is prefixed `[TEST]`, every send is logged as `test_sent` (not outreach),
and the UI never autofills a founder address. The local fallback chain is:

```
Brevo SMTP (only with TEST_RECIPIENT)
  → Ethereal sandbox (preview URL, no real delivery)
    → local outbox JSON + HTML in public/outbox
```

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16.5 (App Router), React 19.3, TypeScript |
| Styling | Tailwind CSS 4, custom design system, Instrument Serif + Manrope + JetBrains Mono |
| Data | Prisma 6.19 — SQLite locally, Postgres/Neon in production |
| AI | OpenRouter free models: Gemma 4 31B → Nemotron 3 Ultra → Flint 1.1, with deterministic fallbacks |
| CV parsing | `unpdf` (PDF), `mammoth` (DOCX), plus a hand-written heuristic parser |
| Email | Nodemailer + Brevo SMTP; Ethereal and local-outbox fallbacks |
| Validation | zod |
| UI | lucide-react, sonner |
| Hosting | Vercel Hobby (free) |

### Architecture

```mermaid
flowchart LR
  B[Browser] --> N[Next.js 16 on Vercel]
  N --> S[Anonymous cookie session]
  N --> P[Prisma]
  P --> DB[(SQLite local / Postgres on Neon)]
  N --> F[unpdf / mammoth]
  N --> AI[OpenRouter free models]
  N --> SMTP[Brevo SMTP / Ethereal / outbox]
  N --> V[Email verification: syntax + MX + optional provider]
```

### Data model

`User` (cookie-scoped profile and targets) · `Startup` · `Person` · `EmailCandidate` · `Match`
· `EmailDraft` · `OutreachEvent` · `AiRun`.

The local SQLite schema stores arrays and objects as JSON strings; the Postgres schema keeps
the same shape so both databases behave identically.

## Run it locally

Requires Node 20+ and npm. No keys needed.

```bash
git clone https://github.com/powerxranger/coldstart.git
cd coldstart
npm install
npm run setup     # create .env, generate Prisma, push SQLite, seed 55 startups
npm run dev       # http://localhost:3000
```

`npm run setup` is safe to re-run. To reset the graph at any time:

```bash
npm run db:seed          # wipes user data and reseeds the demo
npm run verify:emails    # re-checks MX for every domain
npm run db:studio        # inspect the database
```

A sample CV is included at [`public/sample-cv.txt`](public/sample-cv.txt) if you want to test
the upload flow without using a real resume.

### Environment variables

Copy `.env.example` to `.env` and fill only what you need.

| Variable | Required | What it does |
|---|---|---|
| `DATABASE_URL` | Local / production | `file:./dev.db` locally; a Neon Postgres URL in production. The keyless Vercel demo falls back to a bundled SQLite snapshot. |
| `OPENROUTER_API_KEY` | No | Enables AI CV extraction and connection rewrites |
| `OPENROUTER_MODEL` | No | Preferred free model; falls back through three models |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | No | Brevo SMTP for real test sends |
| `SMTP_FROM` | No | From address for test sends |
| `TEST_RECIPIENT` | No | Hard allowlist of one; **required** before real SMTP is enabled |
| `MILLIONVERIFIER_API_KEY` | No | Optional per-address inbox verification |
| `NEXT_PUBLIC_APP_URL` | No | Canonical URL used in metadata and OpenRouter headers |

Without any optional keys the app is fully functional: heuristic CV parsing, template
emails, Ethereal test sends, and SQLite.

## Deploy to production (free)

### Fast path: one-click Vercel demo, zero keys

1. Open the [one-click import](https://vercel.com/new/clone?repository-url=https://github.com/powerxranger/coldstart).
2. Authorize Vercel and accept the defaults. Do **not** add environment variables.
3. Deploy. Vercel builds the repo and gives you a public URL.

This path runs on a seeded SQLite snapshot copied to `/tmp` on the first request. It needs no
database and no API key. The trade-off: state is per serverless instance and resets on a cold
start, and all visitors share the same demo workspace. The dashboard says so in that mode.
Test sends use Ethereal unless you add SMTP.

### Durable path: Vercel + Neon, private demo clones

1. Create a free **Neon** project and copy the pooled Postgres connection string.
2. Import this repo into Vercel.
3. Set the environment variables above, with `DATABASE_URL` pointing at Neon and
   `TEST_RECIPIENT` set to your own inbox.
4. Set the build command to `npm run build:prod` (it regenerates Prisma against the Postgres
   schema).
5. Push the schema and seed once from your machine:

   ```powershell
   $env:DATABASE_URL="postgresql://..."
   npm run db:postgres:push
   npm run db:postgres:generate
   npm run db:seed
   ```

6. Deploy. The first visit to `/api/demo` clones a private demo workspace for that browser, so
   evaluators do not see each other's edits.

> The repo intentionally does not commit a live URL, because Vercel requires the owner to
> authorize the deployment. The one-click import above is the shortest path; paste the URL it
> gives you into the Tally form and the methodology doc.

## Project layout

```
data/                    Seven sourced JSON files: startups, founders, signals
prisma/
  schema.prisma          Local SQLite schema
  schema.postgres.prisma Production Postgres schema
  seed.ts                Idempotent seed + demo user, matches, drafts
scripts/
  setup.mjs              One-command local setup
  verify-emails.ts       DNS MX verification for every domain
  screenshots.mjs        Puppeteer screenshot capture
src/
  app/
    page.tsx             Landing page
    (app)/               Dashboard, people, profile, compose, outreach, data health, settings
    api/                 session, demo, profile, upload, draft, connection, send-test,
                         outreach, verify-email, export
  components/            Design system, match cards, profile form, compose editor, outreach board
  lib/
    matching.ts          Deterministic ranker + reason cards + connection builder
    email.ts             Template, grounded facts, HTML email
    verification.ts      Syntax, MX, provider waterfall
    ai.ts                OpenRouter chain, validation, AiRun logging
    cv.ts                Heuristic CV extraction + AI merge
    seed-data.ts         Dataset loading and demo seeding
docs/
  methodology.md         The nine-section methodology (canonical text)
  methodology-google-doc.html  Styled copy-paste version for Google Docs
  google-doc.md          Paste-ready instructions for publishing the Doc
  loom-script.md         A timed walkthrough script
  submission-checklist.md
screenshots/             Desktop and mobile captures
```

## Quality checks

```bash
npm run typecheck     # tsc --noEmit
npm run lint          # eslint
npm run build         # Next production build
npm run verify:emails # DNS MX check for all 321 candidates
```

The build in this repo passes with Next.js 16.5 and TypeScript strict mode. The send guard is
covered by an end-to-end check: a request to a founder's candidate address and a request to
the company domain both return `403`; a request to the test inbox returns `200` with an
Ethereal preview URL.

## Known limitations

- **55 startups, 107 founders.** Deliberately small and auditable. This is a proof of method,
  not market coverage.
- **Email ownership is unproven.** All 321 addresses are `mx_valid`, not `verified`. A paid
  provider or SMTP RCB probe is the next step.
- **Coverage gaps are visible.** Education is recorded for 61/107 founders, hometown for 8/107,
  LinkedIn for 0/107. Missing data is shown as missing rather than invented.
- **Rules + TF-IDF, not embeddings.** Explainable and cheap; less semantic than a learned
  ranker.
- **No inbox sync.** Replies are logged manually. Gmail/IMAP sync is the next engineering step.
- **No auth, teams, sequences, scheduling, or bulk send.** Test-only is a product decision,
  not an unfinished button.
- **Free model rate limits.** The deterministic template is always available; the UI shows
  when a fallback was used.
- **Deliverability is not production-grade.** Real sending would need a separate domain,
  SPF/DKIM/DMARC, warm-up, bounce suppression, and unsubscribe handling.

The methodology doc expands on each trade-off and what I would build next.

## Documentation

- [Methodology](docs/methodology.md) — approach, data sourcing, email finding, matching,
  tools, architecture, costs, limitations, beyond the product.
- [Loom script](docs/loom-script.md) — a 3-minute walkthrough with exact clicks.
- [Submission checklist](docs/submission-checklist.md) — links, accounts, and pre-submit QA.

## Credits

Design and build by Krish Aggarwal. Fonts: Instrument Serif, Manrope, JetBrains Mono (Google
Fonts). Data compiled from public sources listed per row in `data/`. No founder was contacted
in the making of this project.
