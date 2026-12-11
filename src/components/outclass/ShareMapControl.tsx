"use client";

import { Download, Link2, Share2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { mapImagePath, mapPublicHref } from "@/lib/outclass/public-map";
import { outclassPath } from "@/lib/outclass/routing";
import { TactileButton } from "./ui/TactileButton";
import "./share-map.css";

export function ShareMapControl({ initialSlug, brandedHost }: { initialSlug: string | null; brandedHost: boolean }) {
  const id = useId();
  const router = useRouter();
  const [slug, setSlug] = useState(initialSlug);
  const [settings, setSettings] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const path = slug ? mapPublicHref(slug, brandedHost) : null;

  useEffect(() => setSlug(initialSlug), [initialSlug]);

  async function save(action: "publish" | "unpublish") {
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch(outclassPath("/share", brandedHost), {
        method: "POST",
        body: new URLSearchParams({ action }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setSlug(result.slug);
      setNotice(result.slug ? "Public link is ready." : "Public link turned off.");
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The sharing setting couldn’t be saved.");
    } finally {
      setBusy(false);
    }
  }

  async function share(copyOnly = false) {
    if (!path) {
      setSettings(true);
      return;
    }
    const url = new URL(path, window.location.origin).href;
    setNotice("");
    if (!copyOnly && navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title: "My Outclass skill map", url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setNotice("Map link copied.");
    } catch {
      setSettings(true);
      setNotice("Open the public link to copy its address.");
    }
  }

  return (
    <div className="oc-share-control">
      <div className="oc-share-actions">
        <TactileButton type="button" variant="secondary" onClick={() => void share()} disabled={busy}>
          <Share2 size={16} aria-hidden="true" /> Share my map
        </TactileButton>
        {slug && <>
          <a className="oc-inline-link" href={mapImagePath(slug, true)} download="outclass-mastery-map.png">
            <Download size={15} aria-hidden="true" /> Save card PNG
          </a>
          <button className="oc-inline-link" type="button" aria-expanded={settings} aria-controls={id}
            onClick={() => setSettings(!settings)}>Link settings</button>
        </>}
      </div>
      {settings && (
        <div className="oc-share-settings" id={id}>
          {path ? <>
            <p>Anyone with this link can see the snapshot you shared.</p>
            <div className="oc-share-actions">
              <a href={path} className="oc-inline-link" target="_blank" rel="noreferrer">Open public link</a>
              <button type="button" className="oc-inline-link" onClick={() => void share(true)}>
                <Link2 size={15} aria-hidden="true" /> Copy link
              </button>
              <TactileButton type="button" variant="secondary" disabled={busy} onClick={() => void save("unpublish")}>
                Turn off public link
              </TactileButton>
            </div>
          </> : <>
            <p>Anyone with the link can see your subject levels, how your strongest subject compares to your starting grade, your weekly progress, and your pinned badges. Your name stays private.</p>
            <div className="oc-share-actions">
              <TactileButton type="button" variant="secondary" disabled={busy} onClick={() => void save("publish")}>
                Create public link
              </TactileButton>
              <button type="button" className="oc-inline-link" onClick={() => setSettings(false)}>Cancel</button>
            </div>
          </>}
        </div>
      )}
      <p className="oc-share-notice" role="status">{notice}</p>
    </div>
  );
}
