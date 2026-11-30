import { NextResponse } from "next/server";
import { getDiagnosticSessionBySlug } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const session = await getDiagnosticSessionBySlug(slug);

    if (!session) {
      return NextResponse.json(
        { error: "Diagnostic profile not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({ result: session });
  } catch (error) {
    console.error("[api/sessions/[slug]] Error fetching session:", error);
    return NextResponse.json(
      { error: "Failed to load diagnostic profile." },
      { status: 500 },
    );
  }
}
