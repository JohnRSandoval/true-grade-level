import { savedPath } from "@/lib/outclass/path/store";
import { resumePath } from "@/lib/outclass/path/plan";
import { canReviewWork } from "@/lib/outclass/work-review/policy";
import { latestMeasuredMap } from "@/lib/outclass/latest-map";
import { learningPlan } from "@/lib/outclass/learning-plan";
import { learnerSkillStates } from "@/lib/outclass/skill-evidence";
import type { Metadata } from "next";
import { AppShell } from "@/components/outclass/AppShell";
import { DashboardMastery } from "@/components/outclass/DashboardMastery";
import { ProfilePanel } from "@/components/outclass/DashboardPanels";
import { LearnPanel } from "@/components/outclass/LearnPanel";
import { ImportedSprintBaseline } from "@/components/outclass/ImportedSprintBaseline";
import { ShareMapControl } from "@/components/outclass/ShareMapControl";
import { BadgeShelf } from "@/components/outclass/gamification/BadgeShelf";
import { BadgeShowcase } from "@/components/outclass/gamification/BadgeMedal";
import { DiagnosticHistory } from "@/components/outclass/profile/DiagnosticHistory";
import { AccountSettings } from "@/components/outclass/profile/AccountSettings";
import { requireOutclassAccount } from "@/lib/outclass/auth";
import { progressCelebration } from "@/lib/outclass/achievements";
import { showcaseBadges } from "@/lib/outclass/badges";
import { defaultDailyBridgeGoal } from "@/lib/outclass/daily-goal";
import {
  dashboardBadgeProgress, dashboardBridges, dashboardGrades, dashboardLessonPath, graphForLearner, peakGradeDelta, projectedGradeGain,
} from "@/lib/outclass/dashboard";
import { hasOutclassPassword } from "@/lib/outclass/profile";
import { activeStreak, rollingMastery } from "@/lib/outclass/progress-metrics";
import { mixedDailyPath, progressionSeries, utcProgressionStart } from "@/lib/outclass/progression";
import { outclassPath } from "@/lib/outclass/routing";
import { sprintBaselineResponses, sprintImportBridge } from "@/lib/outclass/sprint-import-preview";
import { getOutclassSubjects } from "@/lib/outclass/subject-store";
import { assessmentSubjects } from "@/lib/outclass/subjects";
import "./progress.css";
import "./dashboard.css";
import "./learn.css";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false, follow: false } };

