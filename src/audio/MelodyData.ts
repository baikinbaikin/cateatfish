/**
 * MelodyData — Note sequences for 4 BGM tracks.
 * All frequencies in Hz. duration in seconds.
 */
import { NoteEvent } from './SynthEngine';

// Note frequency helpers (octave 3, 4 & 5)
const C3 = 130.81, D3 = 146.83, E3 = 164.81, G3 = 196.00;
const A3 = 220.00;
const C4 = 261.63, D4 = 293.66, E4 = 329.63, G4 = 392.00;
const A4 = 440.00;
const C5 = 523.25, D5 = 587.33, E5 = 659.25;
const REST = 0;

const tri: OscillatorType = 'triangle';

function n(freq: number, duration: number, type: OscillatorType = tri): NoteEvent {
  return { freq, duration, type };
}

/**
 * Menu BGM — Cute pentatonic (C D E G A) bouncy melody, ~4 seconds loop
 */
export const MELODY_MENU: NoteEvent[] = [
  // Phrase 1: bouncy C D E G (pentatonic up)
  n(C4, 0.2), n(D4, 0.15), n(E4, 0.2), n(G4, 0.15),
  // Phrase 2: playful hop
  n(A4, 0.15), n(G4, 0.15), n(E4, 0.3), n(REST, 0.1),
  // Phrase 3: descend with bounce
  n(A4, 0.15), n(G4, 0.2), n(E4, 0.15), n(D4, 0.2),
  // Phrase 4: resolve with hop
  n(C4, 0.2), n(D4, 0.15), n(C4, 0.3), n(REST, 0.15),
];

/**
 * Menu BGM bass line — bouncy low root notes
 */
export const MELODY_MENU_BASS: NoteEvent[] = [
  n(C3, 0.35, 'triangle'), n(REST, 0.15), n(C3, 0.35, 'triangle'), n(REST, 0.15),
  n(A3, 0.35, 'triangle'), n(REST, 0.15), n(G3, 0.35, 'triangle'), n(REST, 0.15),
  n(A3, 0.35, 'triangle'), n(REST, 0.15), n(E3, 0.35, 'triangle'), n(REST, 0.15),
  n(G3, 0.35, 'triangle'), n(REST, 0.15), n(C3, 0.35, 'triangle'), n(REST, 0.15),
];

/**
 * Battle BGM — Energetic pentatonic, triangle wave, ~3 seconds loop
 */
export const MELODY_BATTLE: NoteEvent[] = [
  // Phrase 1: energetic climb
  n(A4, 0.12), n(C5, 0.12), n(D5, 0.12), n(E5, 0.12),
  // Phrase 2: playful bounce
  n(D5, 0.12), n(E5, 0.12), n(C5, 0.12), n(A4, 0.12),
  // Phrase 3: rising action
  n(C5, 0.12), n(D5, 0.12), n(E5, 0.12), n(G4, 0.12),
  // Phrase 4: resolve
  n(A4, 0.12), n(D5, 0.12), n(C5, 0.12), n(REST, 0.12),
  // Phrase 5: variation
  n(A4, 0.12), n(C5, 0.12), n(E5, 0.24),
  n(D5, 0.12), n(C5, 0.12), n(A4, 0.24),
];

/**
 * Battle BGM bass line — bouncy pulse
 */
export const MELODY_BATTLE_BASS: NoteEvent[] = [
  n(A3, 0.24, 'triangle'), n(REST, 0.24),
  n(D3, 0.24, 'triangle'), n(E3, 0.24, 'triangle'),
  n(A3, 0.24, 'triangle'), n(REST, 0.24),
  n(E3, 0.24, 'triangle'), n(A3, 0.24, 'triangle'),
  n(A3, 0.24, 'triangle'), n(A3, 0.48, 'triangle'),
  n(D3, 0.24, 'triangle'), n(A3, 0.48, 'triangle'),
];

/**
 * Victory fanfare — cheerful ascending with cute ending, ~2 seconds
 */
export const MELODY_VICTORY: NoteEvent[] = [
  n(C4, 0.12), n(E4, 0.12), n(G4, 0.12),
  n(C5, 0.15), n(E5, 0.15),
  n(G4, 0.12), n(C5, 0.2),
  n(E5, 0.15), n(G4, 0.1), n(C5, 0.4),
];

/**
 * Defeat jingle — gentle descending "aww", ~2 seconds
 */
export const MELODY_DEFEAT: NoteEvent[] = [
  n(E4, 0.25), n(D4, 0.25), n(C4, 0.25),
  n(A3, 0.35),
  n(G3, 0.3), n(REST, 0.1),
  n(C3, 0.5),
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
