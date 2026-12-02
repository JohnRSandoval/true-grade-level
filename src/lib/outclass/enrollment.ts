import "server-only";

export function outclassEnrollment() {
  const target = process.env.NEXT_PUBLIC_OUTCLASS_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const local = Boolean(target && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/.test(target));
  return {
    guardian: local && !process.env.VERCEL,
    google: process.env.OUTCLASS_GOOGLE_AUTH_ENABLED === "true",
    publicEmail: local || process.env.OUTCLASS_PUBLIC_EMAIL_ENABLED === "true",
  };
}
