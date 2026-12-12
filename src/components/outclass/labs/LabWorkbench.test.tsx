import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { labs } from "@/lib/outclass/labs/catalog";
import { initialValues, missions, model } from "@/lib/outclass/labs/model";
import { InlineLab } from "./LabWorkbench";

it.each(labs)("renders the $key model without a second chat, navigation or hidden results", lab => {
  const onTellOtto = vi.fn();
  const card = renderToStaticMarkup(<InlineLab labKey={lab.key} onTellOtto={onTellOtto} />);
  const start = model(missions[lab.key][0], initialValues(lab.key));
  expect(card).toContain(lab.title);
  expect(card).toContain(start.goal);
  expect(card).toContain(start.predict);
  expect(card.match(/type="range"/g)).toHaveLength(start.controls.length);
  expect(card).toContain("Check my model");
  expect(card).toContain("Ask for a hint");
  expect(card).not.toContain(start.explanation);
  expect(card).not.toMatch(/<dialog|<a |Lab complete|Next challenge|You predicted/);
  expect(onTellOtto).not.toHaveBeenCalled();
});
