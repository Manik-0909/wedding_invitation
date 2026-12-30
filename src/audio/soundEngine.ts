import { Howl, Howler } from 'howler';

/**
 * Encodes a stereo Float32Array pair into a 16-bit PCM WAV Blob URL.
 */
function encodeStereoWavBlobUrl(left: Float32Array, right: Float32Array, sampleRate = 24000): string {
  const numFrames = left.length;
  const buffer = new ArrayBuffer(44 + numFrames * 4);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numFrames * 4, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numFrames * 4, true);

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7fff, true);
    view.setInt16(offset + 2, r < 0 ? r * 0x8000 : r * 0x7fff, true);
    offset += 4;
  }

  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
}

function encodeMonoWavBlobUrl(samples: Float32Array, sampleRate = 24000): string {
  return encodeStereoWavBlobUrl(samples, samples, sampleRate);
}

function lowPassInPlace(buf: Float32Array, cutoffHz: number, sampleRate: number): void {
  const rc = 1 / (2 * Math.PI * cutoffHz);
  const dt = 1 / sampleRate;
  const alpha = dt / (rc + dt);
  let y = buf[0] || 0;
  for (let i = 1; i < buf.length; i++) {
    y = y + alpha * (buf[i] - y);
    buf[i] = y;
  }
}

/**
 * Karplus-Strong physical modeling of a real plucked nylon-string acoustic guitar / concert harp.
 * Produces authentic wooden string warmth instead of synthetic sine-wave beeps.
 */
function renderAcousticPluck(freq: number, durationSec: number, sr: number, brightness = 0.42): Float32Array {
  const n = Math.floor(durationSec * sr);
  const out = new Float32Array(n);
  const delayLen = Math.max(2, Math.round(sr / freq));
  const ring = new Float32Array(delayLen);

  // Soft finger-plucked noise burst (pre-smoothed for warm nylon/harp feel)
  let prev = 0;
  for (let i = 0; i < delayLen; i++) {
    const raw = (Math.random() * 2 - 1) * 0.7;
    prev = prev * (1 - brightness) + raw * brightness;
    ring[i] = prev;
  }

  let idx = 0;
  const damping = 0.9965;
  for (let i = 0; i < n; i++) {
    const nextIdx = (idx + 1) % delayLen;
    const sample = ring[idx];
    // Averaging filter simulates real wooden string energy loss
    ring[idx] = (ring[idx] + ring[nextIdx]) * 0.5 * damping;
    idx = nextIdx;

    const t = i / sr;
    const attack = Math.min(1, t / 0.014);
    const fadeOut = Math.min(1, (durationSec - t) / 0.25);
    out[i] = sample * attack * fadeOut;
  }
  return out;
}

/**
 * Composes a 16-second heartfelt, warm Acoustic Harp + Nylon Guitar + Breathy Bansuri Flute
 * romantic wedding instrumental in G Major (Gmaj7 -> Em9 -> Cmaj7 -> Dadd9).
 */
