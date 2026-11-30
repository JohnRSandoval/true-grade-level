import Link from "next/link";

export function Navbar({ active, challengeToken }: {
  active?: "home" | "diagnostic" | "result";
  challengeToken?: string;
}) {
  const start = challengeToken ? `/diagnostic?challenge=${encodeURIComponent(challengeToken)}` : "/diagnostic";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#080e1a]/95 backdrop-blur-md">
      <div className="mx-auto flex min-h-16 max-w-[76rem] items-center justify-between gap-3 px-5 sm:px-9">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#2658bd] text-white">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="12 2 22 12 12 22 2 12 2" />
            </svg>
          </span>
          <span className="whitespace-nowrap font-display text-sm font-bold text-white sm:text-base">True Grade Level</span>
        </Link>
        <nav aria-label="Main navigation" className="flex shrink-0 items-center gap-3 sm:gap-5">
          <Link href={active === "home" ? "#example-map" : "/r/demo-maya?vs=demo-dev"}
            className="hidden rounded text-sm font-semibold text-slate-300 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300 sm:inline-block">
            Example map
          </Link>
          {active !== "diagnostic" && (
            <Link href={start} className="inline-flex min-h-9 items-center rounded-md border border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-blue-200 transition-colors hover:border-blue-400/50 hover:bg-blue-400/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300 sm:px-3.5 sm:text-sm">
              {challengeToken ? "Accept challenge" : "Take the check"}
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
