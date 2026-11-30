# Spiky Diagnostic — Week 1 & Week 2 Build

Adaptive 3-minute IRT diagnostic, dynamic Open Graph share cards, Friend-vs-Friend chart overlay mode, and email-gated waitlist for the unbundled mastery engine.

## What's Included

### Week 1: Calibrated Bank + 3-Minute Adaptive Scoring (Next.js + Supabase)
- **48 IRT-Calibrated Items** (`src/data/questions.json`): 12 items across each of 4 axes (`Quantitative Math`, `Systems & CS`, `Verbal & Rhetoric`, `Scientific & Pattern Reasoning`), spanning Middle School (Grade 6–7) through College Year 3, each tagged with `irtDifficulty (b)`, `irtDiscrimination (a)`, `explanation`, and cross-domain `transferHook`.
- **2PL Adaptive IRT Engine** (`src/lib/irt.ts`):
  - **3-Minute Sprint (`sprint_12`)**: 12 items (3 per domain), round-robin across axes, starting at `b = 0.0` and stepping `±0.85` on correct/incorrect.
  - **Deep Baseline (`deep_48`)**: full 48-item adaptive traversal.
  - **Bayesian EAP Scoring**: 121-point quadrature 2PL posterior mean (`theta`) and standard error (`SE`), normalized `0–100` score, grade equivalent, **Spikiness Index (`0–10`)**, archetype classification, and personalized **Strength-to-Gap Transfer Bridges**.
- **Supabase Schema & RLS** (`supabase/migrations/001_initial_schema.sql`): `calibrated_questions`, `diagnostic_sessions`, `diagnostic_responses`, and `waitlist_signups` tables with Row Level Security policies.
- **Zero-Friction Local Fallback** (`src/lib/storage.ts`): automatically persists to Supabase when env vars are set, or falls back seamlessly to `.data/store.json` locally so every flow works immediately out of the box.

### Week 2: Viral Share Mechanics + Email-Gated Waitlist
- **Dynamic OG Share Cards** (`src/app/api/og/route.tsx` + `generateMetadata` in `src/app/r/[slug]/page.tsx`): generates live `1200×630` PNG cards rendering the user's exact spiky 4-axis radar polygon, Spikiness Index, and grade equivalents for iMessage, Discord, Slack, and X — including **Friend-vs-Friend Overlay OG Cards** when `?vs=<slug>` is present.
- **Friend-vs-Friend Overlay Mode** (`/r/[slug]?vs=[otherSlug]` + `/?challenge=[slug]`): superimposes two spiky polygons (Cobalt vs. Emerald), calculates Skill Complementarity %, Combined Team Ceiling, per-axis deltas, and Mutual Teaching Edges.
- **Email-Gated Waitlist** (`src/components/WaitlistGate.tsx` + `POST /api/waitlist`): reveals 2 teaser strength-to-gap transfer bridges immediately, gates the full 4-bridge blueprint + 14-day study plan behind an email & learner-role waitlist form, and persists signups to Supabase `waitlist_signups` (or local fallback).

## Local Development

```bash
npm install
npm test        # Run IRT & 48-item bank unit tests
npm run dev     # Start at http://localhost:3000
```

Built-in demo URLs:
- Landing page: `http://localhost:3000/`
- Adaptive 3-min sprint: `http://localhost:3000/diagnostic`
- Live spiky result: `http://localhost:3000/r/demo-maya`
- Friend-vs-Friend overlay: `http://localhost:3000/r/demo-maya?vs=demo-dev`
- Dynamic OG PNG (single): `http://localhost:3000/api/og?slug=demo-maya`
- Dynamic OG PNG (overlay): `http://localhost:3000/api/og?slug=demo-maya&vs=demo-dev`

## Connect Supabase & Deploy to Vercel

1. Create a Supabase project and run [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) in the SQL Editor.
2. Copy `.env.example` to `.env.local` and set:
   - `NEXT_PUBLIC_SITE_URL` (your production domain, e.g. `https://spiky.yourdomain.com`, required so OG image URLs resolve in iMessage/Discord)
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (optional, recommended for server routes)
3. Deploy with Vercel (`vercel --prod`) with the same environment variables configured.
