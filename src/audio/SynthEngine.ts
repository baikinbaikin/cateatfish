/**
 * SynthEngine — Web Audio API synthesis primitives.
 * Zero external dependencies, zero Phaser dependency.
 */

export interface NoteEvent {
  freq: number;       // Hz, 0 = rest
  duration: number;   // seconds
  type: OscillatorType;
}

export interface PlayNoteOptions {
  freq: number;
  duration: number;
  type?: OscillatorType;
  startTime?: number;
  gain?: number;
  fadeOut?: number;    // seconds to fade out at end
}

/**
 * Play a single note. Returns the OscillatorNode or null if freq=0.
 */
export function playNote(
  ctx: AudioContext,
  dest: AudioNode,
  opts: PlayNoteOptions,
): OscillatorNode | null {
  if (opts.freq <= 0) return null;

  const t = opts.startTime ?? ctx.currentTime;
  const dur = opts.duration;
  const fadeOut = opts.fadeOut ?? 0.02;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = opts.type ?? 'square';
  osc.frequency.setValueAtTime(opts.freq, t);
  gain.gain.setValueAtTime(opts.gain ?? 0.3, t);
  gain.gain.linearRampToValueAtTime(0, t + dur - fadeOut > t ? t + dur : t + 0.01);

  osc.connect(gain);
  gain.connect(dest);

  osc.start(t);
  osc.stop(t + dur);

  return osc;
}

/**
 * Schedule a melody (sequence of notes). Returns all created oscillators.
 */
export function scheduleMelody(
  ctx: AudioContext,
  dest: AudioNode,
  notes: NoteEvent[],
  startTime: number,
  gain: number = 0.3,
): OscillatorNode[] {
  const oscs: OscillatorNode[] = [];
  let t = startTime;

  for (const note of notes) {
    if (note.freq > 0) {
      const osc = playNote(ctx, dest, {
        freq: note.freq,
        duration: note.duration,
        type: note.type,
        startTime: t,
        gain,
      });
      if (osc) oscs.push(osc);
    }
    t += note.duration;
  }

  return oscs;
}

/** Get total duration of a melody in seconds */
export function melodyDuration(notes: NoteEvent[]): number {
  return notes.reduce((sum, n) => sum + n.duration, 0);
}

// ========== SFX Synthesis Functions ==========

/** tile_swap: quick click — sine 800→1200Hz, 50ms */
export function sfxTileSwap(ctx: AudioContext, dest: AudioNode): void {
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(800, t);
  osc.frequency.linearRampToValueAtTime(1200, t + 0.05);
  gain.gain.setValueAtTime(0.4, t);
  gain.gain.linearRampToValueAtTime(0, t + 0.05);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(t);
  osc.stop(t + 0.05);
}

/** tile_match: crystal shatter — noise burst + high sine, 80ms */
export function sfxTileMatch(ctx: AudioContext, dest: AudioNode): void {
  const t = ctx.currentTime;
  const dur = 0.08;

  // Noise burst via buffer
  const bufferSize = Math.ceil(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.3;
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.3, t);
  noiseGain.gain.linearRampToValueAtTime(0, t + dur);
  noise.connect(noiseGain);
  noiseGain.connect(dest);
  noise.start(t);
  noise.stop(t + dur);

  // High sine ping
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(2000, t);
  oscGain.gain.setValueAtTime(0.2, t);
  oscGain.gain.linearRampToValueAtTime(0, t + dur);
  osc.connect(oscGain);
  oscGain.connect(dest);
  osc.start(t);
  osc.stop(t + dur);
}

/** combo_hit: rising pitch — sine, pitch = 440 + comboCount×100 */
export function sfxComboHit(ctx: AudioContext, dest: AudioNode, comboCount: number): void {
  const t = ctx.currentTime;
  const freq = 440 + comboCount * 100;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.35, t);
  gain.gain.linearRampToValueAtTime(0, t + 0.1);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(t);
  osc.stop(t + 0.1);
}

/** hero_attack: slash — sawtooth 200→100Hz, 120ms */
export function sfxHeroAttack(ctx: AudioContext, dest: AudioNode): void {
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(200, t);
  osc.frequency.linearRampToValueAtTime(100, t + 0.12);
  gain.gain.setValueAtTime(0.25, t);
  gain.gain.linearRampToValueAtTime(0, t + 0.12);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(t);
  osc.stop(t + 0.12);
}

/** enemy_hit: impact — low sine 80Hz, 100ms */
export function sfxEnemyHit(ctx: AudioContext, dest: AudioNode): void {
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(80, t);
  gain.gain.setValueAtTime(0.4, t);
  gain.gain.linearRampToValueAtTime(0, t + 0.1);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(t);
  osc.stop(t + 0.1);
}

/** enemy_defeat: explosion — noise + descending sine, 200ms */
export function sfxEnemyDefeat(ctx: AudioContext, dest: AudioNode): void {
  const t = ctx.currentTime;
  const dur = 0.2;

  // Noise burst
  const bufferSize = Math.ceil(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.3;
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.3, t);
  noiseGain.gain.linearRampToValueAtTime(0, t + dur);
  noise.connect(noiseGain);
  noiseGain.connect(dest);
  noise.start(t);
  noise.stop(t + dur);

  // Descending sine
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(400, t);
  osc.frequency.linearRampToValueAtTime(60, t + dur);
  oscGain.gain.setValueAtTime(0.3, t);
  oscGain.gain.linearRampToValueAtTime(0, t + dur);
  osc.connect(oscGain);
  oscGain.connect(dest);
  osc.start(t);
  osc.stop(t + dur);
}

/** button_click: soft click — sine 600Hz, 30ms */
export function sfxButtonClick(ctx: AudioContext, dest: AudioNode): void {
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(600, t);
  gain.gain.setValueAtTime(0.25, t);
  gain.gain.linearRampToValueAtTime(0, t + 0.03);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(t);
  osc.stop(t + 0.03);
}

/** timer_warning: urgent beeps — 1000Hz × 3 beeps, 300ms total */
export function sfxTimerWarning(ctx: AudioContext, dest: AudioNode): void {
  const t = ctx.currentTime;
  const beepDur = 0.06;
  const gap = 0.04;

  for (let i = 0; i < 3; i++) {
    const start = t + i * (beepDur + gap);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(1000, start);
    gain.gain.setValueAtTime(0.3, start);
    gain.gain.linearRampToValueAtTime(0, start + beepDur);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(start);
    osc.stop(start + beepDur);
  }
}
