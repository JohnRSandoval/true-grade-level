import { pilotJson, readPilotBody } from "@/lib/pilot-http";
import { getExampleResult } from "@/lib/pilot-diagnostic";
import { getPilotOwner } from "@/lib/pilot-owner";
import { readOwnedAttempt } from "@/lib/pilot-storage";
import { saveWaitlistSignup } from "@/lib/storage";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await readPilotBody(request);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return pilotJson({ error: "Please enter a valid email address." }, 400);
  }

  try {
    if (typeof body?.demo === "string" && getExampleResult(body.demo)) {
      await saveWaitlistSignup(email, "demo_result");
      return pilotJson({ ok: true });
    }

    const id = typeof body?.id === "string" ? body.id : "";
    const attempt = await readOwnedAttempt(id, await getPilotOwner());
    if (!attempt?.state.lesson?.practice) {
      return pilotJson({ error: "Finish the practice before joining the beta list." }, 404);
    }
    await saveWaitlistSignup(email);
    return pilotJson({ ok: true });
  } catch (error) {
    console.error("[pilot] Could not save beta signup", error);
    return pilotJson({ error: "Could not save your signup. Please try again." }, 500);
  }
}
