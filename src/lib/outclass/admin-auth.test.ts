import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getOutclassAdminAccess } from "./admin-auth";

const auth = vi.hoisted(() => ({
  client: vi.fn(),
  getUser: vi.fn(),
  getClaims: vi.fn(),
  getFamily: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("./auth", () => ({
  getOutclassAuthClient: auth.client,
  getOutclassHost: vi.fn().mockResolvedValue(true),
}));
vi.mock("./family", () => ({ resolveOutclassFamily: auth.getFamily }));

const founder = { id: "founder-id", email: "Founder@outclass.test", email_confirmed_at: "2026-01-01T00:00:00Z" };

describe("Outclass founder access", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("OUTCLASS_ADMIN_EMAILS", " owner@example.com, founder@OUTCLASS.TEST ");
    auth.client.mockResolvedValue({ auth: { getUser: auth.getUser, getClaims: auth.getClaims } });
    auth.getUser.mockResolvedValue({ data: { user: founder } });
    auth.getClaims.mockResolvedValue({ data: { claims: { sub: founder.id } } });
    auth.getFamily.mockResolvedValue({ mode: "guardian", learnerId: null, canLearn: false });
  });

  afterEach(() => vi.unstubAllEnvs());

  it("authorizes the account when its current confirmed email is on the allowlist", async () => {
    expect(await getOutclassAdminAccess()).toEqual({ userId: founder.id, brandedHost: true });
  });

  it("defaults to closed access when the allowlist is empty", async () => {
    vi.stubEnv("OUTCLASS_ADMIN_EMAILS", "");
    expect(await getOutclassAdminAccess()).toBeNull();
    expect(auth.client).not.toHaveBeenCalled();
  });

  it("rejects unconfirmed addresses and a matching email set in editable metadata", async () => {
    auth.getUser.mockResolvedValueOnce({ data: { user: { ...founder, email_confirmed_at: null } } })
      .mockResolvedValueOnce({ data: { user: {
        ...founder, email: "learner@example.com", user_metadata: { email: founder.email },
      } } });
    expect(await getOutclassAdminAccess()).toBeNull();
    expect(await getOutclassAdminAccess()).toBeNull();
    expect(auth.getFamily).not.toHaveBeenCalled();
  });

  it("rejects mismatched sessions and founder accounts in child mode", async () => {
    auth.getClaims.mockResolvedValueOnce({ data: { claims: { sub: "someone-else" } } });
    expect(await getOutclassAdminAccess()).toBeNull();
    auth.getFamily.mockResolvedValueOnce({ mode: "child", learnerId: "child-id", canLearn: true });
    expect(await getOutclassAdminAccess()).toBeNull();
  });
});
