const storageKey = "outclass.soundEnabled";
const preferenceEvent = "outclass-sound-change";

const chimes = {
  tap: [440],
  levelUp: [440, 554.37, 659.25],
  streak: [523.25, 659.25, 783.99, 1046.5],
} as const;

let enabled = false;
let context: AudioContext | undefined;

export function isSoundEnabled(): boolean {
  try {
    return window.localStorage.getItem(storageKey) === "true";
  } catch {
    return enabled;
  }
}

export function setSoundEnabled(value: boolean): void {
  enabled = value;
  try {
    window.localStorage.setItem(storageKey, String(value));
  } catch {
    // The in-memory setting works when storage is blocked.
  }
  window.dispatchEvent(new Event(preferenceEvent));
}

export function subscribeToSound(listener: () => void): () => void {
  window.addEventListener("storage", listener);
  window.addEventListener(preferenceEvent, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(preferenceEvent, listener);
  };
}

export async function playOutclassSound(kind: keyof typeof chimes): Promise<void> {
  if (!isSoundEnabled()) return;

  try {
    const audio = (context ??= new AudioContext());
    if (audio.state === "suspended") await audio.resume();
    if (!isSoundEnabled()) return;

    chimes[kind].forEach((frequency, index) => {
      const start = audio.currentTime + index * 0.075;
      const duration = kind === "tap" ? 0.06 : 0.17;
      const oscillator = audio.createOscillator();
      const volume = audio.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      volume.gain.setValueAtTime(0.0001, start);
      volume.gain.exponentialRampToValueAtTime(kind === "tap" ? 0.055 : 0.09, start + 0.012);
      volume.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(volume).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + duration);
      oscillator.onended = () => {
        oscillator.disconnect();
        volume.disconnect();
      };
    });
  } catch {
    // Audio feedback is optional, including when a browser blocks playback.
  }
}
