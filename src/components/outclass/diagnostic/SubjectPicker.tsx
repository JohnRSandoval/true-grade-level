import { BookOpen, Calculator, Cog, FlaskConical, LayoutGrid, Palette, PenLine } from "lucide-react";
import type { SubjectOption } from "@/lib/outclass/subjects";
import type { OutclassDiagnosticDuration, OutclassSubjectId } from "@/lib/outclass/types";

const icons = {
  reading: BookOpen, writing: PenLine, math: Calculator, science: FlaskConical, engineering: Cog, arts: Palette,
};

export function assessmentLink(base: string, duration?: OutclassDiagnosticDuration, subject?: OutclassSubjectId) {
  const params = new URLSearchParams();
  if (duration) params.set("duration", String(duration));
  if (subject) params.set("subject", subject);
  return params.size ? base + "?" + params : base;
}

export function SubjectPicker({ base, subjects, selected, duration }: {
  base: string; subjects: readonly SubjectOption<OutclassSubjectId>[];
  selected?: OutclassSubjectId; duration?: OutclassDiagnosticDuration;
}) {
  return <nav aria-label="Assessment subjects" className="oc-assessment-scope">
    <a href={assessmentLink(base, duration)} aria-current={!selected ? "page" : undefined}>
      <LayoutGrid size={17} aria-hidden="true" /> All subjects
    </a>
    {subjects.map(({ id, title }) => {
      const Icon = icons[id];
      return <a key={id} href={assessmentLink(base, duration, id)} aria-current={selected === id ? "page" : undefined}>
        <Icon size={17} aria-hidden="true" /> {title}
      </a>;
    })}
  </nav>;
}
