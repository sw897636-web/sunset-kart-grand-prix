// Tiny synthesized sound effects; no audio files, created on first input.

let context = null;

export function unlockAudio() {
  if (!context && typeof window !== "undefined" && window.AudioContext) {
    context = new window.AudioContext();
  }
  if (context && context.state === "suspended") context.resume();
}

function tone(frequency, seconds, type = "square", volume = 0.05, slideTo = null) {
  if (!context) return;
  const start = context.currentTime;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds);
}

export function playCountdown(final) {
  tone(final ? 880 : 440, final ? 0.42 : 0.18, "square", 0.06);
}

export function playPickup() {
  tone(660, 0.1, "triangle", 0.06, 990);
}

export function playBoost() {
  tone(220, 0.45, "sawtooth", 0.035, 720);
}

export function playSpin() {
  tone(700, 0.5, "triangle", 0.055, 180);
}

export function playFanfare() {
  [523, 659, 784, 1047].forEach((note, index) => {
    setTimeout(() => tone(note, 0.34, "triangle", 0.07), index * 145);
  });
}
