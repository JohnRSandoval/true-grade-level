import type { Metadata } from "next";
import { EmailPasswordSetup } from "@/components/outclass/EmailPasswordSetup";
import { getOutclassHost } from "@/lib/outclass/auth";
import { outclassPath } from "@/lib/outclass/routing";

export const metadata: Metadata = {
  title: "Set your password", robots: { index: false, follow: false }, referrer: "no-referrer",
};

export default async function OutclassPasswordSetup() {
  const brandedHost = await getOutclassHost();
  return <EmailPasswordSetup
    action={outclassPath("/auth/setup/finish", brandedHost)}
    success={outclassPath("/onboarding", brandedHost)}
    signIn={outclassPath("/login", brandedHost)}
  />;
}
