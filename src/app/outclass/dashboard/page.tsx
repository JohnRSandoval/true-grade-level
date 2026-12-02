import type { Metadata } from "next";
import Link from "next/link";
import { DashboardMastery } from "@/components/outclass/DashboardMastery";
import { LearningMomentum, ProgressPanels } from "@/components/outclass/gamification/ProgressPanels";
import { OutclassCard } from "@/components/outclass/ui/OutclassCard";
import { TactileButton } from "@/components/outclass/ui/TactileButton";
import { requireOutclassAccount } from "@/lib/outclass/auth";
import { progressCelebration } from "@/lib/outclass/achievements";
import { dashboardBridges, dashboardGrades, graphForLearner, peakGradeDelta, projectedGradeGain } from "@/lib/outclass/dashboard";
import { activeStreak, rollingMastery } from "@/lib/outclass/progress-metrics";
import { dueReview } from "@/lib/outclass/reviews";
import { outclassPath } from "@/lib/outclass/routing";
import "./progress.css";
import "./dashboard.css";

export const metadata: Metadata = { title: "Your mastery dashboard", robots: { index: false, follow: false } };

export default async function OutclassDashboard({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string; progress?: string }>;
}) {
  const { supabase, claims, brandedHost } = await requireOutclassAccount("/dashboard");
  const { notice, progress } = await searchParams;
  const { error } = await supabase.from("outclass_profiles").upsert(
    { user_id: claims.sub },
    { onConflict: "user_id", ignoreDuplicates: true },
  );
  const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const [profile, recent, due, definitions, owned, receipt, catalog, skills, transfers, diagnostics] = await Promise.all([
    supabase.from("outclass_profiles").select("xp,streak_days,last_active_date,current_grade,focus_subjects")
      .eq("user_id", claims.sub).maybeSingle(),
    supabase.from("outclass_progress_events").select("upgraded_skills,observed_mastery_seconds")
      .eq("user_id", claims.sub).gte("occurred_at", weekAgo),
    dueReview(supabase, claims.sub).catch(() => null),
    supabase.from("outclass_achievements").select("*").order("title"),
    supabase.from("outclass_user_achievements").select("achievement_id").eq("user_id", claims.sub),
    typeof progress === "string" && progress.length <= 180 ? supabase.from("outclass_progress_events").select("*")
      .eq("user_id", claims.sub).eq("event_key", progress).maybeSingle() : null,
    supabase.from("outclass_skill_nodes").select("*").order("grade_equivalent").order("slug"),
    supabase.from("outclass_user_skill_states").select("skill_node_id,mastery_prob,status").eq("user_id", claims.sub),
    supabase.from("outclass_transfer_edges").select("*"),
    supabase.from("outclass_diagnostic_sessions").select("completed_at,subject_scores_json")
      .eq("user_id", claims.sub).eq("status", "completed").order("completed_at", { ascending: false }).limit(2),
  ]);
  const stats = rollingMastery(recent.data ?? []);
  const review = due?.outclass_skill_nodes ? { id: due.skill_node_id, title: due.outclass_skill_nodes.title } : null;
  const history = diagnostics.data ?? [];
  const nodes = graphForLearner(catalog.data ?? [], skills.data ?? []);
  const grades = dashboardGrades(nodes, history[0]);
  const focus = profile.data?.focus_subjects ?? [];
  const bridges = dashboardBridges(nodes, transfers.data ?? [], focus);

  return (
    <main className="oc-account oc-dashboard">
      <OutclassCard className="oc-account-card">
        <h1>Your mastery dashboard</h1>
        <p>{typeof claims.email === "string" ? `Signed in as ${claims.email}.` : "You’re signed in."}</p>
        {error && <p className="oc-auth-message" role="status">We couldn’t load your Outclass profile. Try reloading the page.</p>}
        {notice === "signout" && <p className="oc-auth-message" role="status">We couldn’t sign you out. Please try again.</p>}
        {notice === "review-unavailable" && <p className="oc-auth-message" role="status">The review is no longer available.</p>}
        {(catalog.error || skills.error || transfers.error || diagnostics.error) &&
          <p className="oc-auth-message" role="status">Some mastery information couldn’t load. Refresh to try again.</p>}
        <div className="oc-account-actions">
          <form action={outclassPath("/auth", brandedHost)} method="post">
            <input type="hidden" name="mode" value="logout" />
            <TactileButton variant="secondary" type="submit">Sign out</TactileButton>
          </form>
          <Link className="oc-inline-link" href={outclassPath("/", brandedHost) + "#mastery"}>Explore the sample map</Link>
        </div>
      </OutclassCard>
      <LearningMomentum
        xp={profile.data?.xp ?? 0}
        streak={activeStreak(profile.data?.streak_days ?? 0, profile.data?.last_active_date ?? null)}
        upgraded={stats.upgraded}
        averageDays={stats.averageDays}
        peak={peakGradeDelta(grades, profile.data?.current_grade ?? null)}
        weeklyProjection={projectedGradeGain(history)}
      />
      <DashboardMastery brandedHost={brandedHost} grades={grades} nodes={nodes} bridges={bridges} initialSubject={focus[0]} />
      <ProgressPanels
        brandedHost={brandedHost}
        badges={definitions.data ?? []}
        earned={owned.data?.map(badge => badge.achievement_id) ?? []}
        review={review}
        event={receipt?.data ? progressCelebration(receipt.data) : null}
      />
    </main>
  );
}