export default async function OutclassDashboard({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string; progress?: string; subject?: string }>;
}) {
  const { database, claims, learnerId, isChild, brandedHost } = await requireOutclassAccount("/dashboard");
  const { notice, progress, subject } = await searchParams;
  const now = Date.now();
  const weekAgo = now - 7 * 86_400_000;
  const [profile, events, due, definitions, owned, receipt, catalog, skills, transfers, diagnostics, daily, publicMap, pins, subjects, sprint, goal] = await Promise.all([
    database.from("outclass_profiles").select("xp,streak_days,last_active_date,current_grade,school_status,primary_goal,focus_subjects,daily_bridge_goal,parent_email,display_name,account_role,guardian_verified_at")
      .eq("user_id", learnerId).maybeSingle(),
    database.from("outclass_progress_events").select("occurred_at,xp_awarded,upgraded_skills,observed_mastery_seconds")
      .eq("user_id", learnerId).gte("occurred_at", utcProgressionStart(now, 30)).order("occurred_at", { ascending: false }),
    database.from("outclass_user_skill_states").select("skill_node_id")
      .eq("user_id", learnerId).eq("status", "mastered").lte("next_review_at", new Date(now).toISOString())
      .order("next_review_at").order("skill_node_id"),
    database.from("outclass_achievements").select("*").order("title"),
    database.from("outclass_user_achievements").select("achievement_id,unlocked_at").eq("user_id", learnerId),
    typeof progress === "string" && progress.length <= 180 ? database.from("outclass_progress_events").select("*")
      .eq("user_id", learnerId).eq("event_key", progress).maybeSingle() : null,
    database.from("outclass_skill_nodes").select("*").order("grade_equivalent").order("slug"),
    learnerSkillStates(database, learnerId),
    database.from("outclass_transfer_edges").select("*"),
    database.from("outclass_diagnostic_sessions").select("completed_at,subject_scores_json")
      .eq("user_id", learnerId).eq("status", "completed").neq("duration_minutes", 3).order("completed_at", { ascending: false }).limit(2),
    isChild ? database.rpc("outclass_daily_bridge_progress_for", { learner_id: learnerId }).single()
      : database.rpc("outclass_daily_bridge_progress").single(),
    isChild ? null : database.from("outclass_public_maps").select("slug").eq("user_id", learnerId).maybeSingle(),
    database.from("outclass_profiles").select("showcase_badge_ids").eq("user_id", learnerId).maybeSingle(),
    getOutclassSubjects(),
    isChild ? null : database.from("outclass_diagnostic_sessions").select("responses_json,completed_at,subject_scores_json")
      .eq("user_id", learnerId).eq("duration_minutes", 3).eq("status", "completed").maybeSingle(),
    savedPath(database, learnerId),
  ]);
  const photos = canReviewWork(profile.data, isChild) && !!process.env.OPENAI_API_KEY;
  const stats = rollingMastery((events.data ?? []).filter(event => Date.parse(event.occurred_at) >= weekAgo));
  const history = diagnostics.data ?? [];
  const nodes = graphForLearner(catalog.data ?? [], skills.data ?? []);
  const grades = dashboardGrades(nodes, await latestMeasuredMap(database, learnerId, history[0]), subjects, sprint?.data ?? undefined);
  const focus = profile.data?.focus_subjects ?? [];
  const core = assessmentSubjects(subjects);
  const assessed = new Set(core.map(subject => subject.id));
  const active = nodes.filter(node => assessed.has(node.subject_id));
  const bridges = dashboardBridges(active, transfers.data ?? [], focus);
  const baseline = sprintBaselineResponses.safeParse(sprint?.data?.responses_json).data;
  const suggested = baseline ? sprintImportBridge(baseline,
    (catalog.data ?? []).filter(node => assessed.has(node.subject_id)), transfers.data ?? []) : null;
  // Use the current path so a new gap or stronger evidence can change an old sprint suggestion.
  const originalBridge = suggested && bridges.find(bridge => bridge.target.id === suggested.target.id);
  const dailyGoal = daily.data && !profile.error ? {
    target: profile.data?.daily_bridge_goal ?? defaultDailyBridgeGoal,
    completed: daily.data.completed,
    bonusXp: daily.data.bonus_xp,
  } : null;
  const path = mixedDailyPath(bridges, focus, dailyGoal?.completed ?? 0);
  const points = events.error ? null : progressionSeries(events.data ?? [], now);
  const badges = definitions.data ?? [];
  const earned = owned.data ?? [];
  const showcase = pins.error ? [] : showcaseBadges(badges, earned, pins.data?.showcase_badge_ids ?? null);
  const grade = profile.data?.current_grade ?? null;
  // Use the whole schedule for the path, even if the oldest review belongs
  // to another subject. Direct misses can reopen a previously mastered skill.
  const mastered = new Map(nodes.filter(n => n.status === "mastered").map(n => [n.id, n.title]));
  const dueIds = new Set(due.data?.map(row => row.skill_node_id).filter(id => mastered.has(id)));
  const unavailable = catalog.error || skills.error || due.error;
  const savedGoal = unavailable || !profile.data || transfers.error || diagnostics.error ? null
    : resumePath(active, goal, { bridges, dueIds, brandedHost, grades, grade });
  const reviewId = [...dueIds].find(id => id !== savedGoal?.step?.id);
  const review = unavailable ? undefined : reviewId ? { id: reviewId, title: mastered.get(reviewId)! } : null;
  const canShare = publicMap && profile.data?.parent_email === null
    && ["high_school", "college", "out_of_school"].includes(profile.data.school_status ?? "")
    && !publicMap.error && (publicMap.data || Object.values(grades).some(value => value !== null));
  const share = canShare ? <ShareMapControl key="share" initialSlug={publicMap.data?.slug ?? null} brandedHost={brandedHost} /> : null;
  const momentum = {
    xp: profile.data?.xp ?? 0,
    streak: activeStreak(profile.data?.streak_days ?? 0, profile.data?.last_active_date ?? null),
  };
  const message = notice === "signout" ? "We couldn’t sign you out. Please try again."
    : notice === "review-unavailable" ? "The review is no longer available."
      : !profile.data ? "We couldn’t load your Outclass profile. Try reloading the page."
        : catalog.error || skills.error || transfers.error || diagnostics.error
          ? "Some mastery information couldn’t load. Refresh to try again." : null;

  return (
    <AppShell dashboard={outclassPath("/dashboard", brandedHost)} momentum={momentum} notice={message}
      event={receipt?.data ? progressCelebration(receipt.data) : null}
      childMode={isChild ? { name: profile.data?.display_name ?? null, guardian: outclassPath("/guardian", brandedHost) } : undefined}
      panels={{
        learn: <LearnPanel goal={savedGoal} canReviewWork={photos} plan={learningPlan(active, grades, focus, grade)} name={profile.data?.display_name} grades={grades} path={path} bridges={bridges} points={points} subjects={core} hasBaseline={Boolean(baseline || history.length)}
          dailyGoal={dailyGoal} review={review} brandedHost={brandedHost} />,
        map: <>
          {baseline && <ImportedSprintBaseline responses={baseline} bridge={originalBridge ?? bridges[0] ?? null} brandedHost={brandedHost} />}
          <DashboardMastery canReviewWork={photos} brandedHost={brandedHost} grades={grades} subjects={subjects} nodes={nodes} bridges={bridges}
            initialSubject={subjects.find(s => s.id === subject)?.id ?? focus[0]} grade={grade} share={share} />
        </>,
        badges: <BadgeShelf badges={badges} earned={earned}
          selected={showcase.map(badge => badge.id)} brandedHost={brandedHost}
          endpoint={pins.error ? null : outclassPath("/dashboard/showcase", brandedHost)}
          practice={path[0] ? dashboardLessonPath(path[0], brandedHost) : outclassPath("/dashboard?tab=map", brandedHost)}
          progress={dashboardBadgeProgress(nodes, history, momentum.streak, grade, subjects)} />,
        profile: <ProfilePanel settings={profile.data} email={!isChild && typeof claims.email === "string" ? claims.email : null}
          isChild={isChild} subjects={subjects}
          brandedHost={brandedHost} averageDays={stats.averageDays} peakDelta={peakGradeDelta(grades, grade)}
          projection={projectedGradeGain(history, subjects)} share={share}
          showcase={<BadgeShowcase key="showcase" badges={showcase} />}
          history={<DiagnosticHistory key="history" currentGrades={grades} brandedHost={brandedHost} subjects={subjects} />}
          accountSecurity={isChild ? null : <AccountSettings key="security" displayName={profile.data?.display_name ?? null}
            passwordAvailable={hasOutclassPassword(claims.app_metadata)} brandedHost={brandedHost} />} />,
      }} />
  );
}
