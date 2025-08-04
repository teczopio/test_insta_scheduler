<!-- Below is the English version, ready to save as **README.md**.

---

# Zopio Social Scheduler (IG + TikTok)

> **Goal:** A content planning app for Instagram & TikTok on Next.js + Vercel.
> **Phase 1 (MVP):** Calendar, content composer, media upload, scheduling, email/Discord/Telegram reminders.
> **Phase 2 (Optional):** Direct publishing via TikTok Content Posting API and Instagram Graph API.

---

## 0) Setup / Quick Start

```bash
# Project scaffold
npx zopio@latest init

# Dependencies (pick one)
pnpm i
# or
npm i
# or
yarn
```

* Storage: Vercel Blob or any S3-compatible backend (S3/Cloudflare R2).
* DB: Postgres (Neon or Supabase).
* Auth: NextAuth (Email/OTP). Add TikTok/Meta OAuth in Phase 2.
* Scheduling: Vercel Scheduled Functions (Cron) → triggers due jobs.

---

## 1) .env Examples

In `.env.example`:

```
# DATABASE
DATABASE_URL="postgresql://user:pass@host:port/db?schema=public"

# NEXTAUTH
NEXTAUTH_URL="https://<your-vercel-domain>"
NEXTAUTH_SECRET="generate_a_strong_secret"

# EMAIL (MVP Reminder)
SMTP_HOST="smtp.example.com"
SMTP_PORT="587"
SMTP_USER="no-reply@example.com"
SMTP_PASS="password"

# STORAGE
BLOB_READ_WRITE_TOKEN="<vercel_blob_token_or_s3_keys>"
S3_ENDPOINT=""
S3_REGION=""
S3_ACCESS_KEY_ID=""
S3_SECRET_ACCESS_KEY=""
S3_BUCKET=""

# BILLING
STRIPE_SECRET_KEY=""
STRIPE_WEBHOOK_SECRET=""

# (Phase 2) TikTok OAuth
TIKTOK_CLIENT_KEY=""
TIKTOK_CLIENT_SECRET=""
TIKTOK_REDIRECT_URI="https://<domain>/api/auth/callback/tiktok"

# (Phase 2) Meta (Instagram Graph)
META_APP_ID=""
META_APP_SECRET=""
META_REDIRECT_URI="https://<domain>/api/auth/callback/meta"
```

> **Note:** Before going live, add `.env` values to your Vercel Project Environment.

---

## 2) Monorepo / Directory Structure (CODEGEN SPEC)

Tell Claude/Windsurf to generate **exactly** this tree and files:

```
.
├─ apps/
│  └─ web/                      # Next.js app (App Router)
│     ├─ app/
│     │  ├─ (marketing)/        # Landing pages
│     │  ├─ (dashboard)/
│     │  │  ├─ calendar/page.tsx
│     │  │  ├─ composer/page.tsx
│     │  │  └─ billing/page.tsx
│     │  ├─ api/
│     │  │  ├─ upload/route.ts         # media upload
│     │  │  ├─ jobs/run/route.ts       # cron executor
│     │  │  ├─ posts/create/route.ts   # create scheduled post
│     │  │  ├─ posts/publish/route.ts  # (Phase 2) publish to platforms
│     │  │  ├─ webhook/stripe/route.ts
│     │  │  └─ auth/[...nextauth]/route.ts
│     │  ├─ layout.tsx
│     │  ├─ page.tsx
│     │  └─ globals.css
│     ├─ components/
│     │  ├─ ui/...
│     │  ├─ calendar/Calendar.tsx
│     │  ├─ composer/MediaDropzone.tsx
│     │  ├─ composer/CaptionEditor.tsx
│     │  └─ jobs/ScheduleForm.tsx
│     ├─ lib/
│     │  ├─ db.ts
│     │  ├─ auth.ts
│     │  ├─ storage.ts
│     │  ├─ mailer.ts
│     │  ├─ cron.ts
│     │  └─ platform/
│     │     ├─ tiktok.ts          # (Phase 2)
│     │     └─ instagram.ts       # (Phase 2)
│     ├─ prisma/
│     │  └─ schema.prisma
│     ├─ middleware.ts
│     ├─ package.json
│     └─ tsconfig.json
├─ packages/
│  ├─ ui/                         # (optional) design system components
│  └─ config/                     # shared prettier/eslint/tailwind configs
├─ vercel.json
├─ .env.example
├─ .gitignore
├─ package.json
└─ README.md
```

