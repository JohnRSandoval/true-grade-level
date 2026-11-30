import {
  compareProfiles,
  getGradeDeltaBadge,
  type DiagnosticResult,
} from "./irt";
import { DOMAIN_META } from "./questions";

export interface SharePayload {
  title: string;
  text: string;
  url: string;
}

export function buildChallengeSharePayload(params: {
  origin: string;
  primary: DiagnosticResult;
  secondary?: DiagnosticResult | null;
}): SharePayload {
  const { origin, primary, secondary } = params;

  if (secondary) {
    const cmp = compareProfiles(primary, secondary);
    const myWinDomain = DOMAIN_META[cmp.aTeachesB].shortLabel;
    const friendWinDomain = DOMAIN_META[cmp.bTeachesA].shortLabel;
    const overlayUrl = `${origin}/r/${encodeURIComponent(primary.slug)}?vs=${encodeURIComponent(secondary.slug)}`;
    const firstA = primary.displayName.split(" ")[0] || primary.displayName;
    const firstB = secondary.displayName.split(" ")[0] || secondary.displayName;

    return {
      title: `${firstA} vs. ${firstB}: Who's Further Ahead?`,
      text: `${firstA} vs. ${firstB}: I beat you in ${myWinDomain}, you got me in ${friendWinDomain}. Who else wants to overlay their True Grade Level? ${overlayUrl}`,
      url: overlayUrl,
    };
  }

  const deltaBadge = getGradeDeltaBadge(primary);
  const shareUrl = `${origin}/?challenge=${encodeURIComponent(primary.slug)}`;

  return {
    title: `${primary.archetype.title} · ${deltaBadge}`,
    text: `I just mapped my True Grade Level (${primary.archetype.title} · ${deltaBadge}) in 3 min. Bet you can't beat my shape: ${shareUrl}`,
    url: shareUrl,
  };
}

export async function shareDiagnosticResult(params: {
  origin: string;
  primary: DiagnosticResult;
  secondary?: DiagnosticResult | null;
}): Promise<{ method: "native" | "clipboard" | "cancelled"; toast: string | null }> {
  const payload = buildChallengeSharePayload(params);

  // Prefer native OS share sheet on touch/mobile browsers
  if (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof window !== "undefined" &&
    (window.matchMedia?.("(pointer: coarse)").matches ||
      /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent))
  ) {
    try {
      await navigator.share({
        title: payload.title,
        text: payload.text,
        url: payload.url,
      });
      return {
        method: "native",
        toast: "Challenge shared — once they finish, your shapes overlay automatically!",
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return { method: "cancelled", toast: null };
      }
    }
  }

  try {
    await navigator.clipboard.writeText(payload.text);
    return {
      method: "clipboard",
      toast: "Challenge link copied — drop it in a group chat to overlay your shapes!",
    };
  } catch {
    if (typeof window !== "undefined") {
      window.prompt("Copy and paste in a group chat:", payload.text);
    }
    return {
      method: "clipboard",
      toast: "Challenge link copied — drop it in a group chat to overlay your shapes!",
    };
  }
}
