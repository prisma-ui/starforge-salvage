// Synthesised sound for Starforge Salvage: no audio files, every beep is
// a WebAudio oscillator shaped in code. M starts muted; the first user
// gesture creates the audio context, so autoplay rules are respected.
export function createSound() {
  return { context: null, muted: false, lastScanAt: -99 };
}

function ensureContext(sound) {
  if (sound.context) return sound.context;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    sound.context = new AudioContext();
  } catch {
    return null;
  }
  return sound.context;
}

function beep(sound, frequency, durationSeconds, type = 'sine', gain = 0.05) {
  if (sound.muted) return;
  const context = ensureContext(sound);
  if (!context || context.state === 'suspended') {
    if (context) context.resume().catch(() => {});
    return;
  }
  const oscillator = context.createOscillator();
  const amp = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  amp.gain.setValueAtTime(gain, context.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + durationSeconds);
  oscillator.connect(amp);
  amp.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + durationSeconds);
}

export function playScan(sound) {
  beep(sound, 880, 0.18, 'sine', 0.04);
  setTimeout(() => beep(sound, 1320, 0.22, 'sine', 0.035), 90);
}

export function playHarvest(sound) {
  beep(sound, 520, 0.12, 'triangle', 0.05);
  setTimeout(() => beep(sound, 660, 0.12, 'triangle', 0.05), 80);
  setTimeout(() => beep(sound, 880, 0.2, 'triangle', 0.05), 160);
}

export function playDock(sound) {
  beep(sound, 440, 0.25, 'sine', 0.05);
  setTimeout(() => beep(sound, 554, 0.3, 'sine', 0.05), 120);
}

export function playHit(sound) {
  beep(sound, 140, 0.25, 'sawtooth', 0.07);
}

export function playAlarm(sound) {
  beep(sound, 220, 0.3, 'square', 0.04);
  setTimeout(() => beep(sound, 220, 0.3, 'square', 0.04), 350);
}

export function playWin(sound) {
  [523, 659, 784, 1047].forEach((frequency, i) => {
    setTimeout(() => beep(sound, frequency, 0.35, 'triangle', 0.05), i * 140);
  });
}
