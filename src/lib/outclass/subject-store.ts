import "server-only";

import { cache } from "react";
import { createOutclassAdminClient } from "./admin";
import { starterSubjects, type SubjectOption } from "./subjects";

export const getOutclassSubjects = cache(async (): Promise<readonly SubjectOption[]> => {
  const admin = createOutclassAdminClient();
  if (!admin) return starterSubjects;

  const { data, error } = await admin.from("outclass_subjects").select("id,title").order("sort_order");
  return error ? starterSubjects : data;
});
