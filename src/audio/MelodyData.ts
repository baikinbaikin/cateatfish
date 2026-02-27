/**
 * MelodyData — Note sequences for 4 BGM tracks.
 * All frequencies in Hz. duration in seconds.
 */
import { NoteEvent } from './SynthEngine';

// Note frequency helpers (octave 4 & 5)
const C4 = 261.63, D4 = 293.66, E4 = 329.63, F4 = 349.23, G4 = 392.00;
const A4 = 440.00, B4 = 493.88;
const C5 = 523.25, D5 = 587.33, E5 = 659.25;
const REST = 0;

// Minor scale notes
const A3 = 220.00, B3 = 246.94, C3 = 130.81, D3 = 146.83, E3 = 164.81;
const F3 = 174.61, G3 = 196.00;
const Eb4 = 311.13;

const sq: OscillatorType = 'square';

function n(freq: number, duration: number, type: OscillatorType = sq): NoteEvent {
  return { freq, duration, type };
}

/**
 * Menu BGM — Bright C major folk melody, ~4 seconds loop
 */
export const MELODY_MENU: NoteEvent[] = [
  // Phrase 1: C E G E (up)
  n(C4, 0.25), n(E4, 0.25), n(G4, 0.25), n(E4, 0.25),
  // Phrase 2: F A G rest
  n(F4, 0.25), n(A4, 0.25), n(G4, 0.375), n(REST, 0.125),
  // Phrase 3: A G F E (descend)
  n(A4, 0.25), n(G4, 0.25), n(F4, 0.25), n(E4, 0.25),
  // Phrase 4: D E C rest
  n(D4, 0.25), n(E4, 0.25), n(C4, 0.375), n(REST, 0.125),
];

/**
 * Menu BGM bass line — low octave root notes
 */
export const MELODY_MENU_BASS: NoteEvent[] = [
  n(C3, 0.5, 'triangle'), n(C3, 0.5, 'triangle'),
  n(F3, 0.5, 'triangle'), n(G3, 0.5, 'triangle'),
  n(A3, 0.5, 'triangle'), n(F3, 0.5, 'triangle'),
  n(G3, 0.5, 'triangle'), n(C3, 0.5, 'triangle'),
];

/**
 * Battle BGM — Tense A minor, faster BPM, ~3 seconds loop
 */
export const MELODY_BATTLE: NoteEvent[] = [
  // Phrase 1: Am drive
  n(A4, 0.15), n(C5, 0.15), n(E5, 0.15), n(C5, 0.15),
  // Phrase 2: tension build
  n(D5, 0.15), n(C5, 0.15), n(B4, 0.15), n(A4, 0.15),
  // Phrase 3: climb
  n(A4, 0.15), n(B4, 0.15), n(C5, 0.15), n(D5, 0.15),
  // Phrase 4: resolve down
  n(E5, 0.15), n(D5, 0.15), n(C5, 0.15), n(REST, 0.15),
  // Phrase 5: repeat with variation
  n(A4, 0.15), n(C5, 0.15), n(E5, 0.3),
  n(D5, 0.15), n(C5, 0.15), n(A4, 0.3),
];

/**
 * Battle BGM bass line — pulsing minor root
 */
export const MELODY_BATTLE_BASS: NoteEvent[] = [
  n(A3, 0.3, 'triangle'), n(A3, 0.3, 'triangle'),
  n(D3, 0.3, 'triangle'), n(E3, 0.3, 'triangle'),
  n(A3, 0.3, 'triangle'), n(D3, 0.3, 'triangle'),
  n(E3, 0.3, 'triangle'), n(A3, 0.3, 'triangle'),
  n(A3, 0.3, 'triangle'), n(A3, 0.6, 'triangle'),
  n(D3, 0.3, 'triangle'), n(A3, 0.6, 'triangle'),
];

/**
 * Victory fanfare — ascending C major arpeggio, ~2 seconds, no loop
 */
export const MELODY_VICTORY: NoteEvent[] = [
  n(C4, 0.15), n(E4, 0.15), n(G4, 0.15),
  n(C5, 0.2), n(E5, 0.2),
  n(G4, 0.15), n(C5, 0.3),
  n(E5, 0.5),
];

/**
 * Defeat jingle — descending minor, ~2 seconds, no loop
 */
export const MELODY_DEFEAT: NoteEvent[] = [
  n(E4, 0.2), n(Eb4, 0.2), n(D4, 0.2),
  n(C4, 0.3),
  n(B3, 0.2), n(A3, 0.5),
  n(REST, 0.2),
];

export type BgmTrack = 'menu' | 'battle' | 'victory' | 'defeat';

export interface BgmDef {
  melody: NoteEvent[];
  bass: NoteEvent[];
  loop: boolean;
  melodyGain: number;
  bassGain: number;
}

export const BGM_DEFS: Record<BgmTrack, BgmDef> = {
  menu: {
    melody: MELODY_MENU,
    bass: MELODY_MENU_BASS,
    loop: true,
    melodyGain: 0.2,
    bassGain: 0.15,
  },
  battle: {
    melody: MELODY_BATTLE,
    bass: MELODY_BATTLE_BASS,
    loop: true,
    melodyGain: 0.2,
    bassGain: 0.15,
  },
  victory: {
    melody: MELODY_VICTORY,
    bass: [],
    loop: false,
    melodyGain: 0.25,
    bassGain: 0,
  },
  defeat: {
    melody: MELODY_DEFEAT,
    bass: [],
    loop: false,
    melodyGain: 0.25,
    bassGain: 0,
  },
};
