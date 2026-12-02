import { ArrowRight } from "lucide-react";
import { marketingPath, trueGradeCheckHref } from "@/lib/outclass/marketing";

export function InlineCheckCTA({ slug, closing = false }: { slug: string; closing?: boolean }) {
  const ref = `blog-${slug}`;
  return (
    <aside className="oc-blog-cta" aria-label={closing ? "Map your skills" : "Try a skill check"}>
      <div>
        <p className="oc-blog-cta-title">{closing ? "Choose your next skill" : "Find a starting point"}</p>
        <p>{closing ? "See which skills you can build on and what to practice next." : "Take the free three-minute True Grade Level check."}</p>
      </div>
      <div className="oc-blog-cta-actions">
        <a className="oc-button oc-button--primary" href={closing
          ? marketingPath(`/onboarding?ref=${ref}`)
          : trueGradeCheckHref(ref)}>
          {closing ? "Map your 6 subjects" : "Take the 3-minute check"} <ArrowRight size={18} aria-hidden="true" />
        </a>
        <a className="oc-blog-inline-link" href={closing
          ? trueGradeCheckHref(ref)
          : marketingPath(`/onboarding?ref=${ref}`)}>
          {closing ? "Take the 3-minute check" : "Map your 6 subjects"}
        </a>
      </div>
    </aside>
  );
}
