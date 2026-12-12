import type { Metadata } from "next";
import { ArrowRight, Check, ChevronDown, CircleCheck, Clock3, Flag, FlaskConical, Target } from "lucide-react";
import { z } from "zod";
import { OttoCompanionDrawer } from "@/components/outclass/otto/OttoCompanionDrawer";
import { PathDates, PathPicker } from "@/components/outclass/path/PathPicker";
import { requireOutclassAccount } from "@/lib/outclass/auth";
import { dashboardBridges, dashboardGrades, graphForLearner } from "@/lib/outclass/dashboard";
import { latestMeasuredMap } from "@/lib/outclass/latest-map";
import { labForSkill, labs } from "@/lib/outclass/labs/catalog";
import { readPace, studyPath, suggestGoals } from "@/lib/outclass/path/plan";
import { readPath } from "@/lib/outclass/path/store";
import { outclassPath } from "@/lib/outclass/routing";
import { skillCheckPath } from "@/lib/outclass/skill-check-contract";
import { learnerSkillStates } from "@/lib/outclass/skill-evidence";
import { strandFor } from "@/lib/outclass/strands";
import { isAssessedSubject, subjectLabels } from "@/lib/outclass/subjects";
import "./path.css";

export const metadata: Metadata = { title: "My learning path", robots: { index: false, follow: false } };
const action = { lesson: "Open lesson", review: "Start review", check: "Check skill", practice: "Start practice" };
const label = { lesson: "Lesson", review: "Review", check: "Skill check", practice: "Guided practice" };

function Missing({ endpoint, message }: { endpoint: string; message: string }) {
  return <main className="oc-account oc-review"><section className="oc-card oc-account-card">
    <h1>Learning path</h1><p>{message}</p>
    <a className="oc-inline-link" href={endpoint}>Choose another goal</a>
  </section></main>;
}

