import path from "node:path";
import { mutateLocalPilotData } from "./pilot-local-store";
import { getSupabaseServerClient } from "./supabase";

const DEFAULT_STORE = path.join(process.cwd(), ".data", "marketing-contacts.json");
const CONSENT_VERSION = "result_reveal_v2";

interface MarketingSignup {
  name: string;
  email: string;
  earlyAccessInterest: boolean;
}

export function parseMarketingSignup(body: Record<string, unknown>): MarketingSignup | null {
  if (body.consent !== true || typeof body.name !== "string" || typeof body.email !== "string") {
    return null;
  }
  const name = body.name.trim().replace(/\s+/g, " ");
  const email = body.email.trim().toLowerCase();
  if (!name || name.length > 80 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return null;
  }
  return { name, email, earlyAccessInterest: body.earlyAccessInterest === true };
}

export async function saveMarketingSignup(signup: MarketingSignup, timestamp: string): Promise<void> {
  const record = {
    name: signup.name,
    email: signup.email,
    early_access_interest: signup.earlyAccessInterest,
    consented_at: timestamp,
    consent_version: CONSENT_VERSION,
    source: "diagnostic_reveal",
  };
  const db = getSupabaseServerClient();
  if (db) {
    const { error } = await db.from("pilot_marketing_contacts").upsert(record, {
      onConflict: "email", ignoreDuplicates: true,
    });
    if (error) throw new Error("Marketing contact could not be saved.");
    return;
  }

  const file = process.env.PILOT_MARKETING_STORE_PATH || DEFAULT_STORE;
  await mutateLocalPilotData(file, {} as Record<string, typeof record>, (contacts) => {
    if (Object.hasOwn(contacts, signup.email)) return null;
    contacts[signup.email] = record;
    return true;
  });
}
