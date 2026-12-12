import React from "react";
import { Check, X } from "lucide-react";
import type { PracticeAnswer } from "@/lib/outclass/work-review/coaching";
import type { PhotoLesson } from "@/lib/outclass/work-review/lesson-contract";
import { OttoMarkdown } from "../otto/OttoMarkdown";

export function PhotoChoices({ part, promptId, choice, answer, select, firstInput }: {
  part: PhotoLesson["parts"][number];
  promptId: string;
  choice: number | null;
  answer?: PracticeAnswer;
  select: (option: number) => void;
  firstInput?: React.Ref<HTMLInputElement>;
}) {
  const finished = answer?.final != null;
  return <fieldset className="wr-options" aria-labelledby={promptId}>
    {part.options.map((text, index) => {
      const right = finished && index === part.correctIndex;
      const missed = answer && !right && (index === answer.first || index === answer.final);
      return <label key={index} data-outcome={right ? "right" : missed ? "miss" : undefined}>
        <input ref={index === 0 ? firstInput : undefined} type="radio" name={promptId}
          checked={(answer?.final ?? choice) === index} disabled={finished || !!missed}
          onChange={() => select(index)} />
        <span>{right ? <Check size={17} aria-label="Correct answer" /> : missed ? <X size={16} aria-label="Incorrect answer" /> : "ABCD"[index]}</span>
        <OttoMarkdown text={text} />
      </label>;
    })}
  </fieldset>;
}
