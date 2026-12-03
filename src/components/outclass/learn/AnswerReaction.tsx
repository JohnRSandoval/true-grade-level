import type { RunFeedback } from "@/lib/outclass/lessons/contract";
import { OttoMascot } from "../otto/OttoMascot";
import "./study-figure.css";

export function AnswerReaction({ feedback }: { feedback: RunFeedback }) {
  return <div className="oc-answer-reaction" data-correct={feedback.correct} role="status">
    <OttoMascot mood={feedback.correct ? "celebrating" : "encouraging"} size={56} />
    <div><strong>{feedback.correct ? "You got it!" : "Let’s work through this."}</strong>{feedback.message}</div>
  </div>;
}
