import Link from "next/link";
import { ArrowRight, LockKeyhole } from "lucide-react";

export function StartForm({ challengeToken }: { challengeToken?: string }) {
  const href = challengeToken ? `/diagnostic?challenge=${encodeURIComponent(challengeToken)}` : "/diagnostic";
  return (
    <div>
      {challengeToken && (
        <p className="mb-4 max-w-md rounded-lg border border-[#b7d1c8] bg-[#e4efe9] px-3.5 py-2.5 text-sm font-medium text-[#205746]">
          A friend invited you to compare skill maps.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Link href={href} className="group inline-flex min-h-12 items-center gap-2.5 rounded-lg bg-[#214f99] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#183d79] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 sm:px-5 sm:text-base">
          {challengeToken ? "Accept challenge" : "Start the 3-minute check"}
          <ArrowRight className="h-4 w-4 shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
        <a href="#how-it-works" className="inline-flex min-h-10 items-center rounded text-sm font-semibold text-[#264866] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700">
          How it works
        </a>
      </div>
      <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#536175] sm:text-sm">
        <LockKeyhole className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        No account required. Results are private by default.
      </p>
    </div>
  );
}
