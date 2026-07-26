/**
 * Synthesized via Web Audio API — no external sound assets. See DECISIONS.md.
 */

let ctx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AudioCtx();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, startOffset: number, duration: number, type: OscillatorType, gainPeak: number) {
  const audio = getContext();
  if (!audio) return;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const now = audio.currentTime + startOffset;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playMoveSound(): void {
  tone(420, 0, 0.09, "sine", 0.18);
}

export function playCaptureSound(): void {
  tone(220, 0, 0.12, "square", 0.15);
  tone(160, 0.03, 0.14, "square", 0.12);
}

export function playCheckSound(): void {
  tone(660, 0, 0.1, "triangle", 0.2);
  tone(880, 0.09, 0.16, "triangle", 0.18);
}

export function playSuccessSound(): void {
  tone(523.25, 0, 0.12, "sine", 0.18);
  tone(659.25, 0.1, 0.12, "sine", 0.18);
  tone(783.99, 0.2, 0.22, "sine", 0.18);
}

export function playFailureSound(): void {
  tone(392, 0, 0.16, "sawtooth", 0.15);
  tone(261.63, 0.14, 0.28, "sawtooth", 0.15);
}
