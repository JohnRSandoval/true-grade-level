import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { OutclassCard } from "@/components/outclass/ui/OutclassCard";
import { TactileButton } from "@/components/outclass/ui/TactileButton";
import { getOutclassHost } from "@/lib/outclass/auth";
import { emailTokenHashSchema } from "@/lib/outclass/guardian";
import { outclassPath } from "@/lib/outclass/routing";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Confirm email link", robots: { index: false, follow: false }, referrer: "strict-origin" };

export default async function OutclassEmailLink({ searchParams }: {
  searchParams: Promise<{ code?: string; flow?: string; token_hash?: string }>;
}) {
  const brandedHost = await getOutclassHost();
  const query = await searchParams;
  const flow = query.flow === "recovery" ? "recovery" : "email";
  const callback = outclassPath("/auth/callback", brandedHost);
  const token = emailTokenHashSchema.safeParse(query.token_hash).data;
  if (!token && typeof query.code === "string" && /^[A-Za-z0-9_-]{1,256}$/.test(query.code)) {
    redirect(callback + "?" + new URLSearchParams({ code: query.code, flow }));
  }
  const recovery = flow === "recovery";

  return (
    <main className="oc-account">
      <OutclassCard className="oc-account-card">
        <h1>{recovery ? "Reset your password" : "Confirm your email"}</h1>
        {token ? <form className="oc-auth-fields" action={callback} method="post">
          <p>{recovery ? "Continue to choose a new Outclass password." : "Confirm your address to finish signing in to Outclass."}</p>
          <input type="hidden" name="token_hash" value={token} />
          <input type="hidden" name="flow" value={flow} />
          <TactileButton type="submit">{recovery ? "Continue to reset password" : "Confirm email"}</TactileButton>
        </form> : <>
          <p>This email link couldn’t be verified.</p>
          <Link className="oc-inline-link" href={outclassPath(recovery ? "/auth/recovery" : "/login", brandedHost)}>
            {recovery ? "Request another reset link" : "Return to sign in"}
          </Link>
        </>}
      </OutclassCard>
    </main>
  );
}
