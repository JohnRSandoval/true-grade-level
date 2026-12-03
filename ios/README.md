# Outclass for iOS

Open `Outclass.xcodeproj` in Xcode 16.2 or later. Choose the Outclass scheme and an iPhone running iOS 17 or later. Simulator runs do not require an Apple development team. To install on a physical device, select your Apple development team and a registered bundle identifier in Signing & Capabilities.

TestFlight and App Store uploads require the current App Store Connect toolchain. Build the distribution archive with Xcode 26 or later and the iOS 26 SDK or later.

## Connect to the web deployment

`Outclass.xcconfig` sets `OUTCLASS_BASE_URL` to the production shared host, `https://true-grade-level.vercel.app/outclass`. Use the branded domain root if your web deployment serves Outclass there. For local development on the simulator, run the web project and override the build setting with `http://localhost:3000/outclass`. The URL in xcconfig uses an empty build-setting expansion between slashes because xcconfig treats adjacent slashes as a comment.

Email authentication, enrollment, recovery, guardian consent, profile saves, diagnostics and assessment history use the web app’s existing HTTP routes. The iOS client stores the scoped session cookies in the device Keychain and submits profile and assessment changes with URLSession. The web server owns the Supabase project selection, permissions, scoring and refresh logic. Email confirmation and recovery links open the existing web flow. Return to the app and sign in after confirming or changing a password.

Deploy the web changes in this branch to the same environment to enable enrollment discovery, native guardian insights, badges, skill practice, and social sign-in. The mobile endpoints reuse the existing Outclass schema, item selection and consent checks. All four learner tabs stay visible on older deployments. Skills and Badges show an availability message when their respective mobile routes return 404. Email sign-in, onboarding saves, diagnostics and history remain available.

Enable the Sign in with Apple capability for the release App ID in Apple Developer and regenerate its provisioning profile. Enable Apple in the same Supabase Auth project used by the web app and include the iOS bundle identifier in the provider’s authorized client IDs. Set `OUTCLASS_APPLE_AUTH_ENABLED=true` in the web deployment after configuration. The system Apple button requests email and sends the identity token and original nonce to the backend for verification by Supabase.

iOS shows Google alongside an enabled Apple provider. To enable Google, use the web app’s existing Google provider configuration and add the exact HTTPS URL ending in `/mobile/google` on your Outclass mount to Supabase Auth’s redirect allowlist. The native client uses ASWebAuthenticationSession. The callback returns a short-lived code, and the app exchanges it using the original PKCE verifier cookie.

## Try the learner journey

1. Tap **Build my skill map**. Choose a school setting, grade or age as applicable, goal, one to three subjects, and an assessment length. Selections survive a restart for one hour.
2. Sign in with an existing test account or create one when enrollment is enabled. An existing learner lands on their dashboard. A new learner reviews and saves their plan. Elementary, middle-school and under-13 learners follow the guardian approval flow.
3. Start a first assessment or resume a saved one from **Learn**. After completion, Learn shows daily bridges from mastered skills, goal progress, and any due retention check. Tap the constellation to open **Skills**. Recalibration is available at the bottom of Learn and in **Profile**. Bridge completions use the same lesson receipts and daily goal as the web dashboard.
4. With the mobile routes deployed, open **Skills**, choose a skill, review the example and submit a check. The existing web completion route records the result and XP. Continue to the next skill or see earned badges in **Badges**. Assessment history is inside **Profile**.
5. For a family, choose **I’m setting up for a child**. Log in with a guardian account or choose the account creation link when email enrollment is open. An eligible guardian can establish a PIN, create learner profiles, review a child’s mastery and history, and explicitly enter child mode. Returning to guardian mode requires the guardian PIN.

Use the web app for the founder admin portal, public sprint import and public map sharing.

## Mascot and study companion

The eight transparent poses in the asset catalog come from the supplied idle and reaction sheets. Change `Mascot.name` in `Mascot.swift` to rename the companion throughout the app. Reduce Motion uses a still pose.

Learn uses the same diagnostic, imported baseline and mastered-skill placements as the web dashboard. Older deployments fall back to assessment history. Ask the companion from Learn or a skill. Tapping a starter or the send arrow sends the question directly. The privacy policy describes the data used by the provider. The backend adds mastered skills for the active learner. Chat history lasts for the open sheet.

For App Store distribution, obtain explicit permission before sharing personal data with third-party AI, as required by [App Review Guideline 5.1.2(i)](https://developer.apple.com/app-store/review/guidelines/#data-use-and-sharing). This build includes the provider disclosure in the privacy policy.

Deploy the companion route with the existing generation provider and rate-limit migration. The mounted route is `/outclass/api/companion` for path-scoped cookies. The canonical route is `/api/outclass/companion`. Guardian-linked or elementary/middle-school chat defaults off. Enable `OUTCLASS_COMPANION_CHILD_CHAT_ENABLED` only after configuring approved Zero Data Retention and the appropriate consent for this use.

## Account deletion

Profile and guardian account screens include permanent deletion. The server verifies the current account and blocks child-mode requests. For Apple-linked accounts, configure `OUTCLASS_APPLE_CLIENT_ID` and a current Apple client-secret JWT in `OUTCLASS_APPLE_CLIENT_SECRET`. The app requests a fresh Apple authorization code so the server can revoke access before deleting the shared account.
