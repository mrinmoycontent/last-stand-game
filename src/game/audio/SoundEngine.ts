import { AUDIO_MUTE_STORAGE_KEY } from '../config/constants';

const AUDIO_SFX_STORAGE_KEY = 'last_stand_audio_sfx_v2';
const AUDIO_AMBIENCE_STORAGE_KEY = 'last_stand_audio_ambience_v2';
const AUDIO_MUSIC_STORAGE_KEY = 'last_stand_audio_music_v2';
const AUDIO_LEGACY_VOLUME_KEY = 'last_stand_audio_volume_v1';
const AUDIO_MUSIC_ENABLED_KEY = 'last_stand_audio_music_v1';

export interface AudioEnvironmentState {
  wave: number;
  hpRatio: number;
  eliteActive: boolean;
  bossPhase: 0 | 1 | 2;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private musicEnabled: boolean = true;
  private sfxVolume: number = 0.85;
  private ambienceVolume: number = 0.7;
  private musicVolume: number = 0.75;

  // Cooldown timestamps (seconds on AudioContext clock)
  private lastShootTime = 0;
  private lastXpTime = 0;
  private lastHitTime = 0;
  private lastTelegraphTime = 0;
  private lastHazardWarnTime = 0;
  private lastHazardFireTime = 0;
  private lastMachineryPulseMs = 0;
  private lastDistantSirenMs = 0;
  private lastLowHpPingMs = 0;

  // Dynamic environmental state
  private visibilitySuspended = false;
  private envState: AudioEnvironmentState = {
    wave: 1,
    hpRatio: 1,
    eliteActive: false,
    bossPhase: 0,
  };

  // Layered procedural ambient + reactor music nodes
  private droneActive = false;
  private musicGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private musicOscA: OscillatorNode | null = null;
  private musicOscB: OscillatorNode | null = null;
  private musicOscHarmonic: OscillatorNode | null = null;
  private musicHarmonicGain: GainNode | null = null;

  private ambienceGain: GainNode | null = null;
  private ambienceFilter: BiquadFilterNode | null = null;
  private ambienceNoiseNode: AudioBufferSourceNode | null = null;
  private ambienceLfo: OscillatorNode | null = null;
  private envTickerId: number | null = null;

  constructor() {
    try {
      this.muted = localStorage.getItem(AUDIO_MUTE_STORAGE_KEY) === 'true';

      const legacyVolRaw = localStorage.getItem(AUDIO_LEGACY_VOLUME_KEY);
      const legacyVol =
        legacyVolRaw !== null && !Number.isNaN(Number(legacyVolRaw))
          ? Math.max(0, Math.min(1, Number(legacyVolRaw)))
          : null;

      this.sfxVolume = this.readVolumeKey(AUDIO_SFX_STORAGE_KEY, legacyVol ?? 0.85);
      this.ambienceVolume = this.readVolumeKey(AUDIO_AMBIENCE_STORAGE_KEY, 0.7);
      this.musicVolume = this.readVolumeKey(AUDIO_MUSIC_STORAGE_KEY, legacyVol ?? 0.75);

      const savedMusic = localStorage.getItem(AUDIO_MUSIC_ENABLED_KEY);
      if (savedMusic !== null) {
        this.musicEnabled = savedMusic === 'true';
      }
    } catch {
      this.muted = false;
      this.musicEnabled = true;
    }
  }

