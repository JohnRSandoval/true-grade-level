import Link from "next/link";

export function Navbar({ active }: { active?: "home" | "diagnostic" | "result" }) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#080E1A]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="group flex shrink-0 items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-emerald-400 shadow-lg shadow-blue-500/20 transition-transform group-hover:scale-105">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#080E1A"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polygon points="12 2 22 12 12 22 2 12 12 2" />
            </svg>
          </span>
          <span className="whitespace-nowrap font-display text-sm font-bold tracking-wide text-white sm:text-base">
            TRUE GRADE LEVEL
          </span>
        </Link>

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
