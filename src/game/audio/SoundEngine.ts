import { AUDIO_MUTE_STORAGE_KEY } from '../config/constants';

const AUDIO_VOLUME_STORAGE_KEY = 'last_stand_audio_volume_v1';
const AUDIO_MUSIC_STORAGE_KEY = 'last_stand_audio_music_v1';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private musicEnabled: boolean = true;
  private volume: number = 0.85;
  private lastShootTime = 0;
  private lastXpTime = 0;
  private lastHitTime = 0;

  // Procedural ambient industrial reactor drone nodes
  private droneGain: GainNode | null = null;
  private droneOscA: OscillatorNode | null = null;
  private droneOscB: OscillatorNode | null = null;
  private droneActive = false;

  constructor() {
    try {
      const saved = localStorage.getItem(AUDIO_MUTE_STORAGE_KEY);
      this.muted = saved === 'true';
      const savedVol = localStorage.getItem(AUDIO_VOLUME_STORAGE_KEY);
      if (savedVol !== null) {
        const parsed = Number(savedVol);
        if (!Number.isNaN(parsed)) {
          this.volume = Math.max(0, Math.min(1, parsed));
        }
      }
      const savedMusic = localStorage.getItem(AUDIO_MUSIC_STORAGE_KEY);
      if (savedMusic !== null) {
        this.musicEnabled = savedMusic === 'true';
      }
    } catch {
      this.muted = false;
      this.musicEnabled = true;
    }
  }

  private ensureContext(ignoreMute = false): AudioContext | null {
    if (!ignoreMute && this.muted) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(nextMuted: boolean): void {
    this.muted = nextMuted;
    try {
      localStorage.setItem(AUDIO_MUTE_STORAGE_KEY, String(nextMuted));
    } catch {
      // Ignore storage errors in restricted environments
    }
    this.syncAmbientDrone();
  }

  toggleMuted(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.playUiClick();
    }
    return this.muted;
  }

  isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    try {
      localStorage.setItem(AUDIO_MUSIC_STORAGE_KEY, String(enabled));
    } catch {
      // Ignore storage errors
    }
    this.syncAmbientDrone();
  }

  getVolume(): number {
    return this.volume;
  }

  setVolume(nextVolume: number): void {
    this.volume = Math.max(0, Math.min(1, nextVolume));
    try {
      localStorage.setItem(AUDIO_VOLUME_STORAGE_KEY, String(this.volume));
    } catch {
      // Ignore storage errors
    }
    this.syncAmbientDrone();
  }

  private scaleGain(base: number): number {
    return Math.max(0.0001, base * this.volume);
  }

  /** Starts or updates the subtle low-frequency industrial reactor hum during active play. */
  setAmbientActive(active: boolean): void {
    this.droneActive = active;
    this.syncAmbientDrone();
  }

  private syncAmbientDrone(): void {
    const shouldPlay = this.droneActive && this.musicEnabled && !this.muted && this.volume > 0;
    if (!shouldPlay) {
      if (this.droneGain && this.ctx) {
        try {
          this.droneGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.15);
        } catch {
          // Ignore audio state errors
        }
      }
      return;
    }

    const ctx = this.ensureContext(true);
    if (!ctx) return;

    if (!this.droneGain || !this.droneOscA || !this.droneOscB) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 115;

      const gain = ctx.createGain();
      gain.gain.value = 0.0001;

      const oscA = ctx.createOscillator();
      oscA.type = 'sawtooth';
      oscA.frequency.value = 46;

      const oscB = ctx.createOscillator();
      oscB.type = 'triangle';
      oscB.frequency.value = 69.2;

      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      oscA.start();
      oscB.start();

      this.droneGain = gain;
      this.droneOscA = oscA;
      this.droneOscB = oscB;
    }

    try {
      this.droneGain.gain.setTargetAtTime(this.scaleGain(0.024), ctx.currentTime, 0.25);
    } catch {
      // Ignore audio state errors
    }
  }

  unlock(): void {
    this.ensureContext();
    this.syncAmbientDrone();
  }

  playShoot(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastShootTime < 0.055) return;
    this.lastShootTime = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.065);

    gain.gain.setValueAtTime(this.scaleGain(0.055), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playEnemyHit(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastHitTime < 0.04) return;
    this.lastHitTime = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.05);

    gain.gain.setValueAtTime(this.scaleGain(0.05), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  playEnemyDestroy(heavy = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = heavy ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(heavy ? 165 : 290, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + (heavy ? 0.16 : 0.1));

    gain.gain.setValueAtTime(this.scaleGain(heavy ? 0.08 : 0.05), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.16 : 0.1));

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (heavy ? 0.17 : 0.11));
  }

  playXpPickup(large = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastXpTime < 0.035) return;
    this.lastXpTime = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const baseFreq = large ? 880 : 680 + Math.random() * 140;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.38, now + 0.08);

    gain.gain.setValueAtTime(this.scaleGain(0.055), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  playPlayerDamage(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.2);

    gain.gain.setValueAtTime(this.scaleGain(0.11), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  playWaveAlert(elite = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = elite ? [220, 293.66, 220] : [261.63, 329.63];

    notes.forEach((freq, index) => {
      const start = now + index * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = elite ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(this.scaleGain(elite ? 0.06 : 0.045), start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.19);
    });
  }

  playLevelUp(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((freq, index) => {
      const start = now + index * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(this.scaleGain(0.075), start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.29);
    });
  }

  playGameOver(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [329.63, 277.18, 220.0, 146.83];

    notes.forEach((freq, index) => {
      const start = now + index * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(this.scaleGain(0.07), start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.26);
    });
  }

  playAbility(kind: 'shield' | 'dash' | 'drone'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (kind === 'shield') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(560, now + 0.18);
      gain.gain.setValueAtTime(this.scaleGain(0.08), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (kind === 'dash') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.14);
      gain.gain.setValueAtTime(this.scaleGain(0.075), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.setValueAtTime(630, now + 0.07);
      gain.gain.setValueAtTime(this.scaleGain(0.07), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.21);
    }
  }

  playAchievementUnlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(this.scaleGain(0.065), start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.26);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.27);
    });
  }

  playUiClick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.045);

    gain.gain.setValueAtTime(this.scaleGain(0.045), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }
}

export const soundEngine = new SoundEngine();
