import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types";
import { gradeWindow, initialDiagnosticTheta, selectAdaptiveItem, subjectEstimates, type AdaptiveItem, type Evidence } from "./adaptive";
import { optionOrder } from "./option-order";
import { foundationPath } from "./mastery-graph";
import { skillCases } from "./skill-cases";
import { skillCheckCompanions } from "./skill-check-companions";
import { checkResultSchema } from "./skill-check-contract";
import { getCheckItems } from "./skill-check";
import { learnerSkillStates } from "./skill-evidence";
import { studyExhibitSchema, exhibitFor } from "./study-exhibits";

vi.mock("server-only", () => ({}));

const item = (grade: number, id = String(grade), difficulty = 0): AdaptiveItem => ({ grade, id,
  skillNodeId: id, tier: grade <= 5 ? "elementary" : grade < 9 ? "middle_school" : grade <= 12 ? "high_school" : "college", difficulty });
const mark = (grade: number, correct: boolean | null, subject: Evidence["subject"] = "math"): Evidence => ({
  item_id: "past-" + grade, skill_node_id: "past-" + grade, tier: item(grade).tier, itemGrade: grade,
  difficulty: 0, choice: correct === null ? null : 0, correct, subject,
});
describe("adaptive curriculum", () => {
  it("moves toward a foundation after misses even when college items have ideal IRT information", () => {
    const missed = [mark(4, false), mark(3, false)];
    expect(selectAdaptiveItem([item(18), item(10), item(4), item(1,"one",-0.4)], 0, 12, missed, 60)?.grade).toBe(1);
    expect(selectAdaptiveItem([item(6), item(13)], 0, 12, missed, 60)).toBeUndefined();
    expect(gradeWindow(0, 12, [...missed, mark(12,null)])).toEqual(gradeWindow(0,12,missed));
  });
  it("lets demonstrated success reopen the next band, independently in each subject", () => {
    const math = [mark(4, false), mark(3, false)], arts = [mark(11,true,"arts"), mark(12,true,"arts")];
    const estimates = subjectEstimates(initialDiagnosticTheta(9,{}), [...math,...arts]);
    expect(estimates.math.theta).toBeLessThan(estimates.arts.theta);
    expect(selectAdaptiveItem([item(3),item(13)], estimates.math.theta, 9, math, 60)?.grade).toBe(3);
    expect(selectAdaptiveItem([item(3),item(13)], estimates.arts.theta, 9, arts, 60)?.grade).toBe(13);
    expect(gradeWindow(0,9,[...math,mark(3,true),mark(4,true)]).max).toBe(6);
    expect(gradeWindow(0, 0, [mark(0,false)])).toMatchObject({min:0,max:0});
  });
  it("rotates all four answer positions in every block and reproduces the same question on Back", () => {
    for (const seed of ["first","second","third"]) {
      let last = -1;
      for (let block = 0; block < 15; block++) {
        const slots = Array.from({length:4},(_,i) => {
          const ordinal = 4 * block + i, correct = i % 3;
          const order = optionOrder(seed, ordinal, "test" + i, correct, 4);
          expect(optionOrder(seed, ordinal, "test" + i, correct, 4)).toEqual(order);
          expect([...order].sort()).toEqual([0,1,2,3]);
          return order.indexOf(correct);
        });
        expect(slots[0]).not.toBe(last); last=slots[3];
        expect([...slots].sort()).toEqual([0,1,2,3]);
      }
    }
    expect(optionOrder(undefined,1,"legacy",1,4)).toEqual([0,1,2,3]);
  });
  it("traces real prerequisite edges without inventing a gap on related skills", () => {
    const tree = [{ id:"A",title:"Groups",status:"gap",prerequisite_ids:["C"] },
      { id:"B",title:"Rates",status:"unmapped",prerequisite_ids:["A"] },
      { id:"C",title:"Slope",status:"in_progress",prerequisite_ids:["B"] }];
    expect(foundationPath(tree,"C").map(n => n.id)).toEqual(["A","B","C"]);
    expect(foundationPath(tree,"A")).toEqual([]);
  });
});

