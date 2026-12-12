import type { AnswerReview as Review } from "@/lib/pilot-report";

export function AnswerReview({ review }: { review: Review }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl text-[#0e1c43]">Your answer breakdown</h2>
        {review.missed.length ? (
          <div className="mt-4 divide-y divide-slate-800 border-y border-[#dce4f3]">
            {review.missed.map((item) => (
              <details key={item.id} className="py-3">
                <summary className="cursor-pointer rounded text-sm font-semibold text-[#0e1c43] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
                  {item.skill}
                </summary>
                <div className="mt-2 space-y-2 pl-4 text-sm leading-relaxed text-slate-600">
                  <p>{item.prompt}</p>
                  <p><strong className="text-amber-800">Your answer</strong> · {item.selected}</p>
                  <p><strong className="text-emerald-800">Correct answer</strong> · {item.correct}</p>
                  <p>{item.explanation}</p>
                </div>
              </details>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-600">You got every question right.</p>
        )}
      </div>
      <div>
        <h3 className="text-lg font-semibold text-[#0e1c43]">What to practice next</h3>
        {review.priorities.length ? (
          <ol className="mt-3 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-slate-600">
            {review.priorities.map((item) => (
              <li key={item.skill}>
                <strong className="text-[#0e1c43]">{item.skill}.</strong> Try the question again, then check the explanation.
                Then make up a new example that uses the same idea and check your reasoning. Try this connection · {item.practice}.
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-3 text-sm text-slate-600">Open the subject breakdown to pick an untested skill for your next practice session.</p>
        )}
      </div>
    </div>
  );
}
