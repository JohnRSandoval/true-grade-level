# Outclass iOS and web

The native reference for this port is the six commits from `1272eb6` through `20d6a5b`, merged in `5218bca` (PR #8). The comparison starts at `c526056`. The merge added the native application, mounted web handlers, and shared server helpers. It contained no Supabase migration.

## Shared HTTP surface

Paths below are relative to the Outclass mount. On the shared host the mount is `/outclass`. The web uses server-rendered reads where it already has a verified learner session. Native uses the JSON representations of those same records.

| Feature | Native requests and web equivalents |
| --- | --- |
| Enrollment and session | `GET onboarding/mobile` returns enrollment switches, subjects, family destination, active learner’s placements and progress. Web onboarding and dashboard loaders use the same session, subject catalog and placement logic. |
| Email and providers | `POST auth` handles email login, signup, recovery, logout and browser Google OAuth. Confirmation and recovery use the web email-link and callback flows. `POST mobile/apple` verifies an ID token and nonce. Native Google uses `POST mobile/google` to initiate and finish PKCE with a `GET mobile/google` callback. |
| Learner setup and consent | `POST onboarding/save`, `POST onboarding/guardian`, guardian email verification at `onboarding/guardian/verify`, approval at `POST onboarding/guardian/approve`. |
| Family | `POST onboarding/family` establishes the confirmed guardian PIN. `POST guardian/manage` saves a learner, switches to a child, or unlocks the guardian session. `GET mobile/guardian?child=…` serves placements. `GET guardian/history?child=…` serves paginated history after ownership and mode checks. |
| Diagnostics | `POST diagnostic/session` starts, answers, rewinds, pauses, resumes and ticks the same versioned session. An optional subject scopes the assessment. The server tracks active elapsed time, optional breathers and the mental-math flag. Estimates never end a session. `GET dashboard/profile/history` serves completed assessments. |
| Learn, skills and rewards | `POST dashboard/daily-goal`, `GET mobile/skills`, `GET mobile/skills?id=…`, `POST learn/check/:nodeId/complete`, `GET mobile/badges`. Both clients use the same worked examples, question selection, XP receipts, achievement definitions and ownership. Web bridge widgets continue to use the lesson attempt and grading handlers. |
| Ask Otto | `POST /api/outclass/companion`, also served at `/outclass/api/companion` to receive the shared host’s scoped cookie. |
| Account deletion | `POST mobile/account/delete` accepts `{confirm:true}` and an optional fresh `apple_code`. It verifies the owner, excludes child mode, and revokes linked Apple access before deleting the auth user. |

## Storage and family access

The existing migrations supply the following records.

- **005–013** establish `outclass_profiles`, `outclass_subjects`, `outclass_skill_nodes`, `outclass_transfer_edges`, `outclass_item_bank`, `outclass_user_skill_states`, `outclass_diagnostic_sessions`, `outclass_progress_events`, `outclass_achievements`, `outclass_user_achievements`, `outclass_lesson_runs`, `outclass_studio_assessments`, generation leases and per-learner limits.
- **014–020** add guardian requests, public maps, acquisition attribution, Quick Verify, showcase badges, mental-math items and item reporting.
- **021** supplies `outclass_learner_identities`, `outclass_child_profiles`, `outclass_family_sessions` and `outclass_guardian_unlock_limits`. A guardian can create or edit up to three learners. An active child gets that learner’s records. Returning to family settings requires the four-digit PIN, verified against its salted hash with throttled attempts. Parental consent is submitted with each profile save.
- **022–028** cover founder moderation, assessment badges, corrected items, and the public sprint, import and acquisition funnel.

## Otto

The eight PNGs in `public/outclass/otto` are byte-for-byte copies of `ios/Outclass/Assets.xcassets/mascot_*.imageset/pose.png`. The four numbered idle poses form a periodic wave. Welcome, thinking, celebrating and encouraging each have one pose. Both clients respect reduced motion.

Each companion request carries the current skill ID or null, up to three ranked subject placements, a stage (`map`, `example`, `practice` or `result`), optional activity material and an optional two-question check score. The last 13 alternating turns end in a learner question. The shared handler loads the active learner’s mastered skills, enforces the existing quota and child-chat policy, and returns `{reply}`. Closing the drawer clears the conversation.

## Release settings

- Publish the App Store listing and set `OUTCLASS_APP_STORE_URL` to its HTTPS URL, then redeploy. Until then, `/outclass/download` offers web onboarding when enrollment is open and the free self-paced check when it is closed. The existing acquisition RPC receives the `ios-download` referral for direct app-funnel visitors.
- Ask Otto uses the existing generation provider and enrollment configuration. Managed learners retain the iOS child-chat restriction.
- For Apple on the web, register an HTTPS return URL and a Services ID grouped with the iOS app, authorize the ID in Supabase, and set `NEXT_PUBLIC_OUTCLASS_APPLE_WEB_CLIENT_ID`, `NEXT_PUBLIC_OUTCLASS_APPLE_WEB_REDIRECT_URI` and `OUTCLASS_APPLE_WEB_CLIENT_SECRET`. Sign-in uses the existing Apple enrollment flag. Native grant revocation continues to use its own client ID and secret.
