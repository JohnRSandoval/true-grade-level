# True Grade Level

True Grade Level runs a 12-question adaptive check across Math, Systems & CS, Verbal & Rhetoric, and Scientific Reasoning. The map shows an early signal from the sampled questions and leaves untested skills visible. A deeper check can carry the sprint’s 12 responses into the remaining 36 questions.

The first pilot lesson uses fixed-size records and array offsets to teach linear relationships. A starting check, worked example, and independent practice take about four minutes. A fresh problem opens 24 hours after practice. The learner can return from the homepage in the same browser. Beta email signup is optional.

After a fresh diagnostic, learners can sign up for marketing emails with their name and email, or open their map directly. The signup also records interest in early access to a pathway to mastering every subject. Contact records are private and independent of answers and grade estimates.

The skill map and challenge link are available without an email. Learners may enter an email at reveal or on their result page to open the answer key, explanations, and fix plan on the site. This stores the email, unlock time, and entry point in `pilot_attempts.state.answerReport`. The optional marketing consent flow stays separate.

## Local development

```bash
npm ci
npm test
npm run typecheck
npm run dev
```

The app runs at http://localhost:3000. Plan to test the private result, lesson, and next-day check in the same browser. Open a shared link in a separate browser session to preview what a friend sees. The built-in demo comparison is available at `/r/demo-maya?vs=demo-dev`.

Without Supabase credentials, the app stores pilot attempts in `.data/pilot.json` for single-process local development. The service stores a hash of the browser’s ownership token with each attempt. Private result, lesson, resume, and image requests require that browser’s cookie. A learner can create and revoke a separate anonymous share link. Shared maps include the radar, sample size, and strongest signal when there is enough separation between estimates.

## Deploy to a Supabase pilot project

Apply the SQL migrations in numeric order to the dedicated project. For an existing project already at migration 002, apply `003_private_pilot.sql` when switching to this version of the application. The migration restricts the legacy policies to the server role and revokes direct client grants. The earlier records remain in their original tables. Pilot results are created in `pilot_attempts` and older result links do not carry an owner cookie.

Apply `004_private_marketing_contacts.sql` before deploying the result signup flow. Authorized project operators can filter `pilot_marketing_contacts` by `early_access_interest` to find contacts who asked for early access. Local development saves opt-ins separately in `.data/marketing-contacts.json`.

Set these environment variables on the application host before deploying:

- `NEXT_PUBLIC_SITE_URL` can override the public HTTPS origin used by share previews. Vercel supplies the production domain automatically.
- `NEXT_PUBLIC_SUPABASE_URL` is the dedicated project URL.
- `SUPABASE_SECRET_KEY` is the server-only credential for the dedicated project. Existing environments can use the legacy `SUPABASE_SERVICE_ROLE_KEY` variable.

Confirm a new run saves a row in `pilot_attempts` on the intended project, then test a private result and an opt-in link in separate browser sessions. The app surfaces persistence errors when Supabase is configured.

## View pilot results

`/admin/results` lists completed checks and their report-unlock emails from `pilot_attempts`. Search with a result ID or paste a private or shared map link. The detail page includes subject estimates and the question breakdown. The overview refreshes every 10 seconds and shows unfinished checks started in the last three minutes. Admin sessions last eight hours.

Set `PILOT_ADMIN_AUTH` on the server to the SHA-256 hex digest of a randomly generated 32-byte base64url access key, a period, and 32 separate random bytes encoded as hex. Keep the access key in your password manager. Rotating the signing key invalidates existing sessions.

## Run Outclass

Open `http://localhost:3000/outclass` to try the public mastery preview. To test hostname routing locally, run `npm run dev -- --hostname localhost` and open `http://outclass.localhost:3000` with `outclass.localhost` resolved to loopback. On a deployed custom hostname, connect the domain to the Next.js deployment. Hostnames beginning with `outclass.` work by default. Use `NEXT_PUBLIC_OUTCLASS_HOST` for a different hostname.

