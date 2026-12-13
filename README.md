# Outclass and True Grade Level

Outclass is the homepage at `/`. The free True Grade Level tool lives at `/true-grade-level` and starts the public check at `/diagnostic`. Old `/outclass` links redirect to `/`, and `/?challenge=…` links open the free tool. The app and authentication endpoints keep their `/outclass` prefix on the shared host.

The public check at `/diagnostic` uses six subjects when the Outclass bank is configured. Quick offers 12 questions plus six optional follow-ups. Detailed offers 36 plus up to 12. One subject offers six plus up to four and can be preselected with `/diagnostic?subject=math`. Each new check starts its own map. The older four-domain pilot remains available for existing links and as a fallback without the Outclass bank.

Placement uses the authored curriculum grades and a response model that allows for guessing, slips and repeated skills. The next question targets a reduction in uncertainty, with preference for related prerequisites and coverage of different topics. A subject needs at least two scored responses and one correct answer for a range. The ranges and evidence labels are model estimates for choosing practice, pending validation against independent learner outcomes. Skips and elapsed time do not change the score.

The first pilot lesson uses fixed-size records and array offsets to teach linear relationships. A starting check, worked example, and independent practice take about four minutes. A fresh problem opens 24 hours after practice. The learner can return from the True Grade Level page in the same browser. Beta email signup is optional.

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

## Outclass web analytics