function buildAcousticWeddingMusicUrl(): string {
  const sr = 24000;
  const dur = 16.0;
  const len = Math.floor(sr * dur);
  const left = new Float32Array(len);
  const right = new Float32Array(len);

  // Warm romantic chord voicings in G major (4 bars x 4s)
  const bars: {
    bass: number;
    chord: number[];
    melody: [number, number, number][]; // [offsetSec, freqHz, durSec]
  }[] = [
    {
      // Bar 1: Gmaj7
      bass: 98.0, // G2
      chord: [196.0, 246.94, 293.66, 369.99], // G3, B3, D4, F#4
      melody: [
        [0.4, 392.0, 1.8], // G4
        [2.2, 440.0, 1.5] // A4
      ]
    },
    {
      // Bar 2: Em9
      bass: 82.41, // E2
      chord: [164.81, 246.94, 293.66, 369.99], // E3, B3, D4, F#4
      melody: [
        [0.3, 493.88, 2.0], // B4
        [2.5, 440.0, 1.3] // A4
      ]
    },
    {
      // Bar 3: Cmaj7
      bass: 65.41, // C2
      chord: [196.0, 246.94, 261.63, 329.63], // G3, B3, C4, E4
      melody: [
        [0.3, 392.0, 1.9], // G4
        [2.3, 329.63, 1.6] // E4
      ]
    },
    {
      // Bar 4: Dadd9 (gentle resolution back to G)
      bass: 73.42, // D2
      chord: [146.83, 220.0, 293.66, 329.63], // D3, A3, D4, E4
      melody: [
        [0.4, 369.99, 1.8], // F#4
        [2.3, 392.0, 1.6] // G4
      ]
    }
  ];

  // Layer 1: Physically Modeled Acoustic Guitar / Concert Harp Fingerpicking
  const pluckPattern = [0, 1, 2, 3, 2, 1, 3, 2]; // gentle 0.5s lullaby-like fingerpicking
  for (let b = 0; b < 4; b++) {
    const bar = bars[b];
    const barT = b * 4.0;

    // Warm plucked acoustic bass root on beat 1 & beat 3
    for (const beatOffset of [0, 2.0]) {
      const bassBuf = renderAcousticPluck(bar.bass, 2.6, sr, 0.28);
      const startIdx = Math.floor((barT + beatOffset) * sr);
      for (let j = 0; j < bassBuf.length; j++) {
        const idx = (startIdx + j) % len;
        left[idx] += bassBuf[j] * 0.36;
        right[idx] += bassBuf[j] * 0.36;
      }
    }

    // Gentle arpeggiated harp/guitar chords
    for (let step = 0; step < pluckPattern.length; step++) {
      const freq = bar.chord[pluckPattern[step]];
      const startT = barT + step * 0.5 + (step % 2) * 0.015; // subtle human rubato feel
      const pluck = renderAcousticPluck(freq, 2.8, sr, 0.36);
      const startIdx = Math.floor(startT * sr);
      const pan = step % 2 === 0 ? -0.32 : 0.32;
      const lG = Math.cos(((pan + 1) * Math.PI) / 4) * 0.28;
      const rG = Math.sin(((pan + 1) * Math.PI) / 4) * 0.28;

      for (let j = 0; j < pluck.length; j++) {
        const idx = (startIdx + j) % len;
        left[idx] += pluck[j] * lG;
        right[idx] += pluck[j] * rG;
      }
    }

    // Layer 2: Delicate Acoustic Concert Harp High Melody Plucks (pure plucked strings, zero synth/flute swell)
    for (const [mOff, mFreq] of bar.melody) {
      const melodyPluck = renderAcousticPluck(mFreq, 3.0, sr, 0.32);
      const startIdx = Math.floor((barT + mOff) * sr);
      for (let j = 0; j < melodyPluck.length; j++) {
        const idx = (startIdx + j) % len;
        left[idx] += melodyPluck[j] * 0.24;
        right[idx] += melodyPluck[j] * 0.28;
      }
    }
  }

  // Layer 3: Warm Hall Reverb + Acoustic Body Warmth Low-Pass
  lowPassInPlace(left, 1850, sr);
  lowPassInPlace(right, 1850, sr);

  const d1 = Math.floor(0.24 * sr);
  const d2 = Math.floor(0.51 * sr);
  const outL = new Float32Array(len);
  const outR = new Float32Array(len);

  for (let i = 0; i < len; i++) {
    const revL = right[(i - d1 + len) % len] * 0.25 + left[(i - d2 + len) % len] * 0.14;
    const revR = left[(i - d1 + len) % len] * 0.25 + right[(i - d2 + len) % len] * 0.14;
    outL[i] = Math.tanh((left[i] + revL) * 1.08);
    outR[i] = Math.tanh((right[i] + revR) * 1.08);
  }

  return encodeStereoWavBlobUrl(outL, outR, sr);
}

function buildGateBoomUrl(): string {
  const sr = 24000;
  const dur = 3.2;
  const len = Math.floor(sr * dur);
  const out = new Float32Array(len);

  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const pitch = 68 * Math.exp(-t * 1.8) + 29;
    const sub = Math.sin(2 * Math.PI * pitch * t) * Math.exp(-t * 1.35);
    const wood = Math.sin(2 * Math.PI * (106 + Math.sin(t * 7.5) * 12) * t) * Math.exp(-t * 2.2) * 0.14;
    const attack = Math.min(1, t / 0.03);
    out[i] = (sub * 0.85 + wood) * attack * 0.8;
  }
  lowPassInPlace(out, 650, sr);
  return encodeMonoWavBlobUrl(out, sr);
}

function buildTempleBellUrl(): string {
  const sr = 24000;
  const dur = 3.6;
  const len = Math.floor(sr * dur);
  const out = new Float32Array(len);
  const partials = [523.25, 1046.5, 1568.0];
  const decays = [1.2, 2.0, 3.1];
  const gains = [0.46, 0.22, 0.1];

  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const attack = Math.min(1, t / 0.015);
    let v = 0;
    for (let p = 0; p < partials.length; p++) {
      v += Math.sin(2 * Math.PI * partials[p] * t) * Math.exp(-t * decays[p]) * gains[p];
    }
    out[i] = v * attack * 0.55;
  }
  lowPassInPlace(out, 2200, sr);
  return encodeMonoWavBlobUrl(out, sr);
}

