# Coldstart — Loom walkthrough script

**Target length:** 3:30–4:00. Record at 1080p or 1440p, browser at 100% zoom, clean desktop.
Use the live app at <https://coldstart-delta.vercel.app>; the same flow works locally with
`npm run dev`.

**Before recording**

- Open a private browser window so the demo starts from a clean session.
- Have the landing page loaded at `/`.
- Have a second tab ready at `/data-health`, and a third at the GitHub repo or methodology doc.
- Do **not** show `.env`, API keys, or a real founder's private contact details.
- For the test send, use your own inbox. The app prefixes the subject with `[TEST]`.

---

## 0:00 — 0:20 · The problem

**Show:** landing hero.

**Say:**

> "Most cold-email tools start with a database of 200 million contacts and ask you to blast.
> Coldstart starts with a CV and asks a narrower question: which Indian startup founders are
> actually worth writing to, and what can I truthfully say to them? I'm Krish, and this is
> Coldstart."

## 0:20 — 0:50 · Live demo

**Do:** open <https://coldstart-delta.vercel.app> and click **Explore the live demo**.

**Show:** dashboard.

**Say:**

> "The demo loads Krish's profile — DTU IT '26, full-stack and AI, most recently at
> Researchspace — plus a ranked shortlist of 107 founders. No login, no key, no setup. Everything
> you see is backed by the seed data in the repo."

## 0:50 — 1:35 · Ranked people with reasons

**Do:** click **Matches** in the sidebar. Scroll the top cards.

**Say:**

> "The ranker is deterministic and explainable. A shared campus is worth 30 points, a shared
> prior company 20, sector 14, skills 12. That's why the top three are DTU founders: Paras Chopra
> at Wingify, Ankit Mehrotra at Dineout, and Vijay Shekhar Sharma at Paytm. Every card shows the
> reasons and a score breakdown, not just a black-box percentage."

**Do:** use a filter, e.g. sector **Fintech** or city **Bengaluru**, then clear it.

**Say:**

> "Filters narrow by sector, city, stage, and connection type. The list is still ordered by
> match quality."

## 1:35 — 2:05 · The founder profile

**Do:** open **Paras Chopra**.

**Say:**

> "The profile is the evidence layer: public bio, education, prior companies, the startup
> snapshot, and the shared signals. Below that are the email candidates. Every address is
> labelled. These are MX-valid, not verified — the domain accepts mail, but ownership is a
> hypothesis. I don't hide that."

## 2:05 — 2:50 · Compose and edit

**Do:** click **Write the email**.

**Say:**

> "The email is a template filled from structured facts: intro, one proof point, why this
> company, one specific question, one opt-out. The AI is only allowed to rewrite the connection
> sentence — one sentence, anchored to the shared campus fact. With no API key, the deterministic
> version is used. Either way, the user can edit every word."

**Do:** point at the grounded facts panel and the word count. Edit one sentence lightly.

**Say:**

> "The panel shows exactly which facts the draft is allowed to use. If a sentence isn't grounded,
> the app falls back instead of inventing a connection."

## 2:50 — 3:15 · Test send

**Do:** click **Send test to me** (or type your own inbox), send. Open the preview link.

**Say:**

> "This is test-only by construction. The route rejects known founder addresses and the target
> company's domain, and it refuses to use real SMTP unless `TEST_RECIPIENT` is set. Without
> SMTP, it goes to an Ethereal sandbox and gives me a preview link. The subject is prefixed
> `[TEST]`. No founder can be emailed from this app."

**Show:** the Ethereal preview or the local outbox HTML.

## 3:15 — 3:40 · Outreach tracking

**Do:** go to **Outreach**. Show the test-sent row and the event log. Change status to **Replied**
to demonstrate the board.

**Say:**

> "Test sends are logged separately from real outreach. The board tracks draft, test sent, sent
> manually, replied, no reply, and archived, with an audit trail. Export is a JSON download. No
> fake pipeline, no auto-send."

## 3:40 — 4:00 · Data health, safety, and close

**Do:** open **Data health**, scroll to quality gates and known gaps. Then briefly show the repo
or methodology doc.

**Say:**

> "The data page is the receipt: 55 startups, 107 founders, 321 MX-valid patterns, source mix,
> coverage, and the gaps. The methodology doc covers sourcing, email finding, cost per thousand,
> matching weights, and trade-offs. The repo has the seed, the schema, and the send guard. Cold
> emails, without the cold start — thanks for watching."

---

## If something goes wrong

- **Preview link doesn't open:** say "Ethereal preview links expire; the event is still logged"
  and show the outreach row. Do not retry more than once.
- **AI key missing:** say "This is the deterministic fallback, which is the default without a
  key." Never apologise for the fallback; it is a product feature.
- **Slow first load:** keep talking through the page structure; Next.js compiles routes on first
  visit in dev. For a recording, use `npm run build && npm start` or the hosted demo.
- **Test send fails:** check `TEST_RECIPIENT` and SMTP settings; otherwise the local outbox
  appears in `public/outbox`. Show that file instead.

## Recording checklist

- [ ] 1440×900 or 1920×1080, browser 100% zoom.
- [ ] Cursor visible, no notifications.
- [ ] No secrets, no `.env`, no private inbox address if you prefer to hide it.
- [ ] Show the send guard once (settings or the test-send error).
- [ ] End on the methodology or data-health page, not a blank screen.
- [ ] Export the Loom with "Anyone with the link can view".
