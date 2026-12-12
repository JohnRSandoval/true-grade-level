// Only the reference to a browser-local draft travels through account setup.
// Use a fixed destination and never forward arbitrary query parameters.
export function photoReference(value: unknown) {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value) ? value : undefined;
}

export function photoSignup(id: string) {
  return "/onboarding?photos=" + id;
}

export function photoDestination(id: string) {
  return "/work-review?mode=lesson&photos=" + id;
}

export function photoReturn(next: unknown) {
  if (typeof next !== "string" || next.length > 120) return;
  const id = photoReference(next.split("photos=")[1]);
  if (id && (next === photoSignup(id) || next === photoDestination(id))) return id;
}
