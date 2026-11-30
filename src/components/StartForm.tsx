import Link from "next/link";
import { ArrowRight, LockKeyhole } from "lucide-react";

export function StartForm({ challengeToken }: { challengeToken?: string }) {
  const href = challengeToken ? `/diagnostic?challenge=${encodeURIComponent(challengeToken)}` : "/diagnostic";
  return (
    <div>
      {challengeToken && (
        <p className="mb-4 max-w-md rounded-lg border border-emerald-400/25 bg-emerald-400/10 px-3.5 py-2.5 text-sm font-medium text-emerald-200">
          A friend invited you to compare skill maps.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Link href={href} className="group inline-flex min-h-12 items-center gap-2.5 rounded-lg bg-[#2658bd] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2a62cc] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300 sm:px-5 sm:text-base">
          {challengeToken ? "Accept challenge" : "Start the 3-minute check"}
          <ArrowRight className="h-4 w-4 shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
        <a href="#how-it-works" className="inline-flex min-h-10 items-center rounded text-sm font-semibold text-blue-200 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300">
          How it works
        </a>
      </div>
      <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 sm:text-sm">
        <LockKeyhole className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        No account required. Results are private by default.
      </p>
    </div>
  );
}