function buildDholThumpUrl(): string {
  const sr = 24000;
  const dur = 0.78;
  const len = Math.floor(sr * dur);
  const out = new Float32Array(len);

  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const hit1 = Math.sin(2 * Math.PI * (90 * Math.exp(-t * 6) + 50) * t) * Math.exp(-t * 7.5);
    const t2 = Math.max(0, t - 0.24);
    const hit2 =
      t > 0.24
        ? Math.sin(2 * Math.PI * (104 * Math.exp(-t2 * 7) + 56) * t2) * Math.exp(-t2 * 8.5) * 0.85
        : 0;
    out[i] = (hit1 + hit2) * 0.68;
  }
  lowPassInPlace(out, 480, sr);
  return encodeMonoWavBlobUrl(out, sr);
}

function buildTickUrl(): string {
  const sr = 24000;
  const dur = 0.12;
  const len = Math.floor(sr * dur);
  const out = new Float32Array(len);

  for (let i = 0; i < len; i++) {
    const t = i / sr;
    out[i] = Math.sin(2 * Math.PI * 880 * t) * Math.exp(-t * 38) * 0.22;
  }
  return encodeMonoWavBlobUrl(out, sr);
}

export class SoundEngine {
  private bgMusic: Howl | null = null;
  private boom: Howl | null = null;
  private bell: Howl | null = null;
  private dhol: Howl | null = null;
  private tick: Howl | null = null;
  private initialized = false;
  private enabled = false;
  private onStateChange?: (enabled: boolean) => void;

  constructor(onStateChange?: (enabled: boolean) => void) {
    this.onStateChange = onStateChange;
  }

  private ensureInit(): void {
    if (this.initialized) return;
    this.initialized = true;

    const fallbackUrl = buildAcousticWeddingMusicUrl();

    // Supports dropping a custom MP3 at public/bg-music.mp3; falls back seamlessly to the built-in acoustic harp & flute score
    this.bgMusic = new Howl({
      src: ['./bg-music.mp3', fallbackUrl],
      format: ['mp3', 'wav'],
      loop: true,
      volume: 0,
      onloaderror: () => {
        if (this.bgMusic) {
          this.bgMusic.unload();
        }
        this.bgMusic = new Howl({
          src: [fallbackUrl],
          format: ['wav'],
          loop: true,
          volume: this.enabled ? 0.55 : 0
        });
        if (this.enabled) {
          this.bgMusic.play();
          this.bgMusic.fade(0, 0.55, 2200);
        }
      }
    });

    this.boom = new Howl({ src: [buildGateBoomUrl()], format: ['wav'], volume: 0.72 });
    this.bell = new Howl({ src: [buildTempleBellUrl()], format: ['wav'], volume: 0.42 });
    this.dhol = new Howl({ src: [buildDholThumpUrl()], format: ['wav'], volume: 0.54 });
    this.tick = new Howl({ src: [buildTickUrl()], format: ['wav'], volume: 0.24 });
  }

  public unlockAndStart(): void {
    this.ensureInit();
    if (this.enabled) return;
    this.enabled = true;
    Howler.mute(false);
    if (this.bgMusic && !this.bgMusic.playing()) {
      this.bgMusic.play();
      this.bgMusic.fade(0, 0.55, 2600);
    }
    this.onStateChange?.(true);
  }

  public toggle(): boolean {
    this.ensureInit();
    if (!this.enabled) {
      this.unlockAndStart();
      this.playTick();
    } else {
      this.enabled = false;
      if (this.bgMusic) {
        this.bgMusic.fade(this.bgMusic.volume(), 0, 500);
      }
      Howler.mute(true);
      this.onStateChange?.(false);
    }
    return this.enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public playGateSequence(): void {
    this.unlockAndStart();
    this.boom?.play();
    setTimeout(() => {
      if (this.enabled) this.bell?.play();
    }, 550);
  }

  public playBell(): void {
    if (!this.enabled) return;
    this.bell?.play();
  }

  public playDhol(): void {
    if (!this.enabled) return;
    this.dhol?.play();
  }

  public playTick(): void {
    if (!this.enabled) return;
    this.tick?.play();
  }
}
