import type { Metadata } from "next";
import Link from "next/link";
import { OutclassCard } from "@/components/outclass/ui/OutclassCard";
import { TactileButton } from "@/components/outclass/ui/TactileButton";
import { getOutclassHost } from "@/lib/outclass/auth";
import { emailTokenHashSchema, guardianTokenSchema } from "@/lib/outclass/guardian";
import { outclassPath } from "@/lib/outclass/routing";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Guardian approval",
  referrer: "strict-origin",
  robots: { index: false, follow: false },
};

export default async function GuardianConsentPage({ searchParams }: {
  searchParams: Promise<{ consent?: string; token_hash?: string; status?: string }>;
}) {
  const brandedHost = await getOutclassHost();
  const query = await searchParams;
  const consent = guardianTokenSchema.safeParse(query.consent).data;
  const emailToken = emailTokenHashSchema.safeParse(query.token_hash).data;

  return (
    <main className="oc-account">
      <OutclassCard className="oc-account-card">
        <h1>Guardian approval</h1>
        {consent && emailToken ? (
          <>
            <p>Someone asked you to approve using Outclass. Only continue if you are their parent or legal guardian.</p>
            <p>Outclass saves their school stage, learning goals, practice answers, and progress to build their skill map. Guardian-managed profiles can’t publish public skill maps.</p>
            <form className="oc-auth-fields" action={outclassPath("/onboarding/guardian/approve", brandedHost)} method="post">
              <input type="hidden" name="consent" value={consent} />
              <input type="hidden" name="emailToken" value={emailToken} />
              <TactileButton type="submit">Approve access</TactileButton>
            </form>
          </>
        ) : query.status === "approved" ? (
          <p>Approval recorded. The learner can return to Outclass to finish setting up their profile.</p>
        ) : (
          <>
            <p>This approval link couldn’t be verified. Ask the learner to request a new guardian email from Outclass.</p>
            <Link className="oc-inline-link" href={outclassPath("/onboarding", brandedHost)}>Return to Outclass</Link>
          </>
        )}
      </OutclassCard>
    </main>
  );
}
