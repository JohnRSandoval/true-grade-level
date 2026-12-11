import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const f = vi.hoisted(() => ({ existing: vi.fn(), saved: vi.fn(), checkpoint: vi.fn(), finish: vi.fn(), read: vi.fn(), select: vi.fn() }));
vi.mock("@/lib/outclass/auth", () => ({ getOutclassAuthOrigin: () => "https://outclass.test", getOutclassHost: () => true,
  getOutclassSession: () => ({ status:"verified", learnerId:"active-child" }) }));
vi.mock("@/lib/outclass/admin", () => ({ createOutclassAdminClient: () => ({ from: () => ({ select: () => ({ eq: () => ({
  maybeSingle: () => ({data:{slug:"math-ratios"},error:null}) }) }) }) }) }));
vi.mock("@/lib/outclass/item-selection", () => ({readOutclassSelection:f.read}));
vi.mock("@/lib/outclass/skill-check", () => ({checkDay:()=>"2026-12-02",checkReceiptKey:()=>"daily",
  getCheckItems:f.select, readCheckResult:f.existing, readCheckpoints:f.saved, recordCheckpoint:f.checkpoint, recordSkillCheck:f.finish}));
const id="138928db-509c-43ec-8e92-6a50c8854664", refs=["check-v2",id,"case0","case1","companion"];
const items=Array.from({length:4},(_,i)=>({answer:i,question:{prompt:"Question "+i,options:["A","B","C","D"]},explanation:"Reason "+i}));
function post(answers:number[], checkpoint=true) {
  return POST(new NextRequest("https://outclass.test/outclass/learn/check/"+id+"/complete", {method:"POST",
    body:JSON.stringify({answers,day:"2026-12-02",selection:"signed",checkpoint})}),{params:Promise.resolve({nodeId:id})});
}
beforeEach(()=>{
  vi.resetAllMocks(); f.read.mockReturnValue(refs); f.select.mockResolvedValue({items}); f.saved.mockResolvedValue([]);
  f.checkpoint.mockImplementation(async (_db,_learner,_node,_key,point)=>point);
  f.finish.mockImplementation(async (_db,_learner,_node,_key,correctCount,totalCount,misses)=>({correctCount,totalCount,misses}));
});
describe("server-graded skill path",()=>{
  it.each(["check-v2", "check-v3"])("records a %s miss before revealing feedback",async version=>{
    const assignment = [version, ...refs.slice(1)];
    f.read.mockReturnValue(assignment);
    expect(await (await post([2])).json()).toEqual({feedback:{choice:2,correct:false,message:"Reason 0"}});
    expect(f.checkpoint.mock.calls[0].slice(1,4)).toEqual(["active-child",id,"daily"]);
    expect(f.checkpoint.mock.calls[0][4]).toMatchObject({index:0,choice:2,correct:false,assignment});
    expect(f.finish).not.toHaveBeenCalled();
  });
  it.each(["check-v2", "check-v3"])("resumes %s, refuses skipped questions and grades the final receipt once",async version=>{
    const assignment = [version, ...refs.slice(1)];
    f.read.mockReturnValue(assignment);
    expect((await post([0,1,2,3],false)).status).toBe(400);
    expect((await post([0,1,2,3])).status).toBe(409);
    const saved=[0,0,2].map((choice,index)=>({choice,index,correct:choice===index,assignment,message:"Saved"}));
    f.saved.mockResolvedValue(saved);
    expect((await post([0,1,2,3])).status).toBe(409);
    expect(await (await post([0,0,2,3])).json()).toEqual({result:{correctCount:3,totalCount:4,
      misses:[{prompt:"Question 1",chosen:"A",answer:"B"}]}});
    f.existing.mockResolvedValue({correctCount:3,totalCount:4});
    expect(await (await post([0,0,2,3])).json()).toMatchObject({alreadySaved:true});
    expect(f.finish).toHaveBeenCalledTimes(1);
  });
  it("keeps a saved v2 checkpoint from being graded with the v3 shuffle",async()=>{
    f.read.mockReturnValue(["check-v3", ...refs.slice(1)]);
    f.saved.mockResolvedValue([{index:0,choice:0,assignment:refs}]);
    expect((await post([0,1])).status).toBe(409);
    expect(f.checkpoint).not.toHaveBeenCalled();
    expect(f.finish).not.toHaveBeenCalled();
  });
  it("allows a previously issued two-question assignment to finish",async()=>{
    f.read.mockReturnValue([id]); f.select.mockResolvedValue({items:items.slice(0,2)});
    expect(await (await post([0,1],false)).json()).toEqual({result:{correctCount:2,totalCount:2,misses:[]}});
  });
});
