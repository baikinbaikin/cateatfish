import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// We need to mock the AudioContext before importing AudioManager
// since it's a singleton and uses `new AudioContext()` in init()

function createMockAudioContext() {
  const gainNodes: any[] = [];

  const mockGainNode = () => {
    const node = {
      gain: { value: 1, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() },
      connect: vi.fn(),
    };
    gainNodes.push(node);
    return node;
  };

  const ctx = {
    currentTime: 0,
    state: 'running' as AudioContextState,
    sampleRate: 44100,
    destination: { __dest: true },
    createOscillator: vi.fn(() => ({
      type: 'sine',
      frequency: { value: 440, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    })),
    createGain: vi.fn(mockGainNode),
    createBuffer: vi.fn((_ch: number, len: number, _sr: number) => ({
      getChannelData: vi.fn(() => new Float32Array(len)),
    })),
    createBufferSource: vi.fn(() => ({
      buffer: null,
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    })),
    resume: vi.fn(() => Promise.resolve()),
    close: vi.fn(() => Promise.resolve()),
  };

  return { ctx, gainNodes };
}

describe('AudioManager', () => {
  let AudioManager: any;
  let mockCtx: any;
  beforeEach(async () => {
    // Reset module for fresh singleton
    vi.resetModules();

    const mock = createMockAudioContext();
    mockCtx = mock.ctx;

    // Install global AudioContext mock
    (globalThis as any).AudioContext = vi.fn(() => mockCtx);

    // Mock GameState
    vi.doMock('../../data/GameState', () => ({
      GameState: {
        musicVolume: 0.8,
        sfxVolume: 1.0,
      },
    }));

    vi.doMock('../../data/SaveManager', () => ({
      saveGame: vi.fn(),
    }));

    const mod = await import('../AudioManager');
    AudioManager = mod.AudioManager;
  });

  afterEach(() => {
    AudioManager.destroy();
    delete (globalThis as any).AudioContext;
  });

  it('init creates AudioContext and gain nodes', () => {
    AudioManager.init();
    expect(AudioManager.available).toBe(true);
  });

  it('runs silent when AudioContext is unavailable', async () => {
    vi.resetModules();
    (globalThis as any).AudioContext = vi.fn(() => { throw new Error('not supported'); });

    vi.doMock('../../data/GameState', () => ({
      GameState: { musicVolume: 0.8, sfxVolume: 1.0 },
    }));
    vi.doMock('../../data/SaveManager', () => ({
      saveGame: vi.fn(),
    }));

    const mod = await import('../AudioManager');
    const AM = mod.AudioManager;

    AM.init();
    expect(AM.available).toBe(false);

    // Should not throw when calling methods
    expect(() => AM.playBGM('menu')).not.toThrow();
    expect(() => AM.playSFX('button_click')).not.toThrow();
    expect(() => AM.stopBGM()).not.toThrow();

    AM.destroy();
  });

  it('musicVolume getter/setter clamps to [0,1]', () => {
    AudioManager.init();
    AudioManager.musicVolume = 1.5;
    expect(AudioManager.musicVolume).toBe(1);

    AudioManager.musicVolume = -0.5;
    expect(AudioManager.musicVolume).toBe(0);

    AudioManager.musicVolume = 0.6;
    expect(AudioManager.musicVolume).toBeCloseTo(0.6);
  });

  it('sfxVolume getter/setter clamps to [0,1]', () => {
    AudioManager.init();
    AudioManager.sfxVolume = 2.0;
    expect(AudioManager.sfxVolume).toBe(1);

    AudioManager.sfxVolume = -1;
    expect(AudioManager.sfxVolume).toBe(0);
  });

  it('toggleMusic mutes and restores', () => {
    AudioManager.init();
    expect(AudioManager.isMusicMuted).toBe(false);

    AudioManager.toggleMusic();
    expect(AudioManager.isMusicMuted).toBe(true);
    expect(AudioManager.musicVolume).toBe(0);

    AudioManager.toggleMusic();
    expect(AudioManager.isMusicMuted).toBe(false);
    expect(AudioManager.musicVolume).toBeCloseTo(0.8);
  });

  it('toggleSfx mutes and restores', () => {
    AudioManager.init();
    expect(AudioManager.isSfxMuted).toBe(false);

    AudioManager.toggleSfx();
    expect(AudioManager.isSfxMuted).toBe(true);
    expect(AudioManager.sfxVolume).toBe(0);

    AudioManager.toggleSfx();
    expect(AudioManager.isSfxMuted).toBe(false);
    expect(AudioManager.sfxVolume).toBeCloseTo(1.0);
  });

  it('playBGM same track does not restart', () => {
    AudioManager.init();
    AudioManager.playBGM('menu');

    const callCount = mockCtx.createOscillator.mock.calls.length;
    AudioManager.playBGM('menu');
    // Should not have created more oscillators
    expect(mockCtx.createOscillator.mock.calls.length).toBe(callCount);
  });

  it('playBGM different track stops previous', () => {
    AudioManager.init();
    AudioManager.playBGM('menu');

    const firstCallCount = mockCtx.createOscillator.mock.calls.length;
    AudioManager.playBGM('battle');
    // Should have created new oscillators
    expect(mockCtx.createOscillator.mock.calls.length).toBeGreaterThan(firstCallCount);
  });

  it('stopBGM clears currentBgm', () => {
    AudioManager.init();
    AudioManager.playBGM('menu');
    AudioManager.stopBGM();
    // Calling playBGM again should work (not be blocked by "same track" check)
    const callsBefore = mockCtx.createOscillator.mock.calls.length;
    AudioManager.playBGM('menu');
    expect(mockCtx.createOscillator.mock.calls.length).toBeGreaterThan(callsBefore);
  });

  it('playSFX does not throw for all SFX names', () => {
    AudioManager.init();
    const names = ['tile_swap', 'tile_match', 'combo_hit', 'hero_attack',
      'enemy_hit', 'enemy_defeat', 'button_click', 'timer_warning'] as const;
    for (const name of names) {
      expect(() => AudioManager.playSFX(name)).not.toThrow();
    }
  });

  it('playSFX skips when sfxVolume is 0', () => {
    AudioManager.init();
    AudioManager.sfxVolume = 0;
    const callsBefore = mockCtx.createOscillator.mock.calls.length;
    AudioManager.playSFX('button_click');
    expect(mockCtx.createOscillator.mock.calls.length).toBe(callsBefore);
  });

  it('unlock calls ctx.resume', () => {
    AudioManager.init();
    mockCtx.state = 'suspended';
    AudioManager.unlock();
    expect(mockCtx.resume).toHaveBeenCalled();
  });

  it('destroy cleans up context', () => {
    AudioManager.init();
    AudioManager.playBGM('menu');
    AudioManager.destroy();
    expect(AudioManager.available).toBe(false);
    expect(mockCtx.close).toHaveBeenCalled();
  });
});
