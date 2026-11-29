/**
 * Tiny WebAudio sound layer. No assets, no autoplay: the audio context is only
 * created after the first user gesture, and sound is muted by default.
 */
type SoundName = "burst" | "error" | "start" | "over" | "combo";

let ctx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

const TONES: Record<SoundName, { freq: number; to: number; duration: number; type: OscillatorType }> = {
  burst: { freq: 620, to: 240, duration: 0.14, type: "triangle" },
  error: { freq: 180, to: 110, duration: 0.12, type: "sawtooth" },
  start: { freq: 320, to: 660, duration: 0.22, type: "sine" },
  over: { freq: 420, to: 120, duration: 0.5, type: "sine" },
  combo: { freq: 700, to: 1100, duration: 0.18, type: "square" },
};

export function playSound(name: SoundName, muted: boolean) {
  if (muted) return;
  const audio = getContext();
  if (!audio) return;
  const { freq, to, duration, type } = TONES[name];
  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, to), now + duration);
  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain).connect(audio.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}
