let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  delay = 0,
  volume = 0.12
) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playSound(
  effect: 'tap' | 'correct' | 'wrong' | 'complete' | 'unlock',
  enabled: boolean
) {
  if (!enabled) return;
  try {
    switch (effect) {
      case 'tap':
        playTone(540, 0.05, 'triangle', 0, 0.06);
        break;
      case 'correct':
        playTone(523.25, 0.12, 'triangle', 0, 0.13);
        playTone(659.25, 0.16, 'triangle', 0.08, 0.14);
        break;
      case 'wrong':
        playTone(220, 0.14, 'sawtooth', 0, 0.07);
        playTone(174.61, 0.2, 'sawtooth', 0.1, 0.07);
        break;
      case 'complete':
        playTone(523.25, 0.14, 'triangle', 0, 0.13);
        playTone(659.25, 0.14, 'triangle', 0.1, 0.13);
        playTone(783.99, 0.16, 'triangle', 0.2, 0.14);
        playTone(1046.5, 0.35, 'triangle', 0.31, 0.16);
        break;
      case 'unlock':
        playTone(587.33, 0.1, 'sine', 0, 0.1);
        playTone(880, 0.22, 'sine', 0.09, 0.12);
        break;
    }
  } catch {
    // Ignore Web Audio errors on restricted devices
  }
}

export function triggerHaptic(pattern: number | number[], enabled: boolean) {
  if (!enabled || typeof navigator === 'undefined' || !('vibrate' in navigator)) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore vibration errors
  }
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speakText(
  text: string,
  lang: string,
  options: { slow?: boolean; enabled?: boolean } = {}
): boolean {
  if (options.enabled === false) return false;
  if (!isSpeechSupported() || !text.trim()) return false;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = options.slow ? 0.65 : 0.96;
    utterance.pitch = 1.02;

    const voices = window.speechSynthesis.getVoices();
    const langPrefix = lang.split('-')[0].toLowerCase();
    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}
