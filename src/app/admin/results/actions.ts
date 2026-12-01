"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createPilotAdminSession, PILOT_ADMIN_COOKIE, PILOT_ADMIN_SESSION_SECONDS } from "@/lib/pilot-admin-auth";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/admin",
} as const;

export async function signIn(formData: FormData) {
  const accessKey = formData.get("accessKey");
  const session = typeof accessKey === "string" && createPilotAdminSession(accessKey);
  if (!session) redirect("/admin/results?error=1");

  (await cookies()).set(PILOT_ADMIN_COOKIE, session, { ...cookieOptions, maxAge: PILOT_ADMIN_SESSION_SECONDS });
  redirect("/admin/results");
}

export async function signOut() {
  (await cookies()).set(PILOT_ADMIN_COOKIE, "", { ...cookieOptions, maxAge: 0 });
  redirect("/admin/results");
}
