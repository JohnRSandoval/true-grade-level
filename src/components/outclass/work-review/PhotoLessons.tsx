import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CircleCheck } from "lucide-react";
import type { PhotoLessonSet } from "@/lib/outclass/work-review/lesson-contract";
import PhotoLessonPlayer from "./PhotoLessonPlayer";

export type Courses = PhotoLessonSet & { images: string[] };

type Props = Courses & {
  brandedHost: boolean;
  edit: (page: number) => void;
  restart: () => void;
};

function listPages(pages: number[]) {
  return (pages.length === 1 ? "Page " : "Pages ") + pages.join(", ");
}

export default function PhotoLessons({ lessons, unreadablePages, images, brandedHost, edit, restart }: Props) {
  const multiple = lessons.length > 1;
  const [active, setActive] = useState<number | null>(multiple ? null : 0);
  const [visited, setVisited] = useState<number[]>(multiple ? [] : [0]);
  const [done, setDone] = useState<number[]>([]);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
    panel.current?.scrollIntoView({ block: "start" });
  }, [active]);

  function choose(index: number) {
    if (!visited.includes(index)) setVisited([...visited, index]);
    setActive(index);
  }

  return <div className="wr-lessons" ref={panel} tabIndex={-1}>
    {!!unreadablePages.length && <div className="wr-skipped" role="status">
      <span>Otto couldn’t read {listPages(unreadablePages).toLowerCase()}. You can study the other pages now.</span>
      <button type="button" className="oc-inline-link" onClick={() => edit(unreadablePages[0])}>Fix photos</button>
    </div>}
    {active === null ? <section className="wr-chooser oc-card">
      <h2>Choose a lesson</h2>
      <p>Otto grouped your pages by subject. You can switch lessons and keep your place while this page stays open.</p>
      <div className="wr-subjects">
        {lessons.map(({ subject, lesson, pages }, index) => <button key={index} type="button" onClick={() => choose(index)}>
          <img src={images[pages[0] - 1]} alt="" />
          <span>
            <small>{subject} · {listPages(pages)}</small>
            <strong>{lesson.title}</strong>
            <span>{done.includes(index) ? <><CircleCheck size={15} /> Completed</>
              : visited.includes(index) ? "Continue" : lesson.parts.length + " parts"}</span>
          </span>
          <ArrowRight size={18} />
        </button>)}
      </div>
      <div className="wr-actions">
        <button type="button" className="oc-inline-link" onClick={() => edit(1)}>Edit photos or note</button>
        <button type="button" className="oc-inline-link" onClick={restart}>Study new photos</button>
      </div>
    </section> : multiple && <button type="button" className="wr-back oc-inline-link" onClick={() => setActive(null)}>
      <ArrowLeft size={17} /> All {lessons.length} lessons
    </button>}
    {/* Keep visited players mounted so switching subjects never resets progress. */}
    {visited.map(index => {
      const group = lessons[index];
      return <div key={index} hidden={active !== index}>
        <PhotoLessonPlayer {...group} brandedHost={brandedHost} images={group.pages.map(page => images[page - 1])}
          edit={() => edit(group.pages[0])} restart={restart} chooseAnother={multiple ? () => setActive(null) : undefined}
          complete={() => setDone(current => current.includes(index) ? current : [...current, index])} />
      </div>;
    })}
  </div>;
}
