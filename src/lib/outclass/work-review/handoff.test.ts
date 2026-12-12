import { expect, it } from "vitest";
import { outclassLoginPath, outclassPath, safeOutclassDestination } from "../routing";
import { photoReference, photoReturn, photoSignup, photoDestination } from "./handoff";

const id = "7177bb7d-04b4-48fe-85b5-b02fa9aa940f";
it("carries a browser draft reference through signup and sign-in on either host", () => {
  expect(photoReference(id)).toBe(id);
  for (const branded of [true, false]) {
    const next = photoSignup(id);
    const login = new URL(outclassLoginPath(branded, next), "https://example.org");
    const afterLogin = safeOutclassDestination(login.searchParams.get("next"));
    expect(photoReturn(afterLogin)).toBe(id);
    const destination = outclassPath(photoDestination(id), branded);
    expect(photoReturn(safeOutclassDestination(destination))).toBe(id);
    expect(destination).toBe((branded ? "" : "/outclass") + "/work-review?mode=lesson&photos=" + id);
  }
});

it("only accepts a reference in a known return path", () => {
  for (const bad of [null, [id], "data:image/jpeg;base64,/9j/", id + "&redirect=/dashboard", "abc", "", "1".repeat(140)]) {
    expect(photoReference(bad)).toBeUndefined();
    expect(photoReturn(bad)).toBeUndefined();
  }
  for (const path of ["/dashboard?photos=", "//external.test/?photos=", "/onboarding?next=/guardian&photos="]) {
    expect(photoReturn(path + id)).toBeUndefined();
  }
  expect(photoReturn(photoSignup(id) + "&role=guardian")).toBeUndefined();
});
