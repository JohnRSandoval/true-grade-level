import { NextResponse } from "next/server";
import type { DomainId } from "@/lib/questions";
import { getDiagnosticSessionBySlug, saveWaitlistSignup } from "@/lib/storage";

export const runtime = "nodejs";

interface WaitlistBody {
  email?: string;
  displayName?: string;
  role?: "student" | "parent" | "educator" | "builder";
  sessionSlug?: string;
  source?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_ROLES = new Set(["student", "parent", "educator", "builder"]);

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as WaitlistBody;
    const email = (body.email || "").trim().toLowerCase();

    if (!EMAIL_RE.test(email) || email.length > 254) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 },
      );
    }

    const role =
      body.role && ALLOWED_ROLES.has(body.role) ? body.role : "student";

    let topDomain: DomainId | null = null;
    let gapDomain: DomainId | null = null;
    let spikinessIndex: number | null = null;
    let displayName = body.displayName?.trim().slice(0, 60) || null;

    if (body.sessionSlug) {
      const session = await getDiagnosticSessionBySlug(body.sessionSlug);
      if (session) {
        topDomain = session.topDomain;
        gapDomain = session.gapDomain;
        spikinessIndex = session.spikinessIndex;
        if (!displayName) {
          displayName = session.displayName;
        }
      }
    }

    const saved = await saveWaitlistSignup({
      email,
      displayName,
      role,
      sessionSlug: body.sessionSlug || null,
      topDomain,
      gapDomain,
      spikinessIndex,
      source: body.source || "result_blueprint_gate",
    });

    return NextResponse.json(
      {
        ok: true,
        alreadyRegistered: saved.alreadyRegistered,
        position: saved.position,
        backend: saved.backend,
        message: saved.alreadyRegistered
          ? "You're already on the early-access list — your full transfer blueprint is unlocked below."
          : "Welcome to the founding cohort — your full transfer blueprint is unlocked below.",
      },
      { status: saved.alreadyRegistered ? 200 : 201 },
    );
  } catch (error) {
    console.error("[api/waitlist] Error saving signup:", error);
    return NextResponse.json(
      { error: "Could not join the waitlist right now. Please try again." },
      { status: 500 },
    );
  }
}
