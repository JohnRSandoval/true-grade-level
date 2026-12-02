"use client";

import { useEffect } from "react";
import { readOutclassEmailLink } from "@/lib/outclass/email-link";

export function EmailLinkRedirect({ setupPath }: { setupPath: string }) {
  useEffect(() => {
    const link = readOutclassEmailLink(window.location.hash);
    if (!link) return;
    const fragment = new URLSearchParams({
      type: link.type, access_token: link.accessToken, refresh_token: link.refreshToken,
    });
    window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    window.location.replace(setupPath + "#" + fragment);
  }, [setupPath]);

  return null;
}
