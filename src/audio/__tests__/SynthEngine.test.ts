import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  playNote,
  scheduleMelody,
  melodyDuration,
  sfxTileSwap,
  sfxTileMatch,
  sfxComboHit,
  sfxHeroAttack,
  sfxEnemyHit,
  sfxEnemyDefeat,
  sfxButtonClick,
  sfxTimerWarning,
  NoteEvent,
} from '../SynthEngine';

// Minimal AudioContext mock
function createMockCtx() {
  const oscNodes: any[] = [];
  const gainNodes: any[] = [];
  const bufferSources: any[] = [];

  const mockGain = () => {
    const node = {
      gain: {
        value: 1,
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    };
    gainNodes.push(node);
    return node;
  };

  const mockOsc = () => {
    const node = {
      type: 'sine' as OscillatorType,
      frequency: {
        value: 440,
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };
    oscNodes.push(node);
    return node;
  };

  const mockBufferSource = () => {
    const node = {
      buffer: null as any,
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };
    bufferSources.push(node);
    return node;
  };

  const ctx = {
    currentTime: 0,
    sampleRate: 44100,
    createOscillator: vi.fn(mockOsc),
    createGain: vi.fn(mockGain),
    createBuffer: vi.fn((_channels: number, length: number, _sampleRate: number) => ({
      getChannelData: vi.fn(() => new Float32Array(length)),
    })),
    createBufferSource: vi.fn(mockBufferSource),
  } as unknown as AudioContext;

  const dest = { __dest: true } as unknown as AudioNode;

  return { ctx, dest, oscNodes, gainNodes, bufferSources };
}

describe('SynthEngine', () => {
  let ctx: AudioContext;
  let dest: AudioNode;
  beforeEach(() => {
    const mock = createMockCtx();
    ctx = mock.ctx;
    dest = mock.dest;
  });

  describe('playNote', () => {
    it('creates an oscillator with correct frequency and type', () => {
      const osc = playNote(ctx, dest, { freq: 440, duration: 0.5, type: 'square' });
      expect(osc).not.toBeNull();
      expect(osc!.frequency.setValueAtTime).toHaveBeenCalledWith(440, 0);
      expect(osc!.type).toBe('square');
      expect(osc!.start).toHaveBeenCalled();
      expect(osc!.stop).toHaveBeenCalled();
    });

    it('returns null for freq <= 0', () => {
      const osc = playNote(ctx, dest, { freq: 0, duration: 0.5 });
      expect(osc).toBeNull();
    });

    it('returns null for negative freq', () => {
      const osc = playNote(ctx, dest, { freq: -100, duration: 0.5 });
      expect(osc).toBeNull();
    });

    it('uses default type square when not specified', () => {
      const osc = playNote(ctx, dest, { freq: 440, duration: 0.5 });
      expect(osc).not.toBeNull();
      expect(osc!.type).toBe('square');
    });
  });

  describe('scheduleMelody', () => {
    it('schedules correct number of oscillators (skipping rests)', () => {
      const notes: NoteEvent[] = [
        { freq: 440, duration: 0.25, type: 'square' },
        { freq: 0, duration: 0.25, type: 'square' },    // rest
        { freq: 660, duration: 0.25, type: 'square' },
      ];
      const oscs = scheduleMelody(ctx, dest, notes, 0);
      expect(oscs).toHaveLength(2); // skips rest
    });

    it('returns empty array for empty melody', () => {
      const oscs = scheduleMelody(ctx, dest, [], 0);
      expect(oscs).toHaveLength(0);
    });
  });

  describe('melodyDuration', () => {
    it('sums note durations', () => {
      const notes: NoteEvent[] = [
        { freq: 440, duration: 0.5, type: 'square' },
        { freq: 0, duration: 0.25, type: 'square' },
        { freq: 660, duration: 0.5, type: 'square' },
      ];
      expect(melodyDuration(notes)).toBeCloseTo(1.25);
    });
  });

  describe('SFX functions', () => {
    it('sfxTileSwap does not throw', () => {
      expect(() => sfxTileSwap(ctx, dest)).not.toThrow();
    });

    it('sfxTileMatch does not throw', () => {
      expect(() => sfxTileMatch(ctx, dest)).not.toThrow();
    });

    it('sfxComboHit does not throw with comboCount', () => {
      expect(() => sfxComboHit(ctx, dest, 3)).not.toThrow();
    });

    it('sfxHeroAttack does not throw', () => {
      expect(() => sfxHeroAttack(ctx, dest)).not.toThrow();
    });

    it('sfxEnemyHit does not throw', () => {
      expect(() => sfxEnemyHit(ctx, dest)).not.toThrow();
    });

    it('sfxEnemyDefeat does not throw', () => {
      expect(() => sfxEnemyDefeat(ctx, dest)).not.toThrow();
    });

    it('sfxButtonClick does not throw', () => {
      expect(() => sfxButtonClick(ctx, dest)).not.toThrow();
    });

    it('sfxTimerWarning does not throw', () => {
      expect(() => sfxTimerWarning(ctx, dest)).not.toThrow();
    });
  });
});
