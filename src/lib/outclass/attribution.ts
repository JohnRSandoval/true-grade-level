import { isOutclassMarketingPath, outclassPath, stripOutclassPrefix } from "./routing";

export const acquisitionStorageKey = "outclass-first-touch";
const trackingFields = ["ref", "utm_source", "utm_medium", "utm_campaign"] as const;
type TrackingField = (typeof trackingFields)[number];
export type AcquisitionTouch = { landing_path: string } & Partial<Record<TrackingField, string>>;

export function safeAcquisitionLabel(value: unknown) {
  return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9_. ~-]{0,79}$/.test(value) ? value : undefined;
}

function safeLanding(path: unknown) {
  if (typeof path !== "string" || path.length > 120) return undefined;
  const relative = stripOutclassPrefix(path);
  // The shared acquisition RPC accepts onboarding with a referral label for app campaigns.
  if (relative === "/download") return "/outclass/onboarding";
  return isOutclassMarketingPath(relative) || relative === "/onboarding" ? outclassPath(relative, false) : undefined;
}

export function readAcquisition(value: unknown): AcquisitionTouch | null {
  if (typeof value !== "string" || value.length > 620) return null;
  try {
    const data = JSON.parse(value);
    if (!data || typeof data !== "object") return null;
    const landing = safeLanding(data.landing_path);
    if (!landing) return null;
    const touch: AcquisitionTouch = { landing_path: landing };
    for (const field of trackingFields) {
      const safe = safeAcquisitionLabel(data[field]);
      if (safe) touch[field] = safe;
    }
    return touch;
  } catch {
    return null;
  }
}

export function rememberAcquisition() {
  let saved: AcquisitionTouch | null = null;
  try {
    saved = readAcquisition(window.sessionStorage.getItem(acquisitionStorageKey));
  } catch {
    // The URL can still be used when session storage is unavailable.
  }
  if (saved) return saved;
  const landing = safeLanding(window.location.pathname);
  if (!landing) return null;
  const params = new URLSearchParams(window.location.search);
  const touch: AcquisitionTouch = { landing_path: landing };
  for (const field of trackingFields) {
    const safe = safeAcquisitionLabel(params.get(field));
    if (safe) touch[field] = safe;
  }
  if (stripOutclassPrefix(window.location.pathname) === "/download") touch.ref ??= "ios-download";
  try {
    window.sessionStorage.setItem(acquisitionStorageKey, JSON.stringify(touch));
  } catch {
    // Signup can still receive the current visit's fields.
  }
  return touch;
}
