# RadBoard CBT

A computer-based test (CBT) website for practising past radiography board exam questions.

## Run it

```bash
npm install
npm run db:migrate # creates the app tables in Neon (safe to re-run)
npm run dev        # http://localhost:3000
npm run build      # checks the question bank first, then builds
```

## Pages

| Route | What it is |
| --- | --- |
| `/` | Landing page |
| `/sign-up`, `/sign-in` | Email and password accounts (Neon Auth). `/start` redirects to `/sign-up` |
| `/dashboard` | Welcome banner, stats, per-subject mocks, quick-start papers, topic mastery, recent results |
| `/setup` | Smart-coach suggestions, presets, and a rule builder: marking, explanations, timer, subjects, topics, count (`?subject=`, `?topic=` or `?plan=<preset or suggestion id>` preselects) |
| `/exam` | The CBT screen: timer, navigator, flag for review, keyboard shortcuts |
| `/results/[id]` | Score, topic breakdown, full answer review, retake missed |
| `/unlock` | The ₦2,000 paywall: pay with Bachs, or re-check a payment |
| `/pay/return` | Where Bachs sends the candidate after checkout; confirms the payment with Bachs |
| `/api/webhooks/bachs` | Signed Bachs webhooks (verified and logged) |

`/dashboard`, `/setup`, `/exam`, `/results` and `/unlock` need a signed-in account: `src/proxy.ts` (Neon Auth's middleware) sends signed-out visitors to `/sign-in?next=…`. The CBT pages also need paid access: the `(app)` and `(cbt)` layouts wrap them in `PaidGate`, which sends unpaid accounts to `/unlock`.

## Payments (Bachs)

The CBT unlocks with one payment of ₦2,000 (`site.price` in `src/lib/site.ts`) through [Bachs](https://docs.bachs.io) hosted checkout. Paid access belongs to the account, so it works on every device.

1. `/unlock` → "Pay ₦2,000 with Bachs" runs `startCheckout` (`src/app/unlock/actions.ts`). It creates a checkout session (amount `"2000.00"` NGN, metadata `product: cbt-unlock`, `user_id`, `candidate`), records it in the `payment` table and redirects to Bachs.
2. Bachs sends the candidate back to `/pay/return?checkout_id=…`. The server fetches that session from Bachs and treats it as paid only if it is `completed` / `succeeded`, our product, in NGN, for at least the full price, **and** it was started by the signed-in account (checked against both the `payment` row and the metadata).
3. Then it sets `candidate.paid_at` (and marks the payment paid) in one transaction.
4. The webhook (`/api/webhooks/bachs`) verifies `X-Bachs-Signature-V2`, re-fetches the checkout from Bachs and fulfils the same way, so access is granted even if the redirect back is lost. It returns 500 on temporary failures so Bachs retries.
5. "I've paid, check my payment" on `/unlock` re-checks the account's latest checkout by hand.

Bachs refuses `localhost` return URLs even in sandbox, so test locally through a tunnel and set `PUBLIC_BASE_URL` to it. Sandbox cards: any number succeeds except `4000000000000002` (declined), `4000000000009995` (insufficient funds), `4000000000000069` (expired), `4000000000000119` (processing error).

## Accounts and data (Neon)

- **Sign-in** is [Neon Auth](https://neon.com/docs/auth/overview) (Neon's hosted Better Auth). Users and sessions live in the `neon_auth` schema, managed by Neon; `src/lib/auth/server.ts` creates the client, `src/app/api/auth/[...path]` proxies its API, and the sign-in/up/out server actions are in `src/app/actions.ts`.
- **App tables** are in `db/schema.sql`, applied with `npm run db:migrate`: `candidate` (one row per account: candidate number and `paid_at`) and `payment` (every Bachs checkout). `src/lib/account.ts` reads the signed-in account plus its candidate row.
- **Saved progress** (papers, scores, mastery) is still in the browser's localStorage under `radboard:v1:<candidate number>`, in `src/lib/store.ts`. A guest who signs up in the same browser keeps their candidate number, so their history carries over. Moving progress into the database is the next step for full cross-device history.
- Neon's free compute sleeps after 5 idle minutes; the first query after that takes about half a second while it wakes.

## Environment

Copy `.env.example` to `.env.local`. You need `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` (for migrations) from the Neon console, `NEON_AUTH_BASE_URL` (Neon console > Auth), `NEON_AUTH_COOKIE_SECRET` (32+ random characters: `openssl rand -base64 32`, also needed at build time), `BACHS_SECRET_KEY`, `BACHS_WEBHOOK_SECRET` and `PUBLIC_BASE_URL`. In production, add the site's domain to the branch's trusted domains in Neon Auth, or sign-up fails with "Invalid origin".

## Adding questions

Questions live in `src/data/questions.json`. Add an entry to the end:

```json
{
  "id": 411,
  "topic": "ct",
  "question": "Question text",
  "options": { "A": "First", "B": "Second", "C": "Third", "D": "Fourth" },
  "answer": ["B"],
  "explanation": "Why B is right.",
  "reference": "Textbook, chapter",
  "papers": ["A1"],
  "confidence": "high"
}
```

- `id` must be new and never reused: saved results point at it. `npm run validate` prints the next free id.
- `topic` is an id from `src/data/topics.json`; every topic belongs to a subject in `src/data/subjects.json` (the five papers of the professional exam), and that is how a question gets its subject.
- `papers` are codes from `src/data/papers.json`. Add new topics, subjects or papers there first.
- An optional `note` is shown to students under the explanation, e.g. when the printed key disagrees with the textbook answer.
- `answer` lists the accepted letters. More than one means any of them scores. An empty list marks a flawed item that is never served.
- `confidence` is `high`, `medium` or `low`. Low-confidence items show a warning and can be skipped in setup.
- `note` is optional.

Run `npm run validate` to check the file. The build runs it too and stops if anything is wrong.

## Where the questions came from

The 1,922 questions come from RRBN second professional past papers (2021–2025) from about 20 universities, photographed or scanned by students. They were transcribed, de-duplicated across copies and paper types, and each answer was checked against standard textbooks. Students' marks and printed keys were treated as evidence, not as truth. `confidence` is `low` for items that are ambiguous in the source, and `note` explains any disagreement with a printed key.

## Design

Charcoal and lime on warm greys, following the Videmy education landing page on Dribbble: charcoal pill buttons and dark highlight cards (`--brand` / `--charcoal`), lime icon tiles and tags (`--lime: #e7f056`), warm-grey cards (`--surface-2`), a pale sky gradient behind hero panels (`.sky`), and large rounded section corners. Dark mode swaps to charcoal surfaces with lime as the primary action colour. Type is General Sans (Fontshare, free licence), self-hosted from `src/fonts` and used at medium weight for headings. Tokens and the `btn-*`, `card`, `chip`, `.tile` and `.sky` helpers are in `src/app/globals.css`.

Landing-page motion uses GSAP (`src/components/landing/LandingMotion.tsx`), driven by `data-hero`, `data-tile`, `data-reveal`, `data-count` and `data-parallax` attributes, and switched off for visitors who prefer reduced motion. Photos in `public/images` are from Unsplash (free licence).

## Settings

The site name, tagline and the practice target score are in `src/lib/site.ts`.
