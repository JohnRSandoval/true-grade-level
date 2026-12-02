import { z } from "zod";
import { widgetTypes } from "../generation/schemas";
import type { OutclassWidget } from "../types";

const routeSchema = z.tuple([z.uuid(), z.uuid(), z.enum(widgetTypes)]);

export function lessonRouteId(sourceId: string, targetId: string, widget: OutclassWidget) {
  return [sourceId, targetId, widget].join("~");
}

export function readLessonRouteId(value: string) {
  const result = routeSchema.safeParse(value.split("~"));
  if (!result.success) return null;
  const [sourceId, targetId, widget] = result.data;
  return sourceId === targetId ? null : { sourceId, targetId, widget };
}

export type LessonRoute = NonNullable<ReturnType<typeof readLessonRouteId>>;
