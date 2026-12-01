import type { Metadata } from "next";
import Link from "next/link";
import { OutclassCard } from "@/components/outclass/ui/OutclassCard";
import { TactileButton } from "@/components/outclass/ui/TactileButton";
import { requireOutclassAccount } from "@/lib/outclass/auth";
import { outclassPath } from "@/lib/outclass/routing";

export const metadata: Metadata = { title: "Your account", robots: { index: false, follow: false } };

export default async function OutclassDashboard({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const { supabase, claims, brandedHost } = await requireOutclassAccount("/dashboard");
  const { notice } = await searchParams;
  const { error } = await supabase.from("outclass_profiles").upsert(
    { user_id: claims.sub },
    { onConflict: "user_id", ignoreDuplicates: true },
  );

  return (
    <main className="oc-account">
      <OutclassCard className="oc-account-card">
        <h1>Your Outclass account</h1>
        <p>{typeof claims.email === "string" ? `Signed in as ${claims.email}.` : "You’re signed in."}</p>
        {error && <p className="oc-auth-message" role="status">We couldn’t load your Outclass profile. Try reloading the page.</p>}
        {notice === "signout" && <p className="oc-auth-message" role="status">We couldn’t sign you out. Please try again.</p>}
        <div className="oc-account-actions">
          <form action={outclassPath("/auth", brandedHost)} method="post">
            <input type="hidden" name="mode" value="logout" />
            <TactileButton variant="secondary" type="submit">Sign out</TactileButton>
          </form>
          <Link className="oc-inline-link" href={outclassPath("/", brandedHost) + "#mastery"}>Explore the sample map</Link>
        </div>
      </OutclassCard>
    </main>
  );
}
