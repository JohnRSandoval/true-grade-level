import "server-only";

export function outclassEnrollment() {
  const target = process.env.NEXT_PUBLIC_OUTCLASS_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const local = Boolean(target && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/.test(target));
  return {
    guardian: (local && !process.env.VERCEL) || process.env.OUTCLASS_GUARDIAN_EMAIL_ENABLED === "true",
    apple: process.env.OUTCLASS_APPLE_AUTH_ENABLED === "true",
    google: process.env.OUTCLASS_GOOGLE_AUTH_ENABLED === "true",
    publicEmail: local || process.env.OUTCLASS_PUBLIC_EMAIL_ENABLED === "true",
  };
}
