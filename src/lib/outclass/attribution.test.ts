import { afterEach, describe, expect, it, vi } from "vitest";
import { acquisitionStorageKey, readAcquisition, rememberAcquisition } from "./attribution";

afterEach(() => vi.unstubAllGlobals());

describe("Outclass first-touch attribution", () => {
  it("keeps the first landing path and campaign when the learner moves into onboarding", () => {
    const storage = new Map<string, string>();
    const browser = {
      location: { pathname: "/for-homeschool", search: "?ref=homeschool&utm_source=facebook" },
      sessionStorage: { getItem: (key: string) => storage.get(key), setItem: (key: string, value: string) => storage.set(key, value) },
    };
    vi.stubGlobal("window", browser);
    expect(rememberAcquisition()).toEqual({
      landing_path: "/outclass/for-homeschool", ref: "homeschool", utm_source: "facebook",
    });
    browser.location = { pathname: "/onboarding", search: "?ref=footer" };
    expect(rememberAcquisition()).toEqual(JSON.parse(storage.get(acquisitionStorageKey)!));
    expect(rememberAcquisition()?.ref).toBe("homeschool");
  });

  it("rejects private landing paths and strips all other fields before persistence", () => {
    expect(readAcquisition('{"landing_path":"/outclass/auth/callback"}')).toBeNull();
    expect(readAcquisition('{"landing_path":"/outclass/blog/why-smart-kids-fail-boring-homework","ref":"name@example.com","utm_medium":"social","opaque":"ignored"}'))
      .toEqual({ landing_path: "/outclass/blog/why-smart-kids-fail-boring-homework", utm_medium: "social" });
  });
});
