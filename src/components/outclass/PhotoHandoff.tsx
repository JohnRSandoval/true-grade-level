"use client";

import { useEffect, useState, type ComponentProps } from "react";
import { WorkReview } from "./work-review/WorkReview";
import { readPhotoDraft, discardPhotoDraft } from "@/lib/outclass/work-review/draft";

export function PhotoHandoff({ id, ...props }: ComponentProps<typeof WorkReview> & { id: string }) {
  const [photos, setPhotos] = useState<string[] | null>();
  useEffect(() => {
    let here = true;
    if (props.enabled) void readPhotoDraft(id).then(result => { if (here) setPhotos(result); });
    else void discardPhotoDraft(id);
    return () => { here = false; };
  }, [id, props.enabled]);

  if (props.enabled && photos === undefined) return <p role="status">Opening your photos…</p>;
  return <>
    {props.enabled && <p className="oc-photo-arrival" role="status">{photos
      ? (photos.length === 1 ? "Your photo is ready." : "All " + photos.length + " photos are ready.") + " Review the pages below, then confirm to build your lesson."
      : "Your photos expired or are in another browser. Choose them again below."}</p>}
    <WorkReview {...props} initialPhotos={photos ?? undefined} onPhotosClaimed={() => {
      void discardPhotoDraft(id);
      const url = new URL(window.location.href);
      url.searchParams.delete("photos");
      window.history.replaceState(null, "", url.pathname + url.search);
    }} />
  </>;
}
