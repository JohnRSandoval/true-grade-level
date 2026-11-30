import Link from "next/link";
import { Navbar } from "@/components/Navbar";

export default function ResultNotFound() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="glass-panel rounded-3xl p-10">
          <p className="text-xs font-bold tracking-widest text-blue-400 uppercase">
            404 · Shape Not Found
          </p>
          <h1 className="mt-3 font-serif-display text-4xl text-white sm:text-5xl">
            We couldn&apos;t find that True Grade Level card.
          </h1>
          <p className="mt-4 text-sm text-slate-300">
            The link may have a typo or wasn&apos;t saved yet. Take the 3-minute check to
            generate your own shape, or explore the Maya vs. Dev demo overlay.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/diagnostic"
              className="btn-primary rounded-2xl px-6 py-3.5 text-sm font-bold"
            >
              Find My True Grade Level →
            </Link>
            <Link
              href="/r/demo-maya?vs=demo-dev"
              className="btn-secondary rounded-2xl px-5 py-3.5 text-sm font-semibold"
            >
              See Demo Overlay
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
