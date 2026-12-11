import Link from "next/link";
import { ArrowRight, Compass, Hammer, Medal } from "lucide-react";
import { skillCheckPath } from "@/lib/outclass/skill-check-contract";
import type { learningPlan, SkillMission } from "@/lib/outclass/learning-plan";
import { subjectLabels } from "@/lib/outclass/subjects";

const missionCopy = { repair: "Practice a gap", confirm: "Prove a skill", explore: "Explore a topic" };
const rankIcons = [Compass, Hammer, Medal];

export function missionPath(mission: SkillMission, brandedHost: boolean) {
  return skillCheckPath(mission.target.id, brandedHost, mission.kind === "repair" ? -1 : undefined);
}

export function SkillMissions({ plan, brandedHost }: { plan: ReturnType<typeof learningPlan>; brandedHost: boolean }) {
  return <section className="oc-missions" aria-labelledby="oc-mission-title">
    <h2 id="oc-mission-title">Skill quests</h2>
    <ul className="oc-quest-levels">{plan.ranks.map((rank, i) => {
      const Icon = rankIcons[i];
      return <li key={rank.title}>
        <Icon size={19} aria-hidden="true" />
        <div><strong>{rank.title} · {rank.complete ? "Complete" : "Level " + rank.level}</strong>
          <progress max={rank.goal} value={rank.value} aria-label={rank.title + " progress"} />
          <small>{rank.value} of {rank.goal} {rank.goal === 1 ? rank.unit.replace("topics", "topic").replace("skills", "skill") : rank.unit}</small>
        </div>
      </li>;
    })}</ul>
    {plan.missions.length === 0 && <p>Keep your skills fresh with a review or a new assessment.</p>}
    {plan.missions.map(mission => <Link key={mission.kind} className="oc-quest" href={missionPath(mission, brandedHost)}>
      <span><strong>{missionCopy[mission.kind]}</strong>
        {subjectLabels[mission.target.subject_id]} · {mission.target.strand.title}</span>
      <span>{mission.target.title}<small>{mission.progress} of {mission.goal} skills {mission.unit} in this topic</small></span>
      <ArrowRight size={18} aria-hidden="true" />
    </Link>)}
  </section>;
}
