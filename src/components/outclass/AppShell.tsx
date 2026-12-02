"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Activity, CircleDot, Compass, Flame, House, LockKeyhole, Medal, UserRound, Zap } from "lucide-react";
import type { MouseEvent, ReactNode } from "react";
import type { ProgressCelebration } from "@/lib/outclass/achievements";
import { playOutclassSound } from "@/lib/outclass/sound";
import { ChildModeSignal } from "./GuardianSessionGuard";
import { DashboardRewards } from "./gamification/DashboardRewards";

const tabs = [
  { id: "learn", label: "Learn", icon: House },
  { id: "map", label: "Map", icon: Compass },
  { id: "badges", label: "Badges", icon: Medal },
  { id: "profile", label: "Profile", icon: UserRound },
] as const;
type DashboardTab = (typeof tabs)[number]["id"];
type Momentum = { xp: number; streak: number; velocity: number };

export function MomentumStats({ xp, streak, velocity }: Momentum) {
  return (
    <dl className="oc-app-stats" aria-label="Learning momentum">
      <div><dt><Activity size={16} aria-hidden="true" /> Velocity</dt><dd>{velocity}<span> / wk</span></dd></div>
      <div><dt><Flame size={16} aria-hidden="true" /> Streak</dt><dd>{streak}<span> {streak === 1 ? "day" : "days"}</span></dd></div>
      <div><dt><Zap size={16} aria-hidden="true" /> XP</dt><dd>{xp.toLocaleString("en-US")}</dd></div>
    </dl>
  );
}

export function AppShell({ dashboard, momentum, panels, notice, event, childMode }: {
  dashboard: string;
  momentum: Momentum;
  panels: Record<DashboardTab, ReactNode>;
  notice: string | null;
  event: ProgressCelebration | null;
  childMode?: { name: string | null; guardian: string };
}) {
  const search = useSearchParams();
  const active = tabs.find(tab => tab.id === search.get("tab"))?.id ?? "learn";
  const reduce = useReducedMotion();

  function openTab(tab: DashboardTab) {
    if (active === tab) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("progress");
    if (tab === "learn") url.searchParams.delete("tab");
    else url.searchParams.set("tab", tab);
    window.history.pushState(null, "", url.pathname + url.search);
    window.scrollTo(0, 0);
    void playOutclassSound("tap");
  }

  function followTab(event: MouseEvent<HTMLAnchorElement>, tab: DashboardTab) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    openTab(tab);
  }

  return (
    <div className="oc-dashboard">
      {childMode && <ChildModeSignal />}
      <aside className="oc-app-rail">
        <Link className="oc-brand oc-app-brand" href={dashboard} onClick={event => followTab(event, "learn")}>
          <CircleDot size={23} strokeWidth={2.5} aria-hidden="true" /> Outclass<span>.</span>
        </Link>
        <nav className="oc-app-nav" aria-label="Dashboard">
          {tabs.map(({ id, label, icon: Icon }) => (
            <Link key={id} href={id === "learn" ? dashboard : dashboard + "?tab=" + id}
              aria-current={active === id ? "page" : undefined} onClick={event => followTab(event, id)}>
              <Icon size={21} strokeWidth={2} aria-hidden="true" />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
      </aside>

      <main className="oc-app-main" id="outclass-dashboard-content">
        <div className="oc-app-status"><MomentumStats {...momentum} /></div>
        <div className="oc-app-content">
          {childMode && <div className="oc-child-mode">
            <strong>{childMode.name ?? "Child profile"}</strong>
            <a href={childMode.guardian}><LockKeyhole size={15} aria-hidden="true" /> Return to guardian</a>
          </div>}
          {notice && <p className="oc-app-notice" role="status">{notice}</p>}
          <AnimatePresence initial={false} mode="wait">
            <motion.div key={active} className="oc-app-tab"
              initial={reduce ? false : { opacity: .55, y: 4 }} animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: .45, y: -2, transition: { duration: .065 } }}
              transition={{ duration: reduce ? 0 : .135, ease: "easeOut" }}>
              {panels[active]}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {event && <DashboardRewards key={event.key} event={event} onBadges={() => openTab("badges")} />}
    </div>
  );
}
