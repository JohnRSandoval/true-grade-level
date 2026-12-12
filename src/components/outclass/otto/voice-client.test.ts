import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clipSeconds, readVoice, recordVoice, spokenText, transcribeVoice } from "./voice-client";

const clip = new Blob(["sample"], { type: "audio/webm;codecs=opus" });
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("fetch", fetchMock.mockReset());
  vi.stubGlobal("document", new EventTarget());
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function mockMic() {
  const stop = vi.fn();
  const stream = { getTracks: () => [{ stop }] };
  const getUserMedia = vi.fn(async () => stream);
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });
  vi.stubGlobal("MediaRecorder", class {
    static isTypeSupported(type: string) { return type === clip.type; }
    readonly mimeType = clip.type;
    state = "inactive";
    onstop?: () => void;
    ondataavailable?: (event: { data: Blob }) => void;
    start() { this.state = "recording"; }
    stop() {
      this.state = "inactive";
      queueMicrotask(() => { this.ondataavailable?.({ data: clip }); this.onstop?.(); });
    }
  });
  return { stop, getUserMedia, stream };
}

describe("Otto voice input", () => {
  it("keeps capture local, uploads only the requested clip and returns editable text", async () => {
    const { stop, getUserMedia } = mockMic();
    const { signal } = new AbortController();
    const recording = await recordVoice(signal, finish => finish());
    expect(getUserMedia).toHaveBeenCalledWith({ audio: true });
    expect(recording.requested).toBe(true);
    expect(await recording.clip.text()).toBe("sample");
    expect(stop).toHaveBeenCalledOnce();
    expect(fetchMock).not.toHaveBeenCalled();
    fetchMock.mockResolvedValueOnce(Response.json({ text: "  How do roots work? " }));
    expect(await transcribeVoice(false, recording.clip, signal)).toBe("How do roots work?");
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledWith("/outclass/api/companion/voice", expect.objectContaining({
      method: "POST", body: recording.clip,
      headers: { "Content-Type": clip.type, "X-Outclass-Voice": "transcribe", "X-Outclass-Consent": "yes" },
    }));
  });

  it("awaits confirmation when time runs out", async () => {
    vi.useFakeTimers();
    const { stop } = mockMic();
    const recording = recordVoice(new AbortController().signal, () => {});
    await vi.advanceTimersByTimeAsync(clipSeconds * 1000);
    expect((await recording).requested).toBe(false);
    expect(stop).toHaveBeenCalledOnce();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("turns off the microphone as soon as the page is hidden and holds the clip locally", async () => {
    const { stop } = mockMic();
    const recording = await recordVoice(new AbortController().signal, () => {
      Object.defineProperty(document, "hidden", { value: true });
      document.dispatchEvent(new Event("visibilitychange"));
      expect(stop).toHaveBeenCalledOnce();
    });
    expect(recording.requested).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("releases late microphone access after cancellation", async () => {
    const { stop } = mockMic();
    const controller = new AbortController();
    const ready = vi.fn();
    const recording = recordVoice(controller.signal, ready);
    controller.abort();
    await expect(recording).rejects.toMatchObject({ name: "AbortError" });
    expect(ready).not.toHaveBeenCalled();
    expect(stop).toHaveBeenCalledOnce();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("discards the recording when the drawer closes", async () => {
    const { stop } = mockMic();
    const controller = new AbortController();
    await expect(recordVoice(controller.signal, () => controller.abort())).rejects.toMatchObject({ name: "AbortError" });
    expect(stop).toHaveBeenCalledOnce();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects empty and oversized recordings locally and surfaces the API's error", async () => {
    const { signal } = new AbortController();
    for (const invalid of [new Blob(), new Blob([new Uint8Array(4_000_001)])]) {
      await expect(transcribeVoice(false, invalid, signal)).rejects.toThrow("shorter");
    }
    expect(fetchMock).not.toHaveBeenCalled();
    fetchMock.mockResolvedValueOnce(Response.json({ error: "No speech detected." }, { status: 422 }));
    await expect(transcribeVoice(true, clip, signal)).rejects.toThrow("No speech detected.");
  });
});

describe("Otto playback", () => {
  it("removes formatting and link targets while preserving math", () => {
    expect(spokenText("## **Try it**\n- *Multiply* 2 * 3 * 4.\n- [Review](https://example.test/) $\\frac{3}{4}$"))
      .toBe("Try it Multiply 2 * 3 * 4. Review $\\frac{3}{4}$");
  });

  it("plays a single reply, allows a tap to unblock audio, and releases the player on stop", async () => {
    const pause = vi.fn();
    const play = vi.fn().mockRejectedValueOnce(new DOMException("gesture", "NotAllowedError")).mockResolvedValue(undefined);
    const release = vi.spyOn(URL, "revokeObjectURL");
    vi.stubGlobal("Audio", class { play = play; pause = pause; removeAttribute() {} });
    fetchMock.mockResolvedValueOnce(new Response(new Blob(["voice"], { type: "audio/wav" })));
    const controller = new AbortController();
    const states: string[] = [];
    await expect(readVoice(true, "**Try** this.", controller.signal, next => {
      if (typeof next === "function") { states.push("ready"); next(); }
      else { states.push(next); controller.abort(); }
    })).rejects.toMatchObject({ name: "AbortError" });
    expect(states).toEqual(["ready", "playing"]);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledWith("/api/outclass/companion/voice", expect.objectContaining({
      method: "POST", body: JSON.stringify({ text: "Try this." }),
      headers: { "Content-Type": "application/json", "X-Outclass-Voice": "speak" },
    }));
    expect(pause).toHaveBeenCalledOnce();
    expect(release).toHaveBeenCalledOnce();
  });

  it("aborts pending speech requests on cancellation", async () => {
    const controller = new AbortController();
    let requestSignal: AbortSignal | undefined;
    fetchMock.mockImplementationOnce((_, init) => new Promise((_, reject) => {
      requestSignal = init?.signal ?? undefined;
      requestSignal?.addEventListener("abort", () => reject(requestSignal?.reason));
    }));
    const play = vi.fn();
    const pending = readVoice(false, "Try again.", controller.signal, play);
    controller.abort();
    await expect(pending).rejects.toThrow();
    expect(requestSignal?.aborted).toBe(true);
    expect(play).not.toHaveBeenCalled();
  });
});
