import { afterEach, expect, it, vi } from "vitest";
import { setReporter, track } from "@/lib/outclass/analytics";
import { startTag } from "./OutclassAnalytics";

const id = "G-TEST123456";
afterEach(() => { setReporter(null); vi.unstubAllGlobals(); });

function fixture({ allowed = true, consent = "yes", gpc = false } = {}) {
  const loc = new URL("https://www.meetoutclass.com/diagnostic?utm_source=reddit&attempt=private#secret");
  const parent = { cookie: "oc_analytics=" + consent, referrer: "https://www.reddit.com/r/private/secret", body: {append: vi.fn()} };
  vi.stubGlobal("document", parent);
  vi.stubGlobal("location", loc);
  vi.stubGlobal("navigator", {globalPrivacyControl:gpc});
  const target = { dataLayer: [] as IArguments[] };
  const append = vi.fn();
  const frame = Object.assign(new EventTarget(), {
    contentWindow: target, remove: vi.fn(),
    contentDocument: { documentElement: {hasAttribute: () => allowed}, head: {append}, createElement: () => ({}) },
  });
  const stop = startTag(frame as unknown as HTMLIFrameElement, id, false);
  return { loc, parent, append, stop, ready: () => frame.dispatchEvent(new Event("load")),
    commands: () => target.dataLayer.map(args => Array.from(args)) };
}

it.each([{allowed:false}, {consent:"no"}, {consent:""}, {gpc:true}])("does not contact Google if blocked %j", options => {
  const f = fixture(options);
  track("page_view");
  f.ready();
  track("check_complete");
  expect(f.append).not.toHaveBeenCalled();
  expect(f.commands()).toEqual([]);
});

it("sends sanitized manual page views once, routes SPA visits and stops on withdrawal", () => {
  const f = fixture();
  track("page_view");
  expect(f.append).not.toHaveBeenCalled();
  f.ready();
  expect(f.append).toHaveBeenCalledTimes(1);
  expect(f.commands()[0]).toMatchObject(["consent","default",{ad_storage:"denied",ad_personalization:"denied"}]);
  expect(f.commands()[2]).toMatchObject(["config", id,{send_page_view:false,campaign_source:"reddit",allow_google_signals:false}]);
  f.loc.pathname = "/r/private";
  track("page_view");
  f.loc.pathname = "/outclass/guardian";
  track("otto_open");
  f.loc.pathname = "/r/private";
  f.parent.cookie = "oc_analytics=no";
  track("share");
  f.stop();
  f.parent.cookie = "oc_analytics=yes";
  track("share");
  const events = f.commands().filter(cmd => cmd[0] === "event");
  expect(events).toHaveLength(2);
  expect(events[0]).toMatchObject(["event","page_view",{page_referrer:"https://reddit.com/",send_to:id}]);
  expect(events[1]).toMatchObject(["event","page_view",{page_location:"https://www.meetoutclass.com/r/map",page_referrer:"https://www.meetoutclass.com/diagnostic"}]);
  expect(JSON.stringify(f.commands())).not.toMatch(/secret|private|attempt|utm_source/);
});