---

## 3) Prisma Schema (MVP)

`apps/web/prisma/schema.prisma`

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id            String   @id @default(cuid())
  email         String   @unique
  name          String?
  image         String?
  accounts      Account[]
  sessions      Session[]
  posts         Post[]
  schedules     ScheduleJob[]
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
}

model Account {
  id                String  @id @default(cuid())
  userId            String
  type              String
  provider          String
  providerAccountId String
  refresh_token     String?
  access_token      String?
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String?
  session_state     String?

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([provider, providerAccountId])
}

model Session {
  id           String   @id @default(cuid())
  sessionToken String   @unique
  userId       String
  expires      DateTime
  user         User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model VerificationToken {
  identifier String
  token      String   @unique
  expires    DateTime
  @@unique([identifier, token])
}

model Post {
  id             String     @id @default(cuid())
  userId         String
  platform       Platform
  mediaUrl       String
  caption        String
  status         PostStatus @default(DRAFT)
  scheduledAt    DateTime?
  publishedAt    DateTime?
  platformPostId String?    // (Phase 2) returned id
  user           User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt      DateTime   @default(now())
  updatedAt      DateTime   @updatedAt
}

model ScheduleJob {
  id        String     @id @default(cuid())
  userId    String
  postId    String
  runAt     DateTime   // cron runs jobs with runAt <= now
  type      JobType
  status    JobStatus  @default(PENDING)
  lastError String?
  user      User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  post      Post       @relation(fields: [postId], references: [id], onDelete: Cascade)
  createdAt DateTime   @default(now())
  updatedAt DateTime   @updatedAt

  @@index([runAt, status])
}

enum Platform {
  INSTAGRAM
  TIKTOK
}

enum PostStatus {
  DRAFT
  SCHEDULED
  PUBLISHED
  FAILED
}

enum JobType {
  REMINDER     // MVP: email/discord/telegram alert
  PUBLISH      // Phase 2: publish via platform API
}

enum JobStatus {
  PENDING
  RUNNING
  DONE
  FAILED
}
```

---

## 4) Vercel Cron (Scheduled Functions)

`vercel.json`:

```json
{
  "crons": [
    { "path": "/api/jobs/run", "schedule": "*/5 * * * *" }
  ]
}
```

> Triggers every 5 minutes to process due jobs.

---

## 5) Sample API Surfaces (MVP)

**/api/jobs/run/route.ts**

* Fetch jobs with `status = PENDING` and `runAt <= now()`.
* If `REMINDER`: send email/Discord/Telegram notification; set job → `DONE`.
* If `PUBLISH` (Phase 2): call platform adapter; on success set Post → `PUBLISHED` and job → `DONE`; on error → `FAILED` + `lastError`.

**/api/posts/create/route.ts**

* Body: `{ platform, mediaUrl, caption, scheduledAt }`
* Create Post. If `scheduledAt` present, add `ScheduleJob(type=REMINDER, runAt=scheduledAt - 5m)` and (Phase 2) `ScheduleJob(type=PUBLISH, runAt=scheduledAt)`.

**/api/upload/route.ts**

* Create a signed URL/fields; frontend uploads media directly to Blob/S3.

**/api/auth/\[...nextauth]/route.ts**

* Start with Email provider. Add TikTok & Meta OAuth in Phase 2.

---

## 6) Frontend Pages

* **/calendar**: Weekly/Monthly views; sources Posts/Jobs.
* **/composer**: Drag-drop upload, caption editor, platform selection, scheduling.
* **/billing**: Stripe customer portal & plan upgrades.

**Components**

* `Calendar.tsx`: shows Posts for the selected range.
* `MediaDropzone.tsx`: 100–250MB video support (recommend chunked upload).
* `ScheduleForm.tsx`: ISO datetime + platform + caption + media.

---

## 7) Email / Notifications (MVP)

`lib/mailer.ts`: Nodemailer via SMTP.
Alternative: Resend (API key) or Discord/Telegram webhook.

**REMINDER template:**

* Subject: “⏰ It’s posting time — {{platform}}”
* Body: caption, media preview, “Post now” CTA (deeplink notes).

---

## 8) Phase 2 – Platform Adapters

`lib/platform/tiktok.ts` and `lib/platform/instagram.ts` drafts:

* **TikTok:** OAuth → `access_token`; upload content (draft or publish); store returned id in `platformPostId`.
* **Instagram:** Business/Creator account + app permissions; publish; handle rate limits & errors.

> Production: token refresh, rate limiting, inbound webhooks, retries with exponential backoff.

---

## 9) Billing (Stripe)

* Single plan: **Pro** (unlimited scheduling).
* `/api/webhook/stripe` handles subscription events.
* `/billing` shows the customer portal link.
* Protection: server-side plan checks (middleware).

---

## 10) Security & Limits

* Max media size and extension whitelist.
* Per-user rate limiting — login required.
* Avoid PII; store only necessary tokens/identifiers.
* Audit log (optional): job creation, publish outcomes.

---

## 11) Development Commands

```bash
# DB
pnpm prisma:generate    # prisma generate
pnpm prisma:push        # quick dev schema
pnpm prisma:migrate     # production migration

# Dev
pnpm dev

# Lint/Test/Type
pnpm lint
pnpm test
pnpm typecheck
```

> In CI: typecheck + lint + test + `prisma format`.

---

## 12) QA / Acceptance Criteria (MVP)

* [ ] User can sign in via email.
* [ ] In Composer, user uploads media, adds caption/tags, selects platform.
* [ ] Scheduled content appears on the calendar.
* [ ] Cron runs every 5 minutes; `REMINDER` job sends email/webhook.
* [ ] Stripe: subscription start and webhooks work correctly.
* [ ] Error handling shows user feedback (toast + retry).
* [ ] Production deploy: `NEXTAUTH_URL` and all envs set.

---

## 13) Windsurf Cascade x Claude — **Runbook**

> Feed the prompt blocks below to **Cascade** in order.
> **Goal:** Agents generate **file-by-file code** to complete the entire scaffold.

### 13.1 System Prompt (shared)

```
You are building a production-ready Next.js (App Router) app called "Zopio Social Scheduler" using the provided CODEGEN SPEC. 
Follow these rules strictly:
- Generate code file-by-file exactly at the specified paths.
- Prefer TypeScript and React Server Components where suitable.
- Implement Prisma models and DB calls safely (no SQL injections, validate inputs).
- For uploads use Vercel Blob or S3-compatible storage helpers.
- For scheduling implement /api/jobs/run as a Scheduled Function target.
- For auth use NextAuth email provider first; keep providers extensible.
- NEVER hardcode secrets. Read from process.env.
- Include minimal UI (Tailwind + headless primitives). Keep it pragmatic.
- Write clean, commented, testable code. Create light unit tests where meaningful.
- After each step, print a concise changelog.
```

### 13.2 Plan / Stages (send to Claude sequentially)

**Step 1 — Scaffold & Config**

* Generate files and base configs (tsconfig, tailwind, eslint, vercel.json, .env.example).
* Set up `apps/web/lib/db.ts` and `prisma`.

**Step 2 — Auth**

* NextAuth Email provider + basic session. `/api/auth/[...nextauth]`.

**Step 3 — Prisma Models & Routes**

* Implement `schema.prisma` (above) → migrate.
* Implement `POST /api/posts/create`, `POST /api/upload`, `POST /api/jobs/run`.

**Step 4 — UI**

* `/composer` and `/calendar` pages.
* Components: `MediaDropzone`, `CaptionEditor`, `ScheduleForm`, `Calendar`.

**Step 5 — Mailer & Reminder**

* `lib/mailer.ts` and reminder flow; email template.

**Step 6 — Billing (Stripe)**

* `/billing` + webhook route; plan-check middleware.

**Step 7 — Hardening**

* Rate limit, input validation (zod), error boundaries, logging.

**Step 8 — (Optional) Platform Adapters**

* Stubs for `lib/platform/tiktok.ts` and `instagram.ts` + publish flow (feature-flagged).

### 13.3 File-Based Generation Instructions (example)

Give Claude:

```
Create file: apps/web/prisma/schema.prisma
<--- put the Prisma schema from README here --->

Create file: apps/web/lib/db.ts
<content to init PrismaClient safely in server env>

Create file: apps/web/app/api/jobs/run/route.ts
<route that finds due ScheduleJob and processes REMINDER/PUBLISH>

Create file: apps/web/app/(dashboard)/composer/page.tsx
<UI with MediaDropzone, CaptionEditor, ScheduleForm>

Create file: apps/web/app/(dashboard)/calendar/page.tsx
<Calendar UI that lists scheduled posts>
```

> Repeat this pattern for all files. Ask it to **print a changelog after each step**.

---

## 14) Test Plan (summary)

* **Unit:** `lib/cron`, `lib/mailer`, API handlers (Prisma mocked).
* **Integration:** `/api/posts/create` → DB records + job creation.
* **E2E (optional):** Playwright — login → composer → schedule → cron → email.
* **Load (optional):** 100 parallel job scenario (rate-limited).

---

## 15) Roadmap

* [ ] Phase 1: MVP (1–2 days)
* [ ] Phase 2: TikTok/IG direct publish (1–3 weeks)
* [ ] Analytics: best-time suggestions (heuristics)
* [ ] Team space: organizations/teams, RBAC
* [ ] Mobile PWA push

---

## 16) Common Issues

* **Cron not running:** Is `crons` defined in `vercel.json`? Are Scheduled Functions enabled on the project?
* **Upload error:** Missing token/creds; CORS; large files need chunking.
* **Auth callback 403:** `NEXTAUTH_URL`/redirect domain mismatch.
* **Prisma error:** Connection limits → use pgbouncer/pooled connections.
* **Stripe webhook 400:** Wrong signing secret.

---

## License

MIT (example). Verify licenses for third-party SDKs.

---

### Notes

* This README is designed for **Claude** to generate code. As long as you provide exact file paths and content expectations, Cascade will produce the full scaffold step by step.
* To save time, ship **MVP (reminder-based scheduling)** first; handle OAuth + direct publishing in a parallel sprint.

---
-----------------
ALL STEPS
Perfect—here’s the **full step-by-step workflow in English**, optimized for **Windsurf Cascade + Claude (Sonnet 3.7/4.0)**.
Each step includes **Goal • Tasks • Files • Commands • Acceptance Criteria • Claude Prompt**.
*(Milestone-A = MVP with reminders; Milestone-B = direct TikTok/IG publishing).*

---

## Milestone-A (MVP) — 1) Scaffold & Config

**Goal:** Project skeleton, base configs, dependencies.

**Tasks**

* Bootstrap with `npx zopio@latest init`.
* Add Tailwind, ESLint, Prettier, tsconfig, Next App Router.
* `vercel.json` (cron).
* Prepare `.env.example`.

**Files**

* `vercel.json` (cron: `/api/jobs/run` every 5 min)
* `apps/web/app/layout.tsx`, `apps/web/app/page.tsx`, `apps/web/app/globals.css`
* `packages/config/*` (optional shared config)
* `README.md` already present

**Commands**

```bash
pnpm i
pnpm dev
```

**Acceptance**

* App serves locally (`/`).
* Lint/typecheck pass.

**Claude Prompt**

```
Step 1 — Scaffold & Config.
Create/adjust:
- vercel.json with {"crons":[{"path":"/api/jobs/run","schedule":"*/5 * * * *"}]}
- apps/web/app/layout.tsx, page.tsx, globals.css (Tailwind ready)
- basic tsconfig/eslint/prettier/tailwind config
Print a concise changelog.
```

---

## 2) Auth (NextAuth / Email OTP)

**Goal:** Sign-in/session flow.

**Tasks**

* NextAuth Email provider.
* Session helper (`lib/auth.ts`).

**Files**

* `apps/web/app/api/auth/[...nextauth]/route.ts`
* `apps/web/lib/auth.ts`

**Commands**

```bash
# set NEXTAUTH_URL, NEXTAUTH_SECRET
pnpm dev
```

**Acceptance**

* “Sign in with email” works; session can be read.

**Claude Prompt**

```
Step 2 — Auth (NextAuth email).
Implement /api/auth/[...nextauth]/route.ts and lib/auth.ts.
Add minimal sign-in/out UI on page.tsx.
```

---

## 3) DB (Prisma) — Models & Migration

**Goal:** User/Account/Session/VerificationToken, Post, ScheduleJob and enums.

**Tasks**

* Add `schema.prisma` (from README).
* Safe Prisma singleton (`lib/db.ts`).
* First migration.

**Files**

* `apps/web/prisma/schema.prisma`
* `apps/web/lib/db.ts`

**Commands**

```bash
pnpm prisma:generate
pnpm prisma:push     # for dev
# prod: pnpm prisma:migrate deploy
```

**Acceptance**

* Tables created; DB connection OK.

**Claude Prompt**

```
Step 3 — Prisma.
Create schema.prisma exactly as in README.
Create lib/db.ts with a safe singleton PrismaClient.
Add package.json scripts and run generate & push.
```

---

## 4) Upload (Media)

**Goal:** Upload videos/images to Blob/S3.

**Tasks**

* Upload API: signed URL or server-side PUT.
* Frontend dropzone.

**Files**

* `apps/web/app/api/upload/route.ts`
* `apps/web/lib/storage.ts`
* `apps/web/components/composer/MediaDropzone.tsx`

**Commands**

```bash
# set STORAGE envs (Vercel Blob or S3)
pnpm dev
```

**Acceptance**

* 100–250 MB files upload; returns a usable URL.

**Claude Prompt**

```
Step 4 — Upload.
Add storage.ts helper for Blob/S3.
Implement /api/upload to return an upload URL & public URL.
Create MediaDropzone.tsx using drag & drop and call the route.
```

---

## 5) Post Creation & Scheduling APIs

**Goal:** Create posts, schedule, generate jobs.

**Tasks**

* `/api/posts/create` (Post + ScheduleJobs).
* Update status (draft/scheduled).

**Files**

* `apps/web/app/api/posts/create/route.ts`
* `apps/web/components/jobs/ScheduleForm.tsx`
* `apps/web/components/composer/CaptionEditor.tsx`

**Commands**

```bash
pnpm dev
```

**Acceptance**

* Post persists; if `scheduledAt` set → creates `REMINDER` (and future `PUBLISH`) jobs.

**Claude Prompt**

```
Step 5 — Posts.
Implement POST /api/posts/create with {platform, mediaUrl, caption, scheduledAt}.
If scheduledAt: create ScheduleJob(REMINDER at scheduledAt-5m) and ScheduleJob(PUBLISH at scheduledAt, disabled flag for now).
Create ScheduleForm.tsx and CaptionEditor.tsx.
```

---

## 6) Cron Runner (Jobs)

**Goal:** Execute due jobs.

**Tasks**

* `/api/jobs/run`:

  * Select `PENDING && runAt <= now()`.
  * `REMINDER`: send email/webhook → DONE.
  * `PUBLISH`: currently “disabled/skip”; log.

**Files**

* `apps/web/app/api/jobs/run/route.ts`
* `apps/web/lib/cron.ts`

**Commands**

```bash
# manual call locally or adjust runAt to test
```

**Acceptance**

* Due jobs processed; REMINDER is triggered.

**Claude Prompt**

```
Step 6 — Cron runner.
Implement /api/jobs/run to process due jobs with transactional safety & idempotency.
Update lastError on failures; mark DONE/FAILED accordingly.
```

---

## 7) Mailer / Notifications (MVP)

**Goal:** Reminder emails or Discord/Telegram webhook.

**Tasks**

* Nodemailer (`lib/mailer.ts`) or Resend.
* Template: subject, summary, “Share now” CTA.

**Files**

* `apps/web/lib/mailer.ts`
* `apps/web/lib/notify.ts` (optional webhook)

**Commands**

```bash
# set SMTP envs
```

**Acceptance**

* REMINDER job sends an email (or webhook) with content details.

**Claude Prompt**

```
Step 7 — Mailer.
Create lib/mailer.ts with SMTP-based sendMail().
Integrate in cron to send reminder emails with caption & media link.
```

---

## 8) UI (Composer & Calendar & Billing)

**Goal:** User-facing pages.

**Tasks**

* `/composer`: Upload + caption + schedule form.
* `/calendar`: Week/month overview.
* `/billing`: Stripe portal link.

**Files**

* `apps/web/app/(dashboard)/composer/page.tsx`
* `apps/web/app/(dashboard)/calendar/page.tsx`
* `apps/web/components/calendar/Calendar.tsx`
* `apps/web/app/(dashboard)/billing/page.tsx`

**Commands**

```bash
pnpm dev
```

**Acceptance**

* User can plan content and see it on the calendar.

**Claude Prompt**

```
Step 8 — UI pages.
Build composer & calendar pages using the created components.
Add a minimal billing page with a placeholder for the Stripe portal link.
```

---

## 9) Stripe Billing

**Goal:** Subscriptions, webhook, plan gating.

**Tasks**

* `/api/webhook/stripe` for subscription events.
* Customer portal link.
* Middleware for plan gating (e.g., free = 10 schedules/month).

**Files**

* `apps/web/app/api/webhook/stripe/route.ts`
* `apps/web/app/(dashboard)/billing/page.tsx` (portal button)
* `apps/web/middleware.ts` (plan gate)

**Commands**

```bash
# set STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET
```

**Acceptance**

* Start/cancel subscriptions; portal opens; limits enforced.

**Claude Prompt**

```
Step 9 — Stripe.
Implement the webhook route for subscription lifecycle events.
Expose a "Manage Billing" button to open the Stripe portal.
Add plan gating middleware (free vs pro).
```

---

## 10) Validation, Rate Limiting, Error Handling

**Goal:** Production hardening.

**Tasks**

* Zod input validation.
* Simple rate limit (e.g., Upstash/Redis or in-memory for dev).
* Error boundaries & structured logging.

**Files**

* `apps/web/lib/validation.ts`
* `apps/web/lib/rate-limit.ts`
* Optional Sentry/structured logger setup.

**Acceptance**

* Bad inputs rejected; basic DoS protection in place.

**Claude Prompt**

```
Step 10 — Hardening.
Add zod validations for all API routes.
Add a simple rate limiter and apply to write endpoints.
Add error boundaries and structured logging.
```

---

## 11) Deployment (Vercel)

**Goal:** Go live.

**Tasks**

* Connect to Vercel; set all envs.
* DB (Neon/Supabase) prod URL.
* Domain and cron enabled.

**Acceptance**

* Production URL live; cron running; first subscription tested.

**Claude Prompt**

```
Step 11 — Deploy.
Generate Vercel setup notes, required envs checklist, and a post-deploy checklist.
```

---

## Milestone-B — 12) Platform Adapters (TikTok & Instagram)

**Goal:** Direct publishing.

**Tasks**

* OAuth flows.
* Publish endpoints; token refresh.
* Enable `PUBLISH` jobs.
* Retry with exponential backoff.

**Files**

* `apps/web/lib/platform/tiktok.ts`
* `apps/web/lib/platform/instagram.ts`
* `apps/web/app/api/posts/publish/route.ts` (or call from job runner)
* OAuth callback routes

**Acceptance**

* TikTok: draft or direct publish.
* Instagram: publish with Business/Creator account.
* On success → `PostStatus.PUBLISHED`, set `platformPostId`.

**Claude Prompt**

```
Step 12 — Platform adapters.
Implement TikTok & Instagram adapters with OAuth, publish(), and token refresh.
Enable PUBLISH jobs in /api/jobs/run with retry/backoff.
```

---

## 13) Observability & Logging

**Goal:** Operational visibility.

**Tasks**

* Job/Publish audit logs.
* Basic metrics (jobs processed, error rate).

**Files**

* `apps/web/lib/audit.ts`
* `apps/web/lib/metrics.ts` (optional)

**Acceptance**

* Every Reminder/Publish attempt recorded; counters available.

**Claude Prompt**

```
Step 13 — Observability.
Add lightweight audit logs for jobs & publishes, plus basic counters/metrics.
```

---

## 14) Tests (Unit, Integration, E2E)

**Goal:** Confidence.

**Tasks**

* Unit: cron/mailer/routes (mock Prisma).
* Integration: `/api/posts/create` → DB & jobs.
* E2E (optional): Playwright login → compose → schedule → cron → email.

**Commands**

```bash
pnpm test
```

**Acceptance**

* Critical paths are green.

**Claude Prompt**

```
Step 14 — Tests.
Add unit & integration tests for posts/create and jobs/run with mocked DB and mailer.
Optionally add Playwright E2E for the main flow.
```

---

## 15) Post-Deploy Checklist

**Goal:** Stable production.

**Tasks (checkbox)**

* [ ] All envs set in prod.
* [ ] Cron triggers (check Vercel logs).
* [ ] Stripe webhook verified.
* [ ] Upload >100 MB tested.
* [ ] Free→Pro upgrade and limits enforced.
* [ ] Error logs clean; rate limiter active.

**Claude Prompt**

```
Step 15 — Post-deploy checklist.
Generate a markdown checklist and a short runbook for common incidents.
```

---

### Tips

* With **Claude**, always use the “**Create file:** path” pattern to drive file-by-file codegen.
* End every step with “**Print a concise changelog**”.
* Ship **Milestone-A** immediately (reminder-based scheduling + billing). Build **Milestone-B** (direct publish) in a parallel sprint.
 -->
