# Coldstart

A cold-emailing tool for the Indian startup ecosystem. Upload a CV, get a ranked shortlist of
founders, see why each one surfaced, draft a short email built on one real connection, then send a
test to yourself and track the outreach.

Live demo: **https://coldstart-delta.vercel.app**

Built by Krish Aggarwal for the Proofr internship assignment.

![Dashboard](screenshots/03-dashboard.png)

## What it does

1. **Add a CV.** PDF, DOCX, TXT or Markdown. The parser pulls out education, roles, projects,
   skills and interests; you review and fix every field before anything is scored.
2. **Get a shortlist.** 55 Indian startups and 107 founders, ranked against your profile, with the
   reasons and the score breakdown shown on each card.
3. **Open a person.** Public bio, education, prior companies, startup snapshot, shared signals and
   labelled email candidates.
4. **Write the email.** A 90 to 130 word template filled from facts, with one optional AI
   connection sentence. Everything is editable.
5. **Send a test.** The only address the app will deliver to is your own, set in `TEST_RECIPIENT`.
6. **Track it.** Draft, test sent, sent manually, replied or archived, plus an event log and a JSON
   export.
7. **Check the data.** `/data-health` shows coverage, source mix, MX results and the known gaps.

## Why it is built this way

The hard part of cold email is not sending. It is having a true reason to write.

So the graph is small and sourced rather than large and scraped. Every startup and founder row has
a `sourceUrl` and a `lastVerifiedAt`. Missing data stays missing and is shown on the data health
page, instead of being filled in with something plausible.

Matching is deterministic and readable. The score starts at 52 and adds points for shared campus
(30), shared prior company (20), sector (14), skill overlap (12), text adjacency (about 10),
hometown (8), city (4), language (4), decision-maker role (3) and stage fit (3). The total is
scaled to a 50 to 98 range and stored with its full breakdown. A shared campus always beats a
generic "we both like AI" overlap, which is why the demo's top three founders are all from DTU.

The email is a template, not a generation. The model is allowed to rewrite one sentence, using
only the matched signal and the profile. A validator rejects the sentence if it contains digits,
is not first person, claims a meeting or a prior conversation, or drifts from the grounded facts.
If the model is missing or fails, the deterministic sentence is used. No key is needed for the app
to work.

Email addresses are treated as guesses until proven otherwise. Every candidate is labelled
`verified`, `mx_valid`, `guessed`, `risky` or `invalid`. The current seed has 321 candidates, all
`mx_valid` against a real MX lookup, and none claimed as `verified`, because no paid verification
provider was used. The methodology doc covers the paid path and the cost per 1,000.

## The send guard

`POST /api/send-test` checks the recipient before SMTP is reached:

1. If `TEST_RECIPIENT` is set, the address must match it exactly.
2. Any address belonging to the target founder is rejected with `403`.
3. Any address on the target company's domain is rejected with `403`.
4. If SMTP is configured but `TEST_RECIPIENT` is empty, real sending is refused.

Test subjects are prefixed `[TEST]` and logged as `test_sent`, never as outreach. The transport
chain is Brevo SMTP, then the Ethereal sandbox with a preview link, then a local outbox file.

## Running it locally

Node 20 or newer. No keys required.

```bash
git clone https://github.com/powerxranger/coldstart.git
cd coldstart
npm install
npm run setup     # creates .env, pushes the SQLite schema, seeds the graph
npm run dev
```

`npm run setup` is safe to re-run. Other useful scripts:

```bash
npm run db:seed        # wipe user data and reseed the demo
npm run verify:emails  # re-check MX for every company domain
npm run db:studio      # browse the database
```

There is a sample CV at `public/sample-cv.txt` if you want to try the upload flow.

## Environment variables

Copy `.env.example` to `.env`. Everything except `DATABASE_URL` is optional.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | `file:./dev.db` locally, a Postgres URL in production |
| `OPENROUTER_API_KEY` | Enables AI CV extraction and connection rewrites |
| `OPENROUTER_MODEL` | Preferred free model, with fallbacks |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Brevo SMTP for real test sends |
| `SMTP_FROM` | From address for test sends |
| `TEST_RECIPIENT` | The single address test sends may go to |
| `MILLIONVERIFIER_API_KEY` | Optional per-address verification |
| `NEXT_PUBLIC_APP_URL` | Canonical URL for metadata |

## Stack

- Next.js 16.5 App Router, React 19, TypeScript, Tailwind CSS 4
- Prisma 6 with SQLite locally and Postgres on Neon in production
- OpenRouter free models for CV extraction and one-sentence rewrites, with deterministic fallbacks
- unpdf and mammoth for files, Nodemailer for mail, Brevo or Ethereal for delivery
- Vercel Hobby for hosting

Eight models back the app: `User`, `Startup`, `Person`, `EmailCandidate`, `Match`, `EmailDraft`,
`OutreachEvent` and `AiRun`. Sessions are anonymous httpOnly cookies, so there are no accounts or
passwords. Arrays are stored as JSON strings so SQLite and Postgres behave the same way.

```
data/                  Sourced JSON: startups, founders, signals
prisma/                Schemas, seed, and the demo snapshot
scripts/               Setup, preview and email verification
src/app/               Routes: landing, dashboard, people, profile, outreach, data health
src/app/api/           session, demo, upload, profile, draft, connection, send-test, outreach
src/components/        Design system, match cards, compose editor, outreach board
src/lib/               Matching, email templates, verification, AI chain, CV parsing
screenshots/           Captures used in this README
```

## Deployment

Production runs on Vercel Hobby with **Neon Postgres** (free tier). `DATABASE_URL` holds the
pooled connection string, and the build picks the Postgres schema automatically whenever that
variable starts with `postgres`. Each visitor gets a private copy of the demo workspace, so edits
and test sends do not leak between reviewers.

The database is seeded once, outside the build, so deploys never overwrite live data. To recreate
it:

```bash
$env:DATABASE_URL="postgresql://...@...neon.tech/neondb?sslmode=require"
npm run db:postgres:generate
npx prisma db push --schema=prisma/schema.postgres.prisma
npm run db:seed
```

If `DATABASE_URL` is missing, the app still boots on a bundled SQLite snapshot copied to `/tmp`.
That fallback is enough to browse the demo but writes do not survive a cold start, so it is only
there to keep a fork runnable without provisioning anything.

## Known limitations

- 55 startups and 107 founders. Enough to prove the method, not a market.
- All 321 email candidates are `mx_valid`, not `verified`. Ownership is unproven.
- Education is recorded for 61 of 107 founders, hometown for 8, LinkedIn for none. Thin public
  data means weaker matches for those founders.
- Ranking is rules plus TF-IDF, not embeddings or a learned ranker.
- There is no inbox sync. Replies are logged manually.
- The free LLM tier can rate limit. The deterministic template always still works.
- Real deliverability would need its own domain, warm-up and SPF/DKIM/DMARC. The assignment
  forbids real sends, so none of that was built.

## Methodology

The written methodology, including data sourcing, the email-finding method, costs and trade-offs,
is here: **https://docs.google.com/document/d/1NPXLUvE9cQij4PcRiFYs4hrjQciCCCVFMJh9AyDtayk/edit?usp=sharing**

## Credits

Design and code by Krish Aggarwal. Fonts are Instrument Serif, Manrope and JetBrains Mono from
Google Fonts. Startup and founder facts come from the public pages listed per row in `data/`. No
founder was contacted while building this.
