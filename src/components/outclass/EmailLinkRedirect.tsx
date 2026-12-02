"use client";

import { useEffect } from "react";
import { readOutclassEmailLink } from "@/lib/outclass/email-link";
import { isOutclassHost, outclassPath } from "@/lib/outclass/routing";

export function EmailLinkRedirect() {
  useEffect(() => {
    const link = readOutclassEmailLink(window.location.hash);
    if (!link) return;
    const fragment = new URLSearchParams({
      type: link.type, access_token: link.accessToken, refresh_token: link.refreshToken,
    });
    window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    const setup = outclassPath("/auth/setup", isOutclassHost(window.location.host));
    window.location.replace(setup + "#" + fragment);
  }, []);

  return null;
}
