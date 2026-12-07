# Coldstart — submission checklist

Use this as the last pass before the Tally form. The assignment deadline is **Monday, 7 December
2026, 6:00 PM IST**.

## 1. Links to submit

| Item | Where it lives | Status |
|---|---|---|
| Hosted tool | **https://coldstart-delta.vercel.app** | [x] |
| GitHub repository | https://github.com/powerxranger/coldstart | [x] |
| Methodology Google Doc | Public Doc, "Anyone with the link → Viewer" | [ ] |
| Loom walkthrough | Loom share URL, public | [ ] |

> The app is deployed and public. Open <https://coldstart-delta.vercel.app>, click **Explore the
> demo**, and the seeded workspace loads with no login and no keys. Only the Google Doc, Loom,
> and Tally form remain.

## 2. Accounts and keys

- [x] **Vercel** — account connected; project `krish-8f26/coldstart` is deployed.
- [ ] **Google** — create the public Doc from `docs/methodology-google-doc.html`.
- [ ] **Loom** — record from `docs/loom-script.md`.
- [ ] **Brevo** — optional, only if you want a real test email to your own inbox.
- [ ] **OpenRouter** — optional, only if you want live AI rewrites instead of the fallback.
- [ ] **Neon** — optional, only if you want durable state and private demo clones.
- [ ] **MillionVerifier** — optional, only if you want paid inbox verification.

The demo needs none of the optional keys. Test sends use an Ethereal sandbox preview and return a
URL; the app never sends to a founder.

## 3. Deployment (already live)

- Hosted app: <https://coldstart-delta.vercel.app>
- Vercel project: <https://vercel.com/krish-8f26/coldstart>
- Redeploy from this folder with `npx vercel --prod --yes`.
- Optional durable upgrade: add a free Neon `DATABASE_URL`, set the build command to
  `npm run build:prod`, and use these environment variables:

   - `DATABASE_URL` = Neon pooled Postgres URL
   - `TEST_RECIPIENT` = your own inbox (required before SMTP)
   - `SMTP_HOST` = `smtp-relay.brevo.com`
   - `SMTP_PORT` = `587`
   - `SMTP_USER` = Brevo SMTP login
   - `SMTP_PASS` = Brevo SMTP key
   - `SMTP_FROM` = `Coldstart <your-verified-sender>`
   - `OPENROUTER_API_KEY` = optional
   - `OPENROUTER_MODEL` = `google/gemma-4-31b-it:free`
   - `NEXT_PUBLIC_APP_URL` = `https://your-project.vercel.app`

1. For the Neon path, push the Postgres schema and seed once:

   ```powershell
   $env:DATABASE_URL="postgresql://..."
   npm run db:postgres:push
   npm run db:postgres:generate
   npm run db:seed
   ```

2. Redeploy. Open `/api/demo` through the **Explore the live demo** button.
3. Verify:
   - [ ] Dashboard loads with 107 matches.
   - [ ] People list shows top DTU founders.
   - [ ] Person page shows email confidence labels.
   - [ ] Compose loads a draft.
   - [ ] Test send returns a success message and a preview (Ethereal) or a real `[TEST]` email
         arrives at `TEST_RECIPIENT` (Brevo).
   - [ ] Outreach shows the test event.
   - [ ] Data health shows 55/107/321 and 321 `mx_valid`.
   - [ ] A crafted request to a founder address or company domain returns `403`.

> **Temporary deployment without Neon:** the repo includes a snapshot fallback for Vercel. It
> copies `prisma/demo.db` to `/tmp` at runtime. This is fine for a single reviewer but state is
> per-instance and resets on cold start. Use Neon for the real submission.

## 4. Public Google Doc

1. Go to [docs.new](https://docs.new).
2. Title: **Coldstart — Methodology**.
3. Paste the content of `docs/methodology.md` (start at the title, end at the footer).
4. Fix the live demo / GitHub / Loom links in the header.
5. Format the nine headings as Heading 1, in this exact order:
   - Approach
   - Data sourcing
   - Email-finding method
   - Matching and personalisation
   - Tools and AI used
   - Tech stack and architecture
   - Costs
   - Limitations and trade-offs
   - Beyond the product (brownie points)
6. Insert 2–3 screenshots (dashboard, compose, data health) if there is room.
7. **Share → Anyone with the link → Viewer → Copy link.**
8. Open the link in a private window to confirm it is public.

## 5. Loom

- [ ] Follow `docs/loom-script.md`.
- [ ] Keep it under 4 minutes.
- [ ] Show the send guard and the test-only behaviour.
- [ ] Set the Loom privacy to "Anyone with the link can view".
- [ ] Watch the recording once with sound.

## 6. Pre-submit QA

Run from a clean clone:

```bash
npm install
npm run setup
npm run typecheck
npm run build
npm run verify:emails
```

Then:

- [ ] `npm run setup` creates `.env`, pushes SQLite, seeds 55/107/321.
- [ ] Demo button loads a private workspace and redirects to `/dashboard`.
- [ ] Profile page saves and re-ranks without a key.
- [ ] CV upload works with `public/sample-cv.txt` (or a real PDF).
- [ ] Draft save, AI fallback, and test send all work.
- [ ] Outreach status changes persist and the audit trail grows.
- [ ] `/api/export` downloads valid JSON.
- [ ] The 404 page and error page are styled.
- [ ] Mobile layout works at 390 px: landing, people, compose.
- [ ] No console errors in the browser.
- [ ] `git status` does not include `.env`, `prisma/dev.db`, or `public/outbox`.
- [ ] The README screenshot links resolve on GitHub.
- [ ] The repo is public and has a description, topics, and the live link.

## 7. Security checks

- [ ] `.env` is gitignored; only `.env.example` is committed.
- [ ] No API keys, SMTP passwords, or personal tokens in the repo or screenshots.
- [ ] `TEST_RECIPIENT` is your own inbox, not a founder's.
- [ ] Send guard returns `403` for a founder candidate and for the company domain.
- [ ] The app never autofills a founder address in the test-send field.
- [ ] The test subject is prefixed `[TEST]`.
- [ ] No real founder was emailed during development. This is true: all sends went to
      `aggarwalkrish28@gmail.com` through Ethereal, or to a local outbox.

## 8. Tally form

- [ ] Hosted tool link
- [ ] GitHub repository link
- [ ] Public methodology Google Doc link
- [ ] Loom link
- [ ] Name / email / college details as requested
- [ ] Submit before **6:00 PM IST**; internal target **5:00 PM**

## 9. After submission

- [ ] Keep the Vercel deployment up; do not delete the Neon project.
- [ ] Save the Tally confirmation.
- [ ] Send the links to yourself in an email so they are easy to find.
- [ ] If asked for a follow-up, link the GitHub issues or the methodology's "Beyond" section.