  private readVolumeKey(key: string, fallback: number): number {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      const parsed = Number(raw);
      if (Number.isNaN(parsed)) return fallback;
      return Math.max(0, Math.min(1, parsed));
    } catch {
      return fallback;
    }
  }

  private ensureContext(ignoreMute = false): AudioContext | null {
    if (this.visibilitySuspended) return null;
    if (!ignoreMute && this.muted) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
      // Ignore storage errors
    }
    if (!nextMuted && !this.visibilitySuspended && this.ctx?.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    this.syncAmbientLayers();
  }

  /** Suspends/resumes audio on tab visibility or focus changes without altering user mute preference. */
  setVisibilitySuspended(suspended: boolean): void {
    if (this.visibilitySuspended === suspended) return;
    this.visibilitySuspended = suspended;

    if (suspended) {
      this.syncAmbientLayers();
      if (this.ctx && this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => {});
      }
      return;
    }

    if (this.ctx && this.ctx.state === 'suspended' && !this.muted) {
      void this.ctx.resume().catch(() => {});
    }
    this.syncAmbientLayers();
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
      localStorage.setItem(AUDIO_MUSIC_ENABLED_KEY, String(enabled));
    } catch {
      // Ignore storage errors
    }
    this.syncAmbientLayers();
  }

  getSfxVolume(): number {
    return this.sfxVolume;
  }

  setSfxVolume(nextVolume: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, nextVolume));
    try {
      localStorage.setItem(AUDIO_SFX_STORAGE_KEY, String(this.sfxVolume));
    } catch {
      // Ignore storage errors
    }
  }

  getAmbienceVolume(): number {
    return this.ambienceVolume;
  }

  setAmbienceVolume(nextVolume: number): void {
    this.ambienceVolume = Math.max(0, Math.min(1, nextVolume));
    try {
      localStorage.setItem(AUDIO_AMBIENCE_STORAGE_KEY, String(this.ambienceVolume));
    } catch {
      // Ignore storage errors
    }
    this.syncAmbientLayers();
  }

  getMusicVolume(): number {
    return this.musicVolume;
  }

  setMusicVolume(nextVolume: number): void {
    this.musicVolume = Math.max(0, Math.min(1, nextVolume));
    try {
      localStorage.setItem(AUDIO_MUSIC_STORAGE_KEY, String(this.musicVolume));
    } catch {
      // Ignore storage errors
    }
    this.syncAmbientLayers();
  }

  getVolume(): number {
    return this.sfxVolume;
  }

  setVolume(nextVolume: number): void {
    this.setSfxVolume(nextVolume);
  }

  setVolumes(volumes: { sfxVolume: number; ambienceVolume: number; musicVolume: number }): void {
    this.setSfxVolume(volumes.sfxVolume);
    this.setAmbienceVolume(volumes.ambienceVolume);
    this.setMusicVolume(volumes.musicVolume);
  }

  private scaleSfx(base: number): number {
    return Math.max(0.0001, base * this.sfxVolume);
  }

  private scaleAmbience(base: number): number {
    return Math.max(0.0001, base * this.ambienceVolume);
  }

  private scaleMusic(base: number): number {
    return Math.max(0.0001, base * this.musicVolume);
  }

  /** Activates or smoothly fades out dynamic environmental reactor layers during gameplay. */
  setAmbientActive(active: boolean): void {
    this.droneActive = active;
    if (active) {
      this.startEnvTicker();
    } else {
      this.stopEnvTicker();
    }
    this.syncAmbientLayers();
  }

  /** Updates reactor intensity, danger harmonic modulation, and threat cue scheduling. */
  updateEnvironmentState(next: AudioEnvironmentState): void {
    const waveChanged = next.wave !== this.envState.wave;
    const eliteChanged = next.eliteActive !== this.envState.eliteActive;
    const bossChanged = next.bossPhase !== this.envState.bossPhase;
    this.envState = next;

    if (waveChanged || eliteChanged || bossChanged) {
      this.syncAmbientLayers();
    }
  }

  private startEnvTicker(): void {
    if (typeof window === 'undefined' || this.envTickerId !== null) return;
    this.envTickerId = window.setInterval(() => {
      this.tickEnvironmentalEvents();
    }, 950);
  }

  private stopEnvTicker(): void {
    if (typeof window === 'undefined' || this.envTickerId === null) return;
    window.clearInterval(this.envTickerId);
    this.envTickerId = null;
  }

  private tickEnvironmentalEvents(): void {
    if (
      !this.droneActive ||
      this.muted ||
      this.visibilitySuspended ||
      !this.ctx ||
      this.ctx.state !== 'running'
    ) {
      return;
    }
    const nowMs = Date.now();

    // Subtle electrical relay snap / machinery pulse when ambience is audible
    if (this.ambienceVolume > 0.02) {
      const intervalMs = Math.max(2400, 5600 - this.envState.wave * 320);
      if (nowMs - this.lastMachineryPulseMs >= intervalMs) {
        this.lastMachineryPulseMs = nowMs;
        this.playElectricalCrackle();
      }

      // Distant facility klaxon when Elite or Boss active
      if (
        (this.envState.eliteActive || this.envState.bossPhase > 0) &&
        nowMs - this.lastDistantSirenMs >= (this.envState.bossPhase === 2 ? 5200 : 8800)
      ) {
        this.lastDistantSirenMs = nowMs;
        this.playDistantFacilityWarning(this.envState.bossPhase === 2);
      }
    }

    // Subtle low-hull pulse if player HP drops below 35%
    if (this.sfxVolume > 0.02 && this.envState.hpRatio > 0 && this.envState.hpRatio <= 0.35) {
      if (nowMs - this.lastLowHpPingMs >= 3200) {
        this.lastLowHpPingMs = nowMs;
        this.playLowHullPulse();
      }
    }
  }

  private ensureAudioLayers(ctx: AudioContext): void {
    // 1. Reactor Drone / Music layer
    if (!this.musicGain || !this.musicOscA || !this.musicOscB || !this.musicFilter) {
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

      const oscHarmonic = ctx.createOscillator();
      oscHarmonic.type = 'triangle';
      oscHarmonic.frequency.value = 110;

      const harmonicGain = ctx.createGain();
      harmonicGain.gain.value = 0.0001;

      oscA.connect(filter);
      oscB.connect(filter);
      oscHarmonic.connect(harmonicGain);
      harmonicGain.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      oscA.start();
      oscB.start();
      oscHarmonic.start();

      this.musicFilter = filter;
      this.musicGain = gain;
      this.musicOscA = oscA;
      this.musicOscB = oscB;
      this.musicOscHarmonic = oscHarmonic;
      this.musicHarmonicGain = harmonicGain;
    }

    // 2. Industrial Machinery / Turbine Airflow Ambience layer
    if (!this.ambienceGain || !this.ambienceNoiseNode || !this.ambienceFilter) {
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        // Filtered brown-like airflow noise
        output[i] = (lastOut + 0.03 * white) / 1.03;
        lastOut = output[i];
      }

      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;
      noiseSource.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 210;
      filter.Q.value = 1.6;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.16;

      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 55;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const gain = ctx.createGain();
      gain.gain.value = 0.0001;

      noiseSource.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      noiseSource.start();
      lfo.start();

      this.ambienceNoiseNode = noiseSource;
      this.ambienceFilter = filter;
      this.ambienceLfo = lfo;
      this.ambienceGain = gain;
    }
  }

  private syncAmbientLayers(): void {
    const canRun = this.droneActive && !this.muted && !this.visibilitySuspended;
    const playMusic = canRun && this.musicEnabled && this.musicVolume > 0.005;
    const playAmbience = canRun && this.ambienceVolume > 0.005;

    if (!playMusic && !playAmbience) {
      if (this.ctx) {
        try {
          this.musicGain?.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.2);
          this.ambienceGain?.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.2);
        } catch {
          // Ignore audio state errors
        }
      }
      return;
    }

    const ctx = this.ensureContext(true);
    if (!ctx) return;
    this.ensureAudioLayers(ctx);

    const waveFactor = Math.min(1, Math.max(0, (this.envState.wave - 1) / 7));
    const bossBoost = this.envState.bossPhase === 2 ? 1.45 : this.envState.bossPhase === 1 ? 1.22 : 1;
    const eliteBoost = this.envState.eliteActive ? 1.15 : 1;
    const now = ctx.currentTime;

    try {
      if (
        this.musicGain &&
        this.musicFilter &&
        this.musicOscA &&
        this.musicOscB &&
        this.musicHarmonicGain &&
        this.musicOscHarmonic
      ) {
        if (playMusic) {
          const baseMusic = 0.022 + waveFactor * 0.012;
          const targetMusic = this.scaleMusic(baseMusic * bossBoost);
          this.musicGain.gain.setTargetAtTime(targetMusic, now, 0.35);

          const filterCutoff = 110 + waveFactor * 95 + (this.envState.bossPhase > 0 ? 55 : 0);
          this.musicFilter.frequency.setTargetAtTime(filterCutoff, now, 0.45);

          const rootFreq = this.envState.bossPhase === 2 ? 52 : 46;
          this.musicOscA.frequency.setTargetAtTime(rootFreq, now, 0.45);
          this.musicOscB.frequency.setTargetAtTime(rootFreq * 1.5, now, 0.45);

          const harmonicLevel =
            this.envState.bossPhase > 0 ? 0.38 : this.envState.eliteActive ? 0.22 : waveFactor * 0.14;
          this.musicHarmonicGain.gain.setTargetAtTime(harmonicLevel, now, 0.4);
          this.musicOscHarmonic.frequency.setTargetAtTime(
            this.envState.bossPhase === 2 ? 138.6 : 110,
            now,
            0.4
          );
        } else {
          this.musicGain.gain.setTargetAtTime(0.0001, now, 0.25);
        }
      }

      if (this.ambienceGain && this.ambienceFilter && this.ambienceLfo) {
        if (playAmbience) {
          const targetAmbience = this.scaleAmbience((0.05 + waveFactor * 0.03) * eliteBoost * bossBoost);
          this.ambienceGain.gain.setTargetAtTime(targetAmbience, now, 0.35);
          this.ambienceFilter.frequency.setTargetAtTime(190 + waveFactor * 130, now, 0.45);
          this.ambienceLfo.frequency.setTargetAtTime(0.16 + waveFactor * 0.16, now, 0.45);
        } else {
          this.ambienceGain.gain.setTargetAtTime(0.0001, now, 0.25);
        }
      }
    } catch {
      // Ignore WebAudio transient state errors
    }
  }

  private playElectricalCrackle(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.ambienceVolume <= 0.01) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1400 + Math.random() * 900, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.055);

    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    filter.Q.value = 3.2;

    gain.gain.setValueAtTime(Math.max(0.0001, 0.014 * this.ambienceVolume), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  private playDistantFacilityWarning(urgent: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || this.ambienceVolume <= 0.01) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(urgent ? 310 : 240, now);
    osc.frequency.linearRampToValueAtTime(urgent ? 220 : 185, now + 0.32);

    filter.type = 'lowpass';
    filter.frequency.value = 520;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(Math.max(0.0001, 0.018 * this.ambienceVolume), now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  private playLowHullPulse(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.14);

    gain.gain.setValueAtTime(this.scaleSfx(0.028), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  unlock(): void {
    this.ensureContext();
    this.syncAmbientLayers();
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

    gain.gain.setValueAtTime(this.scaleSfx(0.055), now);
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

    gain.gain.setValueAtTime(this.scaleSfx(0.05), now);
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

    gain.gain.setValueAtTime(this.scaleSfx(heavy ? 0.08 : 0.05), now);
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

    gain.gain.setValueAtTime(this.scaleSfx(0.055), now);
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

    gain.gain.setValueAtTime(this.scaleSfx(0.11), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  /** Cooldown-gated telegraph cue for Rusher lock, Brute slam wind-up, or Boss volley wind-up. */
  playTelegraphWarning(kind: 'rusher' | 'brute' | 'warden'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastTelegraphTime < 0.36) return;
    this.lastTelegraphTime = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (kind === 'rusher') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(580, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.11);
      gain.gain.setValueAtTime(this.scaleSfx(0.042), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    } else if (kind === 'brute') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(185, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.2);
      gain.gain.setValueAtTime(this.scaleSfx(0.06), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.23);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(290, now);
      osc.frequency.exponentialRampToValueAtTime(440, now + 0.18);
      gain.gain.setValueAtTime(this.scaleSfx(0.055), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.21);
    }
  }

  /** Cooldown-gated warning sound when an arena hazard begins charging. */
  playHazardWarning(kind: 'reactor' | 'electric'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastHazardWarnTime < 0.7) return;
    this.lastHazardWarnTime = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === 'reactor' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(kind === 'reactor' ? 230 : 480, now);
    osc.frequency.exponentialRampToValueAtTime(kind === 'reactor' ? 360 : 690, now + 0.22);

    gain.gain.setValueAtTime(this.scaleSfx(0.05), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  /** Sound played when an environmental hazard triggers (cooldown-gated). */
  playHazardDischarge(kind: 'reactor' | 'electric'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastHazardFireTime < 0.35) return;
    this.lastHazardFireTime = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === 'reactor' ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(kind === 'reactor' ? 140 : 620, now);
    osc.frequency.exponentialRampToValueAtTime(kind === 'reactor' ? 48 : 180, now + 0.22);

    gain.gain.setValueAtTime(this.scaleSfx(0.07), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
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
      gain.gain.linearRampToValueAtTime(this.scaleSfx(elite ? 0.06 : 0.045), start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.19);
    });
  }

  playBossAlert(phase: 1 | 2): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = phase === 1 ? [146.83, 196.0, 293.66] : [196.0, 261.63, 196.0, 311.13];

    notes.forEach((freq, index) => {
      const start = now + index * 0.12;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(this.scaleSfx(0.07), start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.25);
    });
  }

  playBossDefeat(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [392.0, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, index) => {
      const start = now + index * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(this.scaleSfx(0.08), start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.35);
    });
  }

  playDiscovery(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [587.33, 783.99];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(this.scaleSfx(0.045), start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.15);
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
      gain.gain.linearRampToValueAtTime(this.scaleSfx(0.075), start + 0.015);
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

      gain.gain.setValueAtTime(this.scaleSfx(0.07), start);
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
      gain.gain.setValueAtTime(this.scaleSfx(0.08), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (kind === 'dash') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.14);
      gain.gain.setValueAtTime(this.scaleSfx(0.075), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.setValueAtTime(630, now + 0.07);
      gain.gain.setValueAtTime(this.scaleSfx(0.07), now);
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
      gain.gain.linearRampToValueAtTime(this.scaleSfx(0.065), start + 0.015);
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

    gain.gain.setValueAtTime(this.scaleSfx(0.045), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }
}

export const soundEngine = new SoundEngine();
