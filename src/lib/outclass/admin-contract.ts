import { z } from "zod";

export const outclassAdminPageSize = 12;
export const outclassAdminSearchLimit = 254;
export const outclassAdminUserSort = ["last_active", "diagnostics", "mastery", "xp", "streak", "name"] as const;
export const outclassAdminDirections = ["desc", "asc"] as const;
export const outclassAdminPageSchema = z.number().int().min(1).max(10_000);

export const outclassAdminUserQuerySchema = z.strictObject({
  search: z.string().trim().max(outclassAdminSearchLimit).optional(),
  sort: z.enum(outclassAdminUserSort).optional(),
  direction: z.enum(outclassAdminDirections).optional(),
  page: outclassAdminPageSchema.optional(),
});

export type OutclassAdminUserQuery = z.infer<typeof outclassAdminUserQuerySchema>;

export const outclassAdminModerationSchema = z.strictObject({
  itemId: z.uuid(),
  action: z.enum(["dismiss", "disable"]),
});