For account access, apply the Outclass migrations in numeric order, then run [the starter graph seed](supabase/seed_outclass.sql) in the same Supabase project. The seed is safe to re-run and preserves node IDs. Set `NEXT_PUBLIC_OUTCLASS_SUPABASE_PUBLISHABLE_KEY` to the project’s public key. Set `NEXT_PUBLIC_OUTCLASS_SUPABASE_URL` when Outclass uses a separate project. It otherwise uses `NEXT_PUBLIC_SUPABASE_URL`.

Enable email/password in Supabase Auth. For public email signup, configure custom SMTP or a Send Email Hook in Supabase, keep email confirmation enabled, and set `OUTCLASS_PUBLIC_EMAIL_ENABLED=true`. For Google sign-in, configure the provider in Supabase and set `OUTCLASS_GOOGLE_AUTH_ENABLED=true`. In the Auth redirect allowlist add the exact callback URLs you serve, such as `http://localhost:3000/outclass/auth/callback` for local path-based access and `https://outclass.example.com/auth/callback` for a custom host. Set the authorized Google redirect URI to the Supabase project’s `/auth/v1/callback`. Email confirmation completes the PKCE flow in the browser that started signup.

The signed-in account shell creates a profile on first visit. Learners can read their own progress and edit their display name through RLS. Trusted server operations save onboarding choices, write mastery, diagnostic, and achievement data, and access the private item bank.

### Outclass onboarding and generation

Apply migrations through `012_outclass_three_subjects_badge.sql`, run `supabase/seed_outclass.sql`, then run `supabase/seed_outclass_items.sql`. This covers the skill graph through College Year 6, diagnostic progress, lesson runs, Studio rubric receipts, and badge awards. Set `OUTCLASS_SUPABASE_SECRET_KEY` on the server if Outclass uses a dedicated project. A shared project can reuse the pilot's server-side key. Set `OPENAI_API_KEY` for dynamic generation and Studio grading. The seed supplies a fallback question for each starter skill and supports lessons if OpenAI is unavailable. Starter difficulty values are initial estimates pending response calibration.

The generation API accepts a verified Supabase bearer token at `/api/outclass/generate-question` and `/api/outclass/generate-lesson`. For same-origin browser calls on the shared True Grade Level host, use `/outclass/api/generate-question` and `/outclass/api/generate-lesson` so the browser sends the scoped Outclass cookie. A branded Outclass host uses `/api/outclass/*` for same-origin calls. The question response contains only learner-facing fields. The grading key stays in the server-side bank.

Onboarding lets users opt into importing an owned or explicitly shared True Grade Level result through `?import=<slug>` or the `true-grade-level-result-slug` local storage key. The profile stores four normalized subject priors for the diagnostic runner. The import does not award skill mastery.

Schooling covers kindergarten through Grade 12 and College Years 1–6. Profiles encode kindergarten as 0, College Years 1–6 as 13–18, and out of school as a null grade. With local Supabase, the prototype guardian flow uses a confirmed guardian email and explicit approval. Hosted guardian enrollment requires a verified consent process. The browser-only draft resumes on the original browser and expires after one hour. The selected duration opens the adaptive diagnostic.

Outclass progress writes use server-scored outcomes and a stable event key per completed activity. The dashboard reports mastery recorded in the past seven days. Streaks follow UTC calendar days. A new mastery schedules review after one day. Successful reviews extend the interval to 3, 7, and 21 days. A missed review restarts at one day.

## Pilot measurements

Count completed attempts against started attempts using `created_at` and `completed_at`. Use `state.mode = sprint_12` for the sprint cohort and filter to the pilot date range.

- Use `state.recognized` among learners who answered the map feedback question and report the response rate.
- Use `state.revealStatus` to track how many completed fresh attempts subscribed, skipped the offer, or left before opening their map.
- Use `state.linkCopiedAt` and `state.cardRequestedAt` among completed attempts for copy or download intent. Use `state.challengeToken` and `completed_at` to measure referred completions from tokens beginning with `share_`.
- Use `state.lessonOpenedAt`, `state.lesson.practice`, and `state.lesson.followUp` for activity start, practice completion, and next-day check completion.
- Use `state.returnedAt` for the first map or lesson return after 24 hours. Count returns before 48 hours among attempts old enough to have had a full 48-hour window.

Pilot progress and feedback are private. Optional waitlist records are saved separately from diagnostic responses.
