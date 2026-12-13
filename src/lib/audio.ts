'use client';

let sharedAudioContext: AudioContext | null = null;

interface WindowWithWebkitAudio extends Window {
  webkitAudioContext?: typeof AudioContext;
}

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const win = window as WindowWithWebkitAudio;
  const AudioCtx = window.AudioContext ?? win.webkitAudioContext;
  if (!AudioCtx) {
    return null;
  }

  try {
    if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
      sharedAudioContext = new AudioCtx();
    }
    if (sharedAudioContext.state === 'suspended') {
      void sharedAudioContext.resume();
    }
    return sharedAudioContext;
  } catch {
    return null;
  }
}

/**
 * Plays a subtle, crystalline procedural Web Audio shimmer chord when
 * triggered explicitly by user interaction (muted by default).
 */
export function playShimmerChime(): void {
  const ctx = getOrCreateAudioContext();
  if (!ctx) {
    return;
  }

  try {
    const now = ctx.currentTime;
    // Crystalline Dmaj9 shimmer partials (Hz)
    const partials = [1174.66, 1479.98, 1760.0, 2217.46, 2637.02];

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(0.08, now + 0.04);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
    masterGain.connect(ctx.destination);

    partials.forEach((frequency, index) => {
      const osc = ctx.createOscillator();
      const voiceGain = ctx.createGain();
      const startTime = now + index * 0.055;
      const stopTime = startTime + 0.85;

      osc.type = index % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(frequency, startTime);

      voiceGain.gain.setValueAtTime(0.0001, startTime);
      voiceGain.gain.linearRampToValueAtTime(
        0.22 / (index + 1),
        startTime + 0.025,
      );
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, stopTime);

      osc.connect(voiceGain);
      voiceGain.connect(masterGain);

      osc.start(startTime);
      osc.stop(stopTime + 0.02);
    });
  } catch {
    // Ignore audio synthesis failures in restricted runtimes.
  }
}

/**
 * Plays a delicate metallic tap tone for interactive UI feedback when sound is enabled.
 */
export function playSilverTap(): void {
  const ctx = getOrCreateAudioContext();
  if (!ctx) {
    return;
  }

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1760, now);
    osc.frequency.exponentialRampToValueAtTime(1320, now + 0.09);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.035, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.13);
  } catch {
    // Ignore audio synthesis failures.
  }
}
