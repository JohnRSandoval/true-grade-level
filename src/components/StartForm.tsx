import Link from "next/link";
import { Swords } from "lucide-react";

interface StartFormProps {
  challenger?: {
    slug: string;
    displayName: string;
    archetypeTitle: string;
  } | null;
}

export function StartForm({ challenger }: StartFormProps) {
  const startHref = challenger?.slug
    ? `/diagnostic?challenge=${encodeURIComponent(challenger.slug)}`
    : "/diagnostic";

  return (
    <div className="space-y-4">
      {challenger ? (
        <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4">
          <div className="flex items-start gap-3">
            <Swords className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <p className="text-xs font-bold tracking-wider text-emerald-300 uppercase">
                Friend Challenge Active
              </p>
              <p className="mt-1 text-sm text-slate-200">
                <strong className="text-white">{challenger.displayName}</strong> (
                {challenger.archetypeTitle}) challenged you. Finish the 3-minute check and
                your shapes overlay automatically.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <Link
          href={startHref}
          className="btn-primary inline-flex items-center justify-center whitespace-nowrap rounded-2xl px-7 py-4 text-base font-bold"
        >
          {challenger
            ? "Accept Challenge (3-Min Check) →"
            : "Find My True Grade Level →"}
        </Link>
        <Link
          href="/r/demo-maya?vs=demo-dev"
          className="btn-secondary inline-flex items-center justify-center whitespace-nowrap rounded-2xl px-5 py-4 text-sm font-semibold"
        >
          See Maya vs. Dev Overlay
        </Link>
      </div>

      <p className="text-xs font-medium text-slate-400">
        12 adaptive questions · ~3 minutes · No account required
      </p>
    </div>
  );
}
