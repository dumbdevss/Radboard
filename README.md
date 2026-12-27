# RadBoard CBT

A computer-based test (CBT) website for practising past radiography board exam questions.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # checks the question bank first, then builds
```

## Pages

| Route | What it is |
| --- | --- |
| `/` | Landing page |
| `/start` | Creates a guest session (the cookie login) |
| `/dashboard` | Welcome banner, stats, per-subject mocks, quick-start papers, topic mastery, recent results |
| `/setup` | Smart-coach suggestions, presets, and a rule builder: marking, explanations, timer, subjects, topics, count (`?subject=`, `?topic=` or `?plan=<preset or suggestion id>` preselects) |
| `/exam` | The CBT screen: timer, navigator, flag for review, keyboard shortcuts |
| `/results/[id]` | Score, topic breakdown, full answer review, retake missed |
| `/unlock` | The ₦2,000 paywall: pay with Bachs, or re-check a payment |
| `/pay/return` | Where Bachs sends the candidate after checkout; confirms the payment with Bachs |
| `/api/webhooks/bachs` | Signed Bachs webhooks (verified and logged) |

`/dashboard`, `/setup`, `/exam` and `/results` need a guest session and paid access. `src/proxy.ts` sends visitors without a session to `/start`, and visitors who haven't paid to `/unlock`, then back again afterwards.

## Payments (Bachs)

The CBT unlocks with one payment of ₦2,000 (`site.price` in `src/lib/site.ts`) through [Bachs](https://docs.bachs.io) hosted checkout.

1. `/unlock` → "Pay ₦2,000 with Bachs" runs `startCheckout` (`src/app/unlock/actions.ts`). It creates a checkout session (amount `"2000.00"` NGN, metadata `product: cbt-unlock`), remembers its id in the `rb_checkout` cookie and redirects to Bachs.
2. Bachs sends the candidate back to `/pay/return?checkout_id=…`. The server fetches that session from Bachs and treats it as paid only if it is `completed` / `succeeded`, our product, in NGN, for at least the full price, **and** it is the checkout this browser started.
3. Then it sets `rb_access`, an httpOnly cookie signed with `ACCESS_SECRET` (HMAC-SHA256), valid two years. The proxy checks that signature on every CBT page.
4. If the redirect is lost, "I've paid, check my payment" on `/unlock` re-checks the same checkout.

There is no database yet, so access belongs to the browser that paid (ending a guest session keeps it). The webhook endpoint verifies `X-Bachs-Signature-V2` and logs events for reconciliation; once accounts and a database exist, fulfil from `collection.succeeded` there instead.

Setup: copy `.env.example` to `.env.local` and fill in `BACHS_SECRET_KEY`, `BACHS_WEBHOOK_SECRET`, `ACCESS_SECRET` and `PUBLIC_BASE_URL`. Bachs refuses `localhost` return URLs even in sandbox, so test locally through a tunnel and set `PUBLIC_BASE_URL` to it. Sandbox cards: any number succeeds except `4000000000000002` (declined), `4000000000009995` (insufficient funds), `4000000000000069` (expired), `4000000000000119` (processing error).

## Guest sessions

- Starting a session sets one cookie, `rb_guest` (httpOnly, one year, renewed on every visit). It holds a candidate number such as `RB-7K3Q-92HD` and the optional name. That cookie is the login.
- Exam history is saved in the browser's localStorage under `radboard:v1:<candidate number>`. Everything that reads or writes it lives in `src/lib/store.ts`, so moving progress to a database later means changing that one file.
- "End session" in the account menu erases the history and removes the cookie.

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
