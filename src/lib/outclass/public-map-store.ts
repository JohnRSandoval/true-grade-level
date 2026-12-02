import "server-only";

import { cache } from "react";
import { createOutclassAdminClient } from "./admin";
import { mapSlugSchema, publicMapSchema } from "./public-map";
import { getOutclassSubjects } from "./subject-store";
import { outclassSubjectTitle } from "./subjects";

export const getPublicMasteryMap = cache(async (slug: string) => {
  if (!mapSlugSchema.safeParse(slug).success) return null;
  const admin = createOutclassAdminClient();
  if (!admin) return null;
  const { data, error } = await admin.rpc("outclass_get_public_map", { snapshot_slug: slug });
  if (error) throw new Error("Public mastery map storage is unavailable.");
  const result = publicMapSchema.safeParse(data);
  if (!result.success) return null;
  const catalog = await getOutclassSubjects();
  const current = catalog.filter(({ id }) => Object.hasOwn(result.data.grades, id));
  const active = new Set(current.map(({ id }) => id));
  const previous = Object.keys(result.data.grades).filter(id => !active.has(id))
    .map(id => ({ id, title: outclassSubjectTitle(catalog, id) }));
  return { ...result.data, subjects: [...current, ...previous] };
});
