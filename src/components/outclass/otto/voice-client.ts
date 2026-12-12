export const clipSeconds = 60;
const maxBytes = 4_000_000;
const formats = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus", "audio/webm", "audio/ogg"];

export class VoiceError extends Error {}

// Capture is local. Only the caller's explicit transcription action can upload a clip.
export async function recordVoice(signal: AbortSignal, onReady: (finish: () => void) => void) {
  signal.throwIfAborted();
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
    throw new VoiceError("This browser can’t record audio here. Try a different browser or type your question.");
  }
  const mimeType = formats.find(format => MediaRecorder.isTypeSupported(format));
  if (!mimeType) throw new VoiceError("This browser doesn’t support recording in a compatible format.");
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true }).catch((error: unknown) => {
    if (error instanceof DOMException && error.name === "NotAllowedError") {
      throw new VoiceError("Allow microphone access in your browser’s site settings, or type your question.");
    }
    throw new VoiceError("Couldn’t open the microphone. Check that it’s connected and available.");
  });

  let cleanUp: (() => void) | undefined;
  const tracks = stream.getTracks();
  const release = () => tracks.splice(0).forEach(track => track.stop());
  // Browser permission prompts can resolve after the drawer has closed.
  try {
    signal.throwIfAborted();
    if (document.hidden) throw new VoiceError("Return to this tab and start recording again.");
    return await new Promise<{ clip: Blob; requested: boolean }>((resolve, reject) => {
      const recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 64000 });
      const parts: Blob[] = [];
      let requested = false;
      let bytes = 0;
      const stop = () => {
        if (recorder.state !== "inactive") recorder.stop();
        // Mobile browsers can defer onstop until a background tab is visible.
        release();
      };
      const cancel = () => {
        stop();
        reject(signal.reason);
      };
      const interrupted = () => reject(new VoiceError("The microphone stopped. Record your question again."));
      recorder.onerror = interrupted;
      recorder.ondataavailable = ({ data }) => {
        bytes += data.size;
        if (bytes > maxBytes) {
          stop();
          reject(new VoiceError("The recording is too large. Try a shorter question."));
        } else if (data.size) parts.push(data);
      };
      recorder.onstop = () => {
        if (!bytes) return interrupted();
        const clip = new Blob(parts, { type: recorder.mimeType || mimeType });
        resolve({ clip, requested });
      };
      recorder.start(1000);
      const limit = window.setTimeout(stop, clipSeconds * 1000);
      const hide = () => { if (document.hidden) stop(); };
      document.addEventListener("visibilitychange", hide);
      signal.addEventListener("abort", cancel, { once: true });
      cleanUp = () => {
        window.clearTimeout(limit);
        document.removeEventListener("visibilitychange", hide);
        signal.removeEventListener("abort", cancel);
        recorder.ondataavailable = recorder.onstop = recorder.onerror = null;
        stop();
      };
      onReady(() => { requested = true; stop(); });
    });
  } finally {
    cleanUp?.();
    release();
  }
}

async function voicePost(brandedHost: boolean, body: Blob | string, signal: AbortSignal) {
  const url = brandedHost ? "/api/outclass/companion/voice" : "/outclass/api/companion/voice";
  const reading = typeof body === "string";
  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal.throwIfAborted();
  signal.addEventListener("abort", cancel);
  const timer = window.setTimeout(cancel, 38_000);
  try {
    const response = await fetch(url, {
      method: "POST", signal: controller.signal,
      body: reading ? JSON.stringify({ text: body }) : body,
      headers: reading
        ? { "Content-Type": "application/json", "X-Outclass-Voice": "speak" }
        : { "Content-Type": body.type, "X-Outclass-Voice": "transcribe", "X-Outclass-Consent": "yes" },
    });
    if (!response.ok) {
      const detail = await response.json().catch(() => null);
      throw new VoiceError(typeof detail?.error === "string" ? detail.error : "Voice is unavailable. Try again later.");
    }
    if (reading) {
      const audio = await response.blob();
      if (!audio.size || !audio.type.startsWith("audio/")) throw new VoiceError("Otto couldn’t read that reply. Try again.");
      return audio;
    }
    const result = await response.json();
    const transcript = typeof result?.text === "string" ? result.text.trim() : "";
    if (!transcript) throw new VoiceError("Otto couldn’t hear the words. Try again a little closer to the microphone.");
    return transcript;
  } catch (error) {
    signal.throwIfAborted();
    if (controller.signal.aborted) throw new VoiceError("Voice took too long to load. Please try again.");
    throw error;
  } finally {
    window.clearTimeout(timer);
    signal.removeEventListener("abort", cancel);
  }
}

export async function transcribeVoice(brandedHost: boolean, clip: Blob, signal: AbortSignal) {
  if (!clip.size || clip.size > maxBytes) throw new VoiceError("Record a shorter question and try again.");
  const transcript = await voicePost(brandedHost, clip, signal);
  if (typeof transcript !== "string") throw new VoiceError("Otto couldn’t transcribe that. Try again.");
  return transcript;
}

export function spokenText(markdown: string) {
  return markdown
    .replace(/^[ \t]*(?:#{1,6}|[-*+>]|\|(?:[ \t]*:?-+:?[ \t]*\|)+)\s+/gm, "")
    .replace(/!\[[^\]]*\]\([^)]*\)|<https?:\/\/[^>]*>/gi, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/[^\s]+/gi, "")
    .replace(/(\*\*|__|~~)([^\n]*?)\1/g, "$2")
    .replace(/(?<!\S)([*_])(?=\S)(.+?)(?<!\s)\1(?!\w)/g, "$2")
    .replace(/^\s*\x60{3}\w*/gm, "")
    .replace(/\x60/g, "")
    .replace(/\s+/g, " ").trim();
}

type AudioState = "playing" | (() => void);

export async function readVoice(
  brandedHost: boolean, text: string, signal: AbortSignal, onChange: (state: AudioState) => void,
) {
  const plain = spokenText(text);
  if (!plain) throw new VoiceError("This reply has no text to read aloud.");
  const data = await voicePost(brandedHost, plain, signal);
  signal.throwIfAborted();
  if (typeof data === "string") throw new VoiceError("Otto couldn’t read that reply. Try again.");
  const audio = new Audio();
  const url = URL.createObjectURL(data);
  let cancel: () => void = () => {};
  try {
    await new Promise<void>((resolve, reject) => {
      cancel = () => reject(signal.reason);
      const failed = () => reject(new VoiceError("Audio playback failed. Try again or read the reply above."));
      signal.addEventListener("abort", cancel, { once: true });
      audio.onended = () => resolve();
      audio.onerror = failed;
      audio.src = url;
      async function play(retry = false) {
        try {
          await audio.play();
          if (!signal.aborted) onChange("playing");
        } catch (error) {
          if (signal.aborted) return;
          // Some mobile browsers require another tap after waiting for the audio.
          if (!retry && error instanceof DOMException && error.name === "NotAllowedError") {
            onChange(() => void play(true));
          } else failed();
        }
      }
      void play();
    });
  } finally {
    signal.removeEventListener("abort", cancel);
    audio.onended = audio.onerror = null;
    audio.pause();
    audio.removeAttribute("src");
    URL.revokeObjectURL(url);
  }
}
