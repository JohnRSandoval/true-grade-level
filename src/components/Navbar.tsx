import Link from "next/link";

function Brand({ landing = false }: { landing?: boolean }) {
  return (
    <Link href="/" className={`group flex shrink-0 items-center gap-2.5 rounded focus-visible:outline-2 focus-visible:outline-offset-4 ${landing ? "focus-visible:outline-blue-700" : "focus-visible:outline-sky-300"}`}>
      <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg ${landing ? "bg-[#214f99] text-white" : "bg-gradient-to-br from-blue-500 to-emerald-400 text-[#080E1A] shadow-lg shadow-blue-500/20"}`}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polygon points="12 2 22 12 12 22 2 12 12 2" />
        </svg>
      </span>
      <span className={`whitespace-nowrap font-display text-sm font-bold sm:text-base ${landing ? "text-[#182638]" : "tracking-wide text-white"}`}>
        {landing ? "True Grade Level" : "TRUE GRADE LEVEL"}
      </span>
    </Link>
  );
}

export function Navbar({ active, challengeToken }: {
  active?: "home" | "diagnostic" | "result";
  challengeToken?: string;
}) {
  if (active === "home") {
    const start = challengeToken ? `/diagnostic?challenge=${encodeURIComponent(challengeToken)}` : "/diagnostic";
    return (
      <header className="border-b border-[#dedbd3]">
        <div className="mx-auto flex min-h-16 max-w-[76rem] items-center justify-between gap-3 px-5 sm:px-9">
          <Brand landing />
          <nav aria-label="Main navigation" className="flex shrink-0 items-center gap-3 sm:gap-5">
            <a href="#example-map" className="hidden rounded text-sm font-semibold text-[#47566a] transition-colors hover:text-[#142235] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 md:inline-block">
              Example map
            </a>
            <Link href={start} className="inline-flex min-h-9 items-center rounded-md border border-[#bec8d5] px-2.5 py-1.5 text-xs font-semibold text-[#214679] transition-colors hover:border-[#214f99] hover:bg-[#e9edf4] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 sm:px-3.5 sm:text-sm">
              {challengeToken ? "Accept challenge" : "Take the check"}
            </Link>
          </nav>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#080E1A]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
        <Brand />

        <nav className="flex shrink-0 items-center gap-2 sm:gap-3">
          <Link
            href="/r/demo-maya?vs=demo-dev"
            className={`hidden whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-medium transition sm:inline-flex sm:text-sm ${
              active === "result"
                ? "bg-slate-800 text-white"
                : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
            }`}
          >
            Demo Overlay
          </Link>
          <Link
            href="/diagnostic"
            className="btn-primary inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold sm:px-4 sm:text-sm"
          >
            3-Min Check →
          </Link>
        </nav>
      </div>
    </header>
  );
}
