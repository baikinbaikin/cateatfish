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

/** tile_swap: cute tap — sine 1000→1500Hz, 50ms */
export function sfxTileSwap(ctx: AudioContext, dest: AudioNode): void {
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(1000, t);
  osc.frequency.linearRampToValueAtTime(1500, t + 0.05);
  gain.gain.setValueAtTime(0.35, t);
  gain.gain.linearRampToValueAtTime(0, t + 0.05);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(t);
  osc.stop(t + 0.05);
}

/** tile_match: cute bell chime — pure sine 2500→3000Hz, 100ms */
export function sfxTileMatch(ctx: AudioContext, dest: AudioNode): void {
  const t = ctx.currentTime;
  const dur = 0.1;

  // Primary bell tone
  const osc1 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(2500, t);
  osc1.frequency.linearRampToValueAtTime(3000, t + dur);
  gain1.gain.setValueAtTime(0.25, t);
  gain1.gain.linearRampToValueAtTime(0, t + dur);
  osc1.connect(gain1);
  gain1.connect(dest);
  osc1.start(t);
  osc1.stop(t + dur);

  // Harmonic overtone for sparkle
  const osc2 = ctx.createOscillator();
  const gain2 = ctx.createGain();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(3800, t);
  gain2.gain.setValueAtTime(0.1, t);
  gain2.gain.linearRampToValueAtTime(0, t + dur * 0.7);
  osc2.connect(gain2);
  gain2.connect(dest);
  osc2.start(t);
  osc2.stop(t + dur);
}

/** combo_hit: cute rising chime — triangle, pitch = 660 + comboCount×120 */
export function sfxComboHit(ctx: AudioContext, dest: AudioNode, comboCount: number): void {
  const t = ctx.currentTime;
  const freq = 660 + comboCount * 120;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.3, t);
  gain.gain.linearRampToValueAtTime(0, t + 0.1);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(t);
  osc.stop(t + 0.1);
}

/** hero_attack: cat pounce — sine 400→600Hz rising, 100ms */
export function sfxHeroAttack(ctx: AudioContext, dest: AudioNode): void {
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(400, t);
  osc.frequency.linearRampToValueAtTime(600, t + 0.1);
  gain.gain.setValueAtTime(0.25, t);
  gain.gain.linearRampToValueAtTime(0, t + 0.1);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(t);
  osc.stop(t + 0.1);
}

/** enemy_hit: soft bonk — sine 150Hz, 70ms */
export function sfxEnemyHit(ctx: AudioContext, dest: AudioNode): void {
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(150, t);
  gain.gain.setValueAtTime(0.3, t);
  gain.gain.linearRampToValueAtTime(0, t + 0.07);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(t);
  osc.stop(t + 0.07);
}

/** enemy_defeat: cute poof — soft descending sine, 150ms */
export function sfxEnemyDefeat(ctx: AudioContext, dest: AudioNode): void {
  const t = ctx.currentTime;
  const dur = 0.15;

  // Soft descending "poof"
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(300, t);
  osc.frequency.linearRampToValueAtTime(100, t + dur);
  oscGain.gain.setValueAtTime(0.25, t);
  oscGain.gain.linearRampToValueAtTime(0, t + dur);
  osc.connect(oscGain);
  oscGain.connect(dest);
  osc.start(t);
  osc.stop(t + dur);
}

/** button_click: cute two-tone tap — sine 800Hz + 1000Hz, 40ms */
export function sfxButtonClick(ctx: AudioContext, dest: AudioNode): void {
  const t = ctx.currentTime;
  // First tone
  const osc1 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(800, t);
  gain1.gain.setValueAtTime(0.25, t);
  gain1.gain.linearRampToValueAtTime(0, t + 0.02);
  osc1.connect(gain1);
  gain1.connect(dest);
  osc1.start(t);
  osc1.stop(t + 0.02);

  // Second tone (higher)
  const osc2 = ctx.createOscillator();
  const gain2 = ctx.createGain();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(1000, t + 0.02);
  gain2.gain.setValueAtTime(0.2, t + 0.02);
  gain2.gain.linearRampToValueAtTime(0, t + 0.04);
  osc2.connect(gain2);
  gain2.connect(dest);
  osc2.start(t + 0.02);
  osc2.stop(t + 0.04);
}

/** timer_warning: gentle beeps — triangle 1200Hz × 3, 300ms total */
export function sfxTimerWarning(ctx: AudioContext, dest: AudioNode): void {
  const t = ctx.currentTime;
  const beepDur = 0.06;
  const gap = 0.04;

  for (let i = 0; i < 3; i++) {
    const start = t + i * (beepDur + gap);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1200, start);
    gain.gain.setValueAtTime(0.25, start);
    gain.gain.linearRampToValueAtTime(0, start + beepDur);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(start);
    osc.stop(start + beepDur);
  }
}
