import { ArrowLeft, ArrowUpRight, FlaskConical } from "lucide-react";
import type { Metadata } from "next";
import { Board } from "@/components/outclass/labs/Board";
import { Experiment } from "@/components/outclass/labs/Experiment";
import css from "@/components/outclass/labs/labs.module.css";
import { requireOutclassAccount } from "@/lib/outclass/auth";
import { labs } from "@/lib/outclass/labs/catalog";
import { initialValues, missions } from "@/lib/outclass/labs/model";
import { outclassPath } from "@/lib/outclass/routing";
import { skillCheckPath } from "@/lib/outclass/skill-check-contract";

export const metadata: Metadata = { title: "Math labs", robots: { index: false, follow: false } };

export default async function LabsPage({ searchParams }: {
  searchParams: Promise<{ lab?: string; skill?: string }>;
}) {
  const query = await searchParams;
  const lab = labs.find(item => item.key === query.lab);
  const slug = lab?.skills.find(skill => skill === query.skill) ?? lab?.skills[0];
  const path = lab ? `/labs?lab=${lab.key}&skill=${slug}` : "/labs";
  const { database, brandedHost } = await requireOutclassAccount(path);
  const index = outclassPath("/labs", brandedHost);
  const map = outclassPath("/dashboard?tab=map&subject=math", brandedHost);

  if (!lab || !slug) return <main className={css.shell}>
    <div className={css.intro}>
      <div className={css.kicker}><FlaskConical size={17} /> Explore math</div>
      <h1>Math labs</h1>
      <p>Make a prediction, move the pieces and see what changes. Each lab has three challenges and a skill check.</p>
    </div>
    <div className={css.gallery}>
      {labs.map(item => <a className={`oc-card ${css.tile}`} key={item.key} data-lab={item.key} href={index + "?lab=" + item.key}>
        <div className={css.preview} aria-hidden="true">
          <Board mission={missions[item.key][0]} values={item.key === "slope" ? [1, 0] : initialValues(item.key)} label={item.title} />
        </div>
        <div className={css.tileBody}>
          <h2>{item.title} <ArrowUpRight size={22} aria-hidden /></h2>
          <p>{item.question}</p>
        </div>
      </a>)}
    </div>
    <a className={css.back} href={map}><ArrowLeft size={17} /> Back to skill map</a>
  </main>;

  const { data: node } = await database.from("outclass_skill_nodes")
    .select("id,title").eq("slug", slug).maybeSingle();

  return <main className={css.shell} data-lab={lab.key}>
    <a className={css.back} href={index}><ArrowLeft size={17} /> All math labs</a>
    <Experiment key={slug} lab={lab} brandedHost={brandedHost}
      check={node ? { href: skillCheckPath(node.id, brandedHost), title: node.title, id: node.id } : null}
      map={map} />
  </main>;
}
