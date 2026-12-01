import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createPilotAdminSession, hasPilotAdminSession, PILOT_ADMIN_SESSION_SECONDS } from "./pilot-admin-auth";

const key = "A".repeat(43);
const config = `${createHash("sha256").update(key).digest("hex")}.${"b".repeat(64)}`;
const now = Date.parse("2026-11-30T20:00:00Z");

afterEach(() => vi.unstubAllEnvs());

describe("pilot admin access", () => {
  it("only grants access with the configured key and expires signed sessions", () => {
    vi.stubEnv("PILOT_ADMIN_AUTH", config);
    expect(createPilotAdminSession("B".repeat(43), now)).toBeNull();
    expect(hasPilotAdminSession(undefined, now)).toBe(false);

    const session = createPilotAdminSession(key, now)!;
    const end = now + PILOT_ADMIN_SESSION_SECONDS * 1000;
    expect(hasPilotAdminSession(session, end - 1000)).toBe(true);
    expect(hasPilotAdminSession(session, end)).toBe(false);
    expect(hasPilotAdminSession(`9${session}`, now)).toBe(false);

    vi.stubEnv("PILOT_ADMIN_AUTH", "");
    expect(hasPilotAdminSession(session, now)).toBe(false);
    expect(createPilotAdminSession(key, now)).toBeNull();
  });
});
