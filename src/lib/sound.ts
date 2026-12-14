/**
 * Small synthesised interface sounds. No audio files and no network requests:
 * every cue is generated with the Web Audio API on the spot.
 */

export type SoundName = 'correct' | 'incorrect' | 'complete' | 'start';

type AudioContextConstructor = new () => AudioContext;

let context: AudioContext | null = null;

function audioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (context) return context;
  const ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext;
  if (!ctor) return null;
  try {
    context = new ctor();
    return context;
  } catch {
    return null;
  }
}

function tone(
  ctx: AudioContext,
  frequency: number,
  startAt: number,
  duration: number,
  volume: number,
  type: OscillatorType,
) {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startAt);
  // A short attack and exponential decay keep the cue soft and click-free.
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + duration + 0.02);
}

/** Play a short cue. Silently does nothing when sound is off or unsupported. */
export function playSound(name: SoundName, enabled: boolean): void {
  if (!enabled) return;
  const ctx = audioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();
  const now = ctx.currentTime + 0.01;

  switch (name) {
    case 'correct':
      tone(ctx, 659.25, now, 0.14, 0.06, 'sine');
      tone(ctx, 880, now + 0.09, 0.2, 0.05, 'sine');
      break;
    case 'incorrect':
      tone(ctx, 233.08, now, 0.16, 0.045, 'triangle');
      tone(ctx, 185, now + 0.12, 0.2, 0.04, 'triangle');
      break;
    case 'complete':
      [523.25, 659.25, 783.99, 1046.5].forEach((frequency, i) => {
        tone(ctx, frequency, now + i * 0.1, 0.24, 0.05, 'sine');
      });
      break;
    case 'start':
      // A short rising figure: the session is ready and waiting.
      tone(ctx, 392, now, 0.16, 0.055, 'sine');
      tone(ctx, 587.33, now + 0.1, 0.22, 0.05, 'sine');
      tone(ctx, 783.99, now + 0.2, 0.26, 0.04, 'triangle');
      break;
  }
}