The [GA4 property](https://analytics.google.com/analytics/web/#/a420193600p569284525/reports/intelligenthome) receives web events on meetoutclass.com and www.meetoutclass.com only. Visitors opt in on a public page and can change their choice at `/outclass/privacy#analytics`. The consent cookie lasts 90 days. The tag runs in a separate document after a server check for managed profiles. Global Privacy Control blocks collection. Set `NEXT_PUBLIC_OUTCLASS_GA_ID=off` and rebuild to disable the stream.

Leave enhanced measurement off. Page views and interactions are sent explicitly. The event names, approved fields, allowed campaigns and route categories live in `src/lib/outclass/analytics.ts`. Never pass a full URL, question, answer, grade, message, photo or identifier. To add a campaign, list the lowercase slug in `NEXT_PUBLIC_OUTCLASS_CAMPAIGNS` before deploying.

For example, use [this tagged free check](https://www.meetoutclass.com/diagnostic?utm_source=reddit&utm_medium=social&utm_campaign=true_grade_level) for Reddit. In GA4 Explore, filter by session source, medium and campaign. For a free-check funnel use these steps in order with intervening events allowed.

1. Use `page_view` for the tool or check, then `check_start`. The content group `grade_check` distinguishes the public check from the signed-in `app`.
2. Break down `check_answer` and `check_skip` by Check mode, Step number and Learning subject. `check_core_complete` marks the optional round. Backtracking can repeat a step.
3. Count `check_complete`, then `cta_click` with Action destination `save_map`, then `sign_up` and `lesson_complete`. Signup means a first profile save followed by a verified app visit. Use users for conversion rates and event counts for repeats.
4. For photo study, follow `photo_added`, `photo_handoff` and `photo_lesson_created`. The handoff records local draft preparation. Only the last event confirms a lesson was returned.

The four custom key events are `check_complete`, `sign_up`, `lesson_complete` and `photo_lesson_created`. Each counts once per event with no default monetary value. Check duration totals elapsed seconds. Divide by check completions for a mean. Opt-outs and blocked scripts mean GA4 totals will differ from first-party operational records.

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

The [native iOS app](ios/README.md) includes SwiftUI onboarding, family profiles, adaptive assessments, skill checks and assessment history using this deployment’s accounts.

Open `http://localhost:3000/` to try the public mastery preview. To test hostname routing locally, run `npm run dev -- --hostname localhost` and open `http://outclass.localhost:3000` with `outclass.localhost` resolved to loopback. For a custom domain, connect it to the Next.js deployment, set `NEXT_PUBLIC_OUTCLASS_URL` to its canonical HTTPS base, then deploy. Use the domain root for a dedicated Outclass host or the `/outclass` base for a shared host. This setting controls canonical links, social images, sitemap URLs, and new public map links. Authentication callbacks use the base on which sign-in began so the PKCE cookies reach the callback.

Set `OUTCLASS_CONTACT_EMAIL` to a monitored public support mailbox and redeploy to publish it on Privacy and Terms. Before enabling public guardian enrollment, confirm the responsible operator details, data retention and deletion practices, and the guardian notice and consent process against the [FTC children’s privacy rule](https://www.ecfr.gov/current/title-16/chapter-I/subchapter-C/part-312).

For account access, apply the Outclass migrations in numeric order, then run [the starter graph seed](supabase/seed_outclass.sql) followed by [the question seed](supabase/seed_outclass_items.sql) in the same Supabase project. Re-running the seeds preserves node and starter item IDs. Set `NEXT_PUBLIC_OUTCLASS_SUPABASE_PUBLISHABLE_KEY` to the project’s public key. Set `NEXT_PUBLIC_OUTCLASS_SUPABASE_URL` when Outclass uses a separate project. It otherwise uses `NEXT_PUBLIC_SUPABASE_URL`.

For public email signup, configure [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) on the Outclass Supabase project with a verified sender and email confirmation enabled. Disable email provider click tracking and install these [Auth email templates](https://supabase.com/docs/guides/auth/auth-email-templates). Set `OUTCLASS_PUBLIC_EMAIL_ENABLED=true` after verifying a signup and recovery message reach an external test inbox.

| Supabase template | Subject | HTML |
| --- | --- | --- |
| Confirm signup | Confirm your Outclass email | [Confirmation](supabase/templates/outclass-confirmation.html) |
| Reset password | Reset your Outclass password | [Recovery](supabase/templates/outclass-recovery.html) |
| Magic link | Review an Outclass guardian approval request | [Guardian approval](supabase/templates/outclass-guardian.html) |

Set the Supabase Site URL to the canonical HTTPS site. Add these redirect URL suffixes for each served host and mount. The shared host uses `https://true-grade-level.vercel.app/outclass` as its base, while a custom hostname uses `https://outclass.example.com`.

- `/auth/callback`
- `/auth/email-link?flow=email`
- `/auth/email-link?flow=recovery`
- `/onboarding/guardian/verify?consent=*`

For Google sign-in, register a web OAuth client whose authorized redirect URI is the Supabase project’s `/auth/v1/callback`. Enable the Google provider in Supabase with that client and set `OUTCLASS_GOOGLE_AUTH_ENABLED=true` after a test sign-in succeeds. Confirm both a new account's onboarding redirect and a returning account's dashboard redirect.

The signed-in account shell creates a profile on first visit. Learners can read their own progress and edit their display name through RLS. Trusted server operations save onboarding choices, write mastery, diagnostic, and achievement data, and access the private item bank.

### View Outclass admin

Apply migration 022 after migrations 020 and 021. Set the server-only `OUTCLASS_ADMIN_EMAILS` to a comma-separated list of confirmed Outclass email addresses. Sign in with one of those accounts and open `/outclass/admin` on the shared host or `/admin` on a dedicated Outclass host.

The portal reports rolling 24-hour and seven-day learner activity. It counts managed learners separately from sign-in accounts. Dismissing an item closes its current reports. Disabling it also removes it from new assignments.

### Outclass onboarding and generation

Apply the Outclass migrations, run `supabase/seed_outclass.sql`, then run `supabase/seed_outclass_items.sql`. This covers the skill graph through College Year 6, diagnostic progress, lesson runs, Studio rubric receipts, and badge awards. Set `OUTCLASS_SUPABASE_SECRET_KEY` on the server if Outclass uses a dedicated project. A shared project can reuse the pilot's server-side key. Set `OPENAI_API_KEY` for dynamic generation and Studio grading. The seed supplies a fallback question for each starter skill and supports lessons if OpenAI is unavailable. Starter difficulty values are initial estimates pending response calibration.

### Adaptive learning

For an existing installation through migration 028, apply [029](supabase/migrations/029_outclass_sprint_evidence.sql) and both seeds in the order above before deploying the app. This changes future sprint imports. Existing imports keep their results. Running the seeds updates the curriculum, including prerequisite links and starter wording. Review any local edits to those rows first.

- **Placement** starts near a reported or previously estimated level. The diagnostic probes adjacent skills, revisits uncertain results with different questions and samples other topics. Grade ranges describe uncertainty under the current model. Their accuracy needs validation with real learners.
- **Coverage** counts skills checked directly. From **Skill map**, select a subject and **Check next skill** to continue in four-question rounds. A likely foundation remains eligible for a direct check. The suggested path pauses harder dependencies while a known gap is open. The topic filter still shows every skill.
- **Practice** uses recent evidence for the daily path, quests and spaced reviews. Guided lessons can add a warmup, a prerequisite exercise, a reconstruction puzzle or a stretch problem. Practice notes and unscored examples award no mastery. Current gaps can reopen without removing a learner’s past rewards.
- **Comeback rounds** revisit up to three missed skills from the learner’s current map. An unmet prerequisite takes priority over a harder dependent skill. A missed exercise returns once, after the other skills, with changed numbers, a new scenario or another method puzzle. The round is unscored. Only a separate check can update mastery.
- **Otto** uses the active skill, observed strengths, prerequisites and current activity. When generation is unavailable, the web companion can show a labeled study guide. Existing child chat settings still apply.

Run `npm test`, `npm run typecheck` and `npm run build`. The curriculum tests load both SQL seeds, walk every subject, validate the prerequisite graph and exercise fallback lessons. They also check how often choosing the longest or shortest option would succeed across each question set.

### Generation and learner accounts

The generation API accepts a verified Supabase bearer token at `/api/outclass/generate-question` and `/api/outclass/generate-lesson`. For same-origin browser calls on the shared True Grade Level host, use `/outclass/api/generate-question` and `/outclass/api/generate-lesson` so the browser sends the scoped Outclass cookie. A branded Outclass host uses `/api/outclass/*` for same-origin calls. The question response contains only learner-facing fields. The grading key stays in the server-side bank.

Onboarding lets users opt into importing an owned or explicitly shared True Grade Level result through `?import=<slug>` or the `true-grade-level-result-slug` local storage key. The profile stores four normalized subject priors for the diagnostic runner. The import does not award skill mastery.

Schooling covers kindergarten through Grade 12 and College Years 1–6. Profiles encode kindergarten as 0, College Years 1–6 as 13–18, and out of school as a null grade. The browser-only draft resumes on the original browser and expires after one hour. The selected duration opens the adaptive diagnostic.

Guardian-managed enrollment asks for the guardian’s address before creating a learner profile. The guardian opens a short-lived email link and explicitly approves. Learning and profile setup wait for approval, and public maps are unavailable for guardian-managed accounts. To test the flow with local Supabase, configure the listed redirects and templates in `supabase/config.toml` using `auth.email.template.confirmation`, `auth.email.template.recovery`, and `auth.email.template.magic_link`, then use local Inbucket. Hosted guardian enrollment has its own `OUTCLASS_GUARDIAN_EMAIL_ENABLED` flag. Confirm the operator’s required child privacy notice and consent process before enabling it for public use.

Outclass progress writes use server-scored outcomes and a stable event key per completed activity. The dashboard reports mastery recorded in the past seven days. Streaks follow UTC calendar days. A new mastery schedules review after one day. Successful reviews extend the interval to 3, 7, and 21 days. A missed review restarts at one day.

## Pilot measurements

Count completed attempts against started attempts using `created_at` and `completed_at`. Use `state.mode = sprint_12` for the sprint cohort and filter to the pilot date range.

- Use `state.recognized` among learners who answered the map feedback question and report the response rate.
- Use `state.revealStatus` to track how many completed fresh attempts subscribed, skipped the offer, or left before opening their map.
- Use `state.linkCopiedAt` and `state.cardRequestedAt` among completed attempts for copy or download intent. Use `state.challengeToken` and `completed_at` to measure referred completions from tokens beginning with `share_`.
- Use `state.lessonOpenedAt`, `state.lesson.practice`, and `state.lesson.followUp` for activity start, practice completion, and next-day check completion.
- Use `state.returnedAt` for the first map or lesson return after 24 hours. Count returns before 48 hours among attempts old enough to have had a full 48-hour window.

Pilot progress and feedback are private. Optional waitlist records are saved separately from diagnostic responses.
