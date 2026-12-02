"use client";

import { Pencil, Plus, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { dailyBridgeGoals, defaultDailyBridgeGoal } from "@/lib/outclass/daily-goal";
import { childAvatarColors } from "@/lib/outclass/family-forms";
import { FIRST_COLLEGE_GRADE, MAX_OUTCLASS_GRADE } from "@/lib/outclass/grades";
import { goalOptions } from "@/lib/outclass/onboarding";
import type { SubjectOption } from "@/lib/outclass/subjects";
import type { OutclassChildProfile, OutclassSubjectId } from "@/lib/outclass/types";
import { TactileButton } from "./ui/TactileButton";

type EditableProfile = Pick<OutclassChildProfile,
  "id" | "display_name" | "avatar_color" | "current_grade" | "primary_goal" | "focus_subjects" | "daily_goal_target" | "under_13">;

function gradeName(grade: number) {
  if (grade === 0) return "Kindergarten";
  return grade < FIRST_COLLEGE_GRADE ? `Grade ${grade}` : `College Year ${grade - FIRST_COLLEGE_GRADE + 1}`;
}

export function GuardianChildForm({ action, profile, draftId, subjects }: {
  action: string; profile?: EditableProfile; draftId?: string; subjects: readonly SubjectOption<OutclassSubjectId>[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const [focus, setFocus] = useState<OutclassSubjectId[]>(() =>
    profile?.focus_subjects.filter(id => subjects.some(subject => subject.id === id)) ?? []);

  return <>
    <TactileButton variant={profile ? "secondary" : "primary"} onClick={() => dialog.current?.showModal()}>
      {profile ? <Pencil size={16} aria-hidden="true" /> : <Plus size={19} aria-hidden="true" />}
      {profile ? "Edit profile" : "Add learner"}
    </TactileButton>
    <dialog className="oc-family-dialog" ref={dialog} aria-labelledby={heading}>
      <header>
        <h2 id={heading}>{profile ? "Edit learner profile" : "Add a learner"}</h2>
        <button type="button" aria-label="Close" onClick={() => dialog.current?.close()}><X size={21} aria-hidden="true" /></button>
      </header>
      <form action={action} method="post" className="oc-family-form">
        <input type="hidden" name="action" value="save" />
        {profile && <input type="hidden" name="childId" value={profile.id} />}
        {draftId && <input type="hidden" name="draftId" value={draftId} />}
        <div className="oc-family-form-grid">
          <label>First name or nickname<input name="name" type="text" maxLength={48} defaultValue={profile?.display_name} required /></label>
          <label>Avatar color<select name="avatar" defaultValue={profile?.avatar_color ?? "mint"}>
            {childAvatarColors.map(color => <option key={color} value={color}>{color[0].toUpperCase() + color.slice(1)}</option>)}
          </select></label>
          <label>Grade or college year<select name="grade" defaultValue={profile?.current_grade ?? ""} required>
            <option value="" disabled>Choose a grade</option>
            {Array.from({ length: MAX_OUTCLASS_GRADE + 1 }, (_, grade) =>
              <option key={grade} value={grade}>{gradeName(grade)}</option>)}
          </select></label>
          <label>Age range<select name="age" defaultValue={profile ? profile.under_13 ? "under_13" : "13_plus" : ""} required>
            <option value="" disabled>Choose an age range</option>
            <option value="under_13">Under 13</option><option value="13_plus">13 or older</option>
          </select></label>
          <label>Learning goal<select name="goal" defaultValue={profile?.primary_goal ?? "fill_gaps"}>
            {goalOptions.map(goal => <option key={goal.value} value={goal.value}>{goal.title}</option>)}
          </select></label>
          <label>Daily goal<select name="dailyTarget" defaultValue={profile?.daily_goal_target ?? defaultDailyBridgeGoal}>
            {dailyBridgeGoals.map(count => <option key={count} value={count}>{count} {count === 1 ? "lesson" : "lessons"}</option>)}
          </select></label>
        </div>
        <fieldset>
          <legend>Focus subjects <span>Choose one to three</span></legend>
          <div className="oc-family-checkboxes">
            {subjects.map(({ id: subject, title: label }) => {
              const checked = focus.includes(subject);
              return <label key={subject}><input type="checkbox" name="subjects" value={subject} checked={checked}
                disabled={!checked && focus.length === 3}
                onChange={() => setFocus(previous => checked ? previous.filter(item => item !== subject) : [...previous, subject])} />
                {label}</label>;
            })}
          </div>
          {subjects.length === 0 && <p role="status">Focus subjects are unavailable right now.</p>}
        </fieldset>
        <label className="oc-family-consent"><input type="checkbox" name="consent" required />
          <span>I’m this learner’s parent or legal guardian, and I approve their use of Outclass.</span></label>
        <TactileButton type="submit" disabled={focus.length === 0}>Save profile</TactileButton>
      </form>
    </dialog>
  </>;
}