const bankId = "d255172f-5a5a-4402-8bcf-00e55db920a7";
function bank(slug: string, retired = false) {
  const rows = [{ id: bankId, generation_key: "starter:"+slug, payload_json: { prompt:"Original question",
    options:["First","Second","Third","Fourth"], correctIndex:0, explanation:"A reason.", estimatedSeconds:20, transferHook:"Connect." } }];
  const query = { select: () => query, eq: () => query, in: () => query, order: () => query,
    limit: () => Promise.resolve({data:retired ? [] : rows,error:null}) };
  return {from: () => query} as unknown as SupabaseClient<Database>;
}
describe("skill path assignments and records", () => {
  it("has distinct authored cases for every starter node and valid accessible exhibits", async () => {
    expect(Object.keys(skillCases).sort()).toEqual(Object.keys(skillCheckCompanions).sort());
    for (const [slug, cases] of Object.entries(skillCases)) {
      expect(cases).toHaveLength(3);
      expect(new Set(cases!.map(c => c[0])).size).toBe(3);
      for (const [i, probe] of cases!.entries()) {
        expect(new Set(probe.slice(1)).size).toBe(4);
        if (exhibitFor(slug,i)) expect(studyExhibitSchema.safeParse(exhibitFor(slug,i)).success).toBe(true);
      }
      const check = (await getCheckItems(bank(slug), "kid",bankId,slug,"2026-12-02"))!;
      expect(check.items).toHaveLength(4);
      expect(new Set(check.items.map(i=>i.question.prompt)).size).toBe(4);
      expect(check.items.map(i=>i.answer).sort()).toEqual([0,1,2,3]);
      expect(check.items.every(i => !("answer" in i.question) && !("correctIndex" in i.question))).toBe(true);
    }
  });
  it("pins a signed assignment, changes cases over time and preserves historical two-question scoring", async () => {
    const slug = "math-linear-graphs", db = bank(slug);
    const checks = await Promise.all([1,2,3,4,5].map(d=>getCheckItems(db,"kid",bankId,slug,"2026-12-0"+d)));
    expect(new Set(checks.flatMap(c=>c!.items.map(i=>i.question.prompt))).size).toBeGreaterThan(4);
    expect(checks.every(c => c!.items.some(i=>"exhibit" in i.question && i.question.exhibit))).toBe(true);
    expect(await getCheckItems(db,"kid",bankId,slug,"2026-12-01",checks[0]!.bankIds)).toEqual(checks[0]);
    const legacy = (await getCheckItems(db,"kid",bankId,slug,"2026-12-01",undefined,true))!;
    expect(legacy.items).toHaveLength(2);
    expect(await getCheckItems(db,"kid",bankId,slug,"2026-12-01",legacy.bankIds)).toEqual(legacy);
    expect(checkResultSchema.parse({correctCount:2}).totalCount).toBe(2);
  });
  it("reopens a lifetime mastery only while the missed check is the latest direct proof", async () => {
    const states=[{skill_node_id:"a",status:"mastered",mastery_prob:0.99,updated_at:"t1"},
      {skill_node_id:"b",status:"mastered",mastery_prob:0.99,updated_at:"t2"}];
    const events=["a","b"].map(nodeId=>({occurred_at:"t1", context:{ nodeId, misses:[{prompt:"Read the graph"}] }}));
    const db = { from:(t:string)=> { const query={select:()=>query,eq:()=>t.includes("skill_states")?Promise.resolve({data:states,error:null}):query,
      in:()=>Promise.resolve({data:events,error:null})}; return query; }} as unknown as SupabaseClient<Database>;
    expect((await learnerSkillStates(db,"kid")).data?.map(s=>[s.status,s.missedPrompts])).toEqual([["gap",["Read the graph"]],["mastered",undefined]]);
  });
});
