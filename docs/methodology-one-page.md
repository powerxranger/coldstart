# Coldstart — Methodology

**A cold-emailing tool for the Indian startup ecosystem**
Built by Krish Aggarwal · [Live demo](https://coldstart-delta.vercel.app) · [GitHub](https://github.com/powerxranger/coldstart)

> Coldstart turns a CV into a ranked shortlist of Indian startup founders, explains every match,
> and drafts a short email around one true connection. **55 startups · 107 founders · 321 email
> candidates · 0 claimed as verified.** It runs with no keys and no LLM, and it cannot email a
> founder.

Numbers measured from the seeded graph on 7 December 2026. Prices are public list prices, before
tax.

---

## Approach

The hard part is not sending email; it is earning the right to send one. So I kept Mapped's spine
— profile, ranked people, person page, draft, track — and changed the substance for Indian
startups.

Four decisions shaped it: **sourced over scraped** (every row has a URL and a date, and missing
data is shown as missing); **one true connection** (the model may rewrite only one sentence,
anchored to a shared fact); **deterministic core** (parsing, ranking, drafting and sending work
without an LLM); **test-safe by construction** (hard allowlist, founder addresses rejected).

I cut auth, teams, inbox sync, sequences, and bulk sending. A complete loop on a small real sample
beats fake scale.

---

## Data sourcing

Public pages only: company sites, Wikipedia, Inc42, YourStory, Entrackr, founder interviews,
accelerator portfolios, public alumni material. No LinkedIn scraping, no login-walled pages. The
seed is hand-curated, not crawled.

| Metric | Value |
|---|---:|
| Startups / founders / candidates | 55 / 107 / 321 |
| Sectors / cities | 10 / 9 |
| Startups with a founder and a unique domain | 55 / 55 |
| Education / hometown / LinkedIn recorded | 57% / 7.5% / 0% |

Selection: India-founded, 10–5,000 people, product- and engineering-led, founder publicly
identifiable. Gaps are published on the Data Health page, not hidden — the matcher treats missing
data as missing.

---

## Email-finding method

I treat an email as a hypothesis, not a fact. Find a public anchor → infer the domain pattern
(`first@`, `first.last@`, `firstlast@`, `f.last@`) → check syntax and MX → optionally verify the
mailbox via a provider → label and disclose (`verified`, `mx_valid`, `guessed`, `risky`,
`invalid`) → let the user confirm.

**Measured: 321/321 `mx_valid`, 0 `verified`, average confidence 71.3%.** MX proves the domain
accepts mail, not that the mailbox exists, and the UI says exactly that. No SMTP probing from the
app's domain: Vercel blocks port 25, and probing at scale is unreliable and unethical.

**Cost per 1,000:** ~$0–2 for pattern + MX compute; $3.90–$0.45 via MillionVerifier depending on
pack size; $12.90–$3.20 via ZeroBounce. Curation dominates: human review of the top 100 is the
real cost. Marginal cash per 1,000 is **~$5–10**; fully loaded and reviewed, **~$100–200**.

---

## Matching and personalisation

The profile is structured facts — education, experience, skills, interests, languages, hometown,
targets — which the user sees and corrects before ranking.

The score starts at 52 and adds: **same campus 30**, shared prior company 20, sector 14, skill
overlap 12, text adjacency ~10, hometown 8, city 4, language 4, decision-maker role 3, stage 3.
Raw total is scaled to **50–98** (`clamp(52 + raw × 0.53, 50, 98)`) and every match stores its
breakdown plus up to four reason chips. Weighting is rare-tie-first: a shared campus outranks any
pile of generic sector and skill overlap. The demo's top three — Paras Chopra 90.5, Ankit Mehrotra
90.3, Vijay Shekhar Sharma 86.1 — are all DTU.

**The email is template-first.** Name, proof, why this company, the ask, and the sign-off come
from facts. The model rewrites only the connection sentence, 18–34 words, forbidden from
inventing a meeting, employer, post, or metric; a validator rejects digits, third person, or
ungrounded claims and falls back to the deterministic line. Result: 90–130 words, one ask, no "I
hope this email finds you well".

---

## Tools and AI used

Next.js 16.5, React 19.3, Tailwind 4, Prisma 6.19 on SQLite/Postgres, OpenRouter free models
(Gemma 4 31B → Nemotron 3 Ultra → Flint 1.1), unpdf/mammoth for files, Nodemailer with Brevo or
Ethereal for test sends, Vercel and GitHub. Coded with OpenCode + DeepSeek V4.1.

AI does two narrow jobs — CV extraction and one-sentence rewrites — both with deterministic
fallbacks. It does not invent emails, invent education, choose recipients, or send mail. Every
call is logged with model, latency and token counts. The shipped demo was verified with **no
OpenRouter key**, so it can be judged without a credit card.

---

## Tech stack and architecture

Next.js App Router + TypeScript + Tailwind; Prisma; Vercel; Brevo SMTP; zod. One language, one
deploy.

```
browser → Next.js server → Prisma → SQLite/Postgres
   ├── /api/upload   → PDF/DOCX → parser → optional LLM → profile
   ├── /api/profile  → deterministic scorer → matches
   ├── compose       → template + optional sentence → draft
   ├── /api/send-test→ four guards → Brevo / Ethereal / outbox
   └── /api/outreach → status + event log
```

Eight models: `User`, `Startup`, `Person`, `EmailCandidate`, `Match`, `EmailDraft`,
`OutreachEvent`, `AiRun`. Anonymous httpOnly cookie sessions, no passwords.

**Send guard, in order:** must match `TEST_RECIPIENT` if set → must not be a known founder address
→ must not be on the target company's domain → real SMTP refused when `TEST_RECIPIENT` is empty.
Test subjects are prefixed `[TEST]` and logged separately from manual outreach.

---

## Costs

**Build and demo: ₹0** — all free tiers. At 1,000 users/month:

| Line item | Monthly |
|---|---:|
| Vercel Pro + Neon Launch | $39 |
| LLM (free models + caching can be $0) | $10–30 |
| Email / SMTP | $0–15 |
| Verification (on demand) | $2–9 |
| Monitoring | $0–20 |
| **Total** | **~$50–110** |

At 10,000 users, ~$300–700/month. Cost is dominated by verification and human review, not
inference — so the product verifies the top 100 on demand instead of the whole graph.

---

## Limitations and trade-offs

- **55 startups, not 2,200.** Provenance and a complete loop over fake scale.
- **`mx_valid` is not `verified`.** Ownership is unproven and the UI never hides it.
- **Coverage gaps are real.** Thin public data means weaker matches for some founders.
- **No inbox sync.** Replies are marked manually; this is a pipeline, not a mail client.
- **Rules + TF-IDF, not embeddings.** Explainable and cheap, less semantic.
- **The keyless demo is ephemeral.** A SQLite snapshot in `/tmp`; Neon is the durable path.
- **Deliverability is not production-grade.** A real launch needs a separate domain, warm-up,
  SPF/DKIM/DMARC. The assignment forbids real sends, so I did not build a sender that could be
  misused.

First thing I would revisit: replacing the hand-curated graph with a semi-automated enrichment
pipeline that keeps provenance.

---

## Beyond the product (brownie points)

The product is the **trust layer for early-career outreach in India**, not another blaster.

- **Warm paths** ranked by rarity: alumni, investors, portfolio companies, mutual connections.
- **Signals:** funding, hiring posts, launches — trigger a relevant email at the right moment.
- **Reply intelligence:** Gmail/IMAP sync, reply classification, and learning-to-rank on what got
  answers.
- **Verification as a feature:** provider waterfall, catch-all resolution, bounce feedback, and a
  confidence score that improves with every send.
- **North star:** positive replies per 100 reviewed emails, not emails sent.

The email writer is a commodity; the India founder graph and the reply loop are not.

---

*Built for the Proofr internship assignment, December 2026. No founder was contacted.*
