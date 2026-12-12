"use client";

import React from "react";
import { ArrowRight } from "lucide-react";
import type { Lab } from "@/lib/outclass/labs/catalog";
import { OttoCompanionDrawer } from "../otto/OttoCompanionDrawer";
import { LabWorkbench } from "./LabWorkbench";
import css from "./labs.module.css";

type Props = {
  lab: Lab;
  brandedHost: boolean;
  check: { href: string; title: string; id: string } | null;
  map: string;
};

export function Experiment({ lab, brandedHost, check, map }: Props) {
  function skillLink(style: "primary" | "secondary") {
    return <a className={`oc-button oc-button--${style}`} href={check?.href ?? map}>
      {check ? "Take skill check" : "Open skill map"} <ArrowRight size={17} />
    </a>;
  }

  return <LabWorkbench lab={lab} key={lab.key}
    header={({ index, solved, context }) => <div className={css.title}>
      <h1>{lab.title}</h1>
      <OttoCompanionDrawer key={index} brandedHost={brandedHost} title={lab.title}
        skillId={check?.id} stage={solved ? "result" : "practice"} material={context} />
    </div>}
    finish={skillLink("primary")}
    after={<div className={css.after}>
      <div>
        <h2>{check?.title ?? "Keep practicing"}</h2>
        <p>Explore freely here. Take a skill check to update your map.</p>
      </div>
      {skillLink("secondary")}
    </div>}
  />;
}