export default async function PathPage({ searchParams }: {
  searchParams: Promise<{ goal?: string; minutes?: string; notice?: string }>;
}) {
  const query = await searchParams;
  const requested = z.uuid().safeParse(query.goal).data;
  const account = await requireOutclassAccount("/path" + (requested ? "?goal=" + requested : ""));
  const { database, learnerId, brandedHost } = account;
  const base = outclassPath("/path", brandedHost);
  const map = outclassPath("/dashboard?tab=map", brandedHost);
  const now = Date.now();
  const [profile, catalog, evidence, edges, reviews, diagnostics, sprint, preference] = await Promise.all([
    database.from("outclass_profiles").select("focus_subjects,primary_goal,current_grade,daily_bridge_goal")
      .eq("user_id", learnerId).maybeSingle(),
    database.from("outclass_skill_nodes").select("*").order("grade_equivalent").order("slug"),
    learnerSkillStates(database, learnerId),
    database.from("outclass_transfer_edges").select("*"),
    database.from("outclass_user_skill_states").select("skill_node_id")
      .eq("user_id", learnerId).eq("status", "mastered").lte("next_review_at", new Date(now).toISOString()),
    database.from("outclass_diagnostic_sessions").select("completed_at,subject_scores_json")
      .eq("user_id", learnerId).eq("status", "completed").neq("duration_minutes", 3)
      .order("completed_at", { ascending: false }).limit(1).maybeSingle(),
    database.from("outclass_diagnostic_sessions").select("completed_at,subject_scores_json")
      .eq("user_id", learnerId).eq("status", "completed").eq("duration_minutes", 3)
      .order("completed_at", { ascending: false }).limit(1).maybeSingle(),
    readPath(database, learnerId),
  ]);
  if (catalog.error || evidence.error || !profile.data) {
    return <Missing endpoint={map} message="We couldn’t load your skill map. Reopen it and try again." />;
  }

  const nodes = graphForLearner(catalog.data.filter(n => isAssessedSubject(n.subject_id)), evidence.data);
  const assessment = await latestMeasuredMap(database, learnerId, diagnostics.data ?? undefined)
    .catch(() => diagnostics.data ?? undefined);
  const grades = dashboardGrades(nodes, assessment, undefined, sprint.data ?? undefined);
  const recommendations = suggestGoals(nodes, grades, profile.data);
  const saved = preference.saved;
  const target = nodes.find(n => n.id === (requested ?? saved?.target_node_id)) ?? recommendations[0] ?? nodes.at(-1);
  if (!target) return <Missing endpoint={map} message="No skills are available yet." />;
  const minutes = readPace(query.minutes) ?? saved?.weekly_minutes
    ?? ({ 1: 20, 3: 40, 5: 60 } as const)[profile.data.daily_bridge_goal] ?? 40;
  const path = studyPath(nodes, target.id, minutes, {
    bridges: dashboardBridges(nodes, edges.data ?? [], profile.data.focus_subjects),
    dueIds: new Set(reviews.data?.map(row => row.skill_node_id)),
    grade: grades[target.subject_id] ?? profile.data.current_grade, brandedHost,
  });
  if (!path) return <Missing endpoint={map} message="A foundation for this goal isn’t available yet." />;

  const active = saved?.target_node_id === target.id && saved.weekly_minutes === minutes;
  const choices = nodes.map(n => ({ id: n.id, title: n.title, grade: n.grade_equivalent, topic: strandFor(n.slug).title,
    subject: subjectLabels[n.subject_id], mastered: n.status === "mastered" }));
  const { next, weeks, known, likely, required } = path;
  const complete = known.length === required.length;
  const current = path.shortcut?.node ?? next?.node ?? target;
  const other = recommendations.filter(n => n.id !== target.id).slice(0, 3);
  const notice = !preference.available ? "Your saved goal is unavailable. You can still preview a path and practice."
    : query.notice === "unavailable" ? "Your changes weren’t saved. Try saving again."
    : query.notice === "changed" ? "Your active profile changed. Check the goal before saving."
    : query.notice === "invalid" || (query.goal !== undefined && requested !== target.id) ? "That choice isn’t available. Pick another skill below."
    : query.notice === "saved" && active ? "Goal saved. Return here anytime to pick up where you left off."
    : reviews.error || edges.error ? "Some reviews or lesson links couldn’t load. Skill practice is still available." : null;
  const lab = labs.find(candidate => candidate.key === labForSkill(target.slug));
  return <main className="oc-path">
    <header className="oc-path-top">
      <h1>My learning path</h1>
      <OttoCompanionDrawer brandedHost={brandedHost} stage="map" title={target.title} skillId={current.id}
        material={["My goal is " + target.title, "I have " + minutes + " minutes a week.",
          known.length ? "I’ve mastered " + known.map(n => n.title).join(", ") : "I’m just getting started",
          "My next steps are " + (weeks[0]?.steps.map(step => step.node.title).join(", ") ?? "complete")].join(". ")} />
    </header>
    {notice && <p className="oc-path-notice" role="status">{notice}</p>}
    <div className="oc-path-grid">
      <div>
        <section className="oc-card oc-path-hero">
          <div className="oc-path-tag"><Target size={17} aria-hidden="true" />
            {active ? "Saved goal" : requested ? "Goal preview" : "Suggested goal"} · {subjectLabels[target.subject_id]}
          </div>
          <h2>{target.title}</h2>
          <div className="oc-path-facts">
            <span>{minutes} min per week</span>
            <span>{weeks.length ? "About " + weeks.length + (weeks.length === 1 ? " week" : " weeks") + " left" : "Goal reached"}</span>
            {active && <PathDates at={Date.parse(saved.started_at)} />}
          </div>
          <progress className="oc-progress" aria-label="Skills mastered" max={required.length} value={known.length} />
          <div className="oc-path-facts"><strong>{known.length} of {required.length} skills mastered</strong>
            {!!likely.length && <a href="#likely">{likely.length} likely foundations set aside</a>}
          </div>
          <div className="oc-path-actions">
            {active ? <a className="oc-button oc-button--primary" href={path.shortcut?.href ?? next?.href ?? "#path-settings"}>
              {path.shortcut ? "Check my starting point" : next ? action[next.kind] : "Choose a new goal"} <ArrowRight size={17} aria-hidden="true" /></a>
              : preference.available && <form method="post" action={base + "/save"}>
                <input type="hidden" name="learner" value={learnerId} />
                <input type="hidden" name="goal" value={target.id} />
                <input type="hidden" name="minutes" value={minutes} />
                <button className="oc-button oc-button--primary">
                  {saved ? saved.target_node_id === target.id ? "Save pace" : "Replace saved goal" : "Save this path"}
                </button>
              </form>}
            {!active && saved && <a href={base} className="oc-inline-link">Resume saved path</a>}
            <a href="#path-settings" className="oc-inline-link">Edit goal or pace</a>
          </div>
          {!active && saved && <p>Changing your goal keeps all your skill progress.</p>}
        </section>

        {complete && <section className="oc-card oc-path-finish"><CircleCheck size={22} aria-hidden="true" />
          <div><h2>Goal reached</h2><p>You've mastered the required skills. Pick another goal or refresh a skill below.</p></div>
        </section>}
        {!!weeks.length && <>
          <h2 className="oc-path-section">Weekly milestones</h2>
          <p className="oc-path-sub">About {path.minutes} minutes of work ahead. These estimates update after each check, lesson or review.</p>
          {path.shortcut && <p className="oc-path-skip">Already know the basics?{" "}
            <a className="oc-inline-link" href={path.shortcut.href}>Check “{path.shortcut.node.title}” first</a>
          </p>}
          {weeks.map((week, index) => <details key={week.steps[0].node.id} className="oc-card oc-path-week" open={index === 0}>
            <summary>
              <span className="oc-path-index">{index + 1}</span>
              <span><small>{index === 0 ? "Next 7 days" : "Week " + (index + 1)}<PathDates at={now} week={index} /></small>
                <strong>{week.steps.at(-1)!.node.title}</strong></span>
              <span className="oc-path-time"><Clock3 size={14} aria-hidden="true" />{week.minutes} min</span>
              <ChevronDown size={18} aria-hidden="true" />
            </summary>
            <ol>{week.steps.map(step => <li key={step.node.id}>
              <div>
                <small>{step === next ? path.shortcut ? "Start from basics · " : "Up next · " : ""}{label[step.kind]} · {step.minutes} min</small>
                <h3>{step.node.title}</h3>
                <p>{step.reason}</p>
                {step.kind === "practice" && step.node.status === "unmapped" &&
                  <a className="oc-inline-link" href={skillCheckPath(step.node.id, brandedHost)}>Try the check first</a>}
              </div>
              <a className={step === next ? "oc-button oc-button--primary" : "oc-inline-link"} href={step.href}>
                {action[step.kind]} <ArrowRight size={15} aria-hidden="true" /></a>
            </li>)}</ol>
          </details>)}
        </>}
        {known.length > 0 && <details className="oc-card oc-path-evidence">
          <summary>Mastered skills ({known.length})</summary>
          {known.map(n => <p key={n.id}><Check size={16} aria-hidden="true" /> {n.title}</p>)}
        </details>}
        {likely.length > 0 && <details className="oc-card oc-path-evidence" id="likely">
          <summary>Likely foundations ({likely.length})</summary>
          <p>These support a skill you’ve mastered. They stay outside the mastery count until you check them directly.</p>
          {likely.map(n => <a key={n.id} className="oc-inline-link" href={skillCheckPath(n.id, brandedHost)}>Check “{n.title}”</a>)}
        </details>}
      </div>
      <aside>
        <PathPicker key={target.id + minutes} endpoint={base} goal={target.id} choices={choices} pace={minutes} />
        {lab && <section className="oc-card oc-path-links">
          <h2><FlaskConical size={19} aria-hidden="true" /> Try a lab</h2><p>{lab.question}</p>
          <a href={outclassPath("/labs?" + new URLSearchParams({ lab: lab.key, skill: target.slug }), brandedHost)}>
            {lab.title}<ArrowRight size={16} aria-hidden="true" /></a>
        </section>}
        {!!other.length && <section className="oc-card oc-path-links">
          <h2><Flag size={18} aria-hidden="true" /> Other goals for you</h2>
          {other.map(n => <a key={n.id} href={base + "?goal=" + n.id + "&minutes=" + minutes}>
            <span><small>{subjectLabels[n.subject_id]} · {strandFor(n.slug).title}</small>{n.title}</span>
            <ArrowRight size={16} aria-hidden="true" /></a>)}
        </section>}
      </aside>
    </div>
  </main>;
}
