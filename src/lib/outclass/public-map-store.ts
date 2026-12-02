import "server-only";

import { cache } from "react";
import { createOutclassAdminClient } from "./admin";
import { mapSlugSchema, publicMapSchema } from "./public-map";

export const getPublicMasteryMap = cache(async (slug: string) => {
  if (!mapSlugSchema.safeParse(slug).success) return null;
  const admin = createOutclassAdminClient();
  if (!admin) return null;
  const { data, error } = await admin.rpc("outclass_get_public_map", { snapshot_slug: slug });
  if (error) throw new Error("Public mastery map storage is unavailable.");
  const result = publicMapSchema.safeParse(data);
  return result.success ? result.data : null;
});
