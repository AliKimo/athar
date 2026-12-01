import type { CrashCauseKey, GameSettings } from './types';

/**
 * Pure Web Audio API Procedural Sound-Effects Engine (SFX ONLY — zero background music).
 * All background music playback & sequencers have been completely removed while preserving
 * every responsive gameplay sound effect (footsteps, jump, high jump, landing, slide,
 * lane-switch, coins, moral pickups, superpowers, hoverboard, flight, collisions, warnings).
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private settings: GameSettings;
  private unlocked = false;

  constructor(settings: GameSettings) {
    this.settings = { ...settings };
  }

  public updateSettings(settings: GameSettings): void {
    this.settings = { ...settings };
    this.applyVolumes();
  }

  public markUserGesture(): void {
    this.ensureContext();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
        this.noiseBuffer = this.createNoiseBuffer(this.ctx);
        this.applyVolumes();
      } catch {
        return null;
      }
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 1.5);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const master = this.settings.muted ? 0 : this.settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, now, 0.03);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume, now, 0.03);
  }

  // Background music is completely disabled/removed — these remain clean no-ops for caller safety.
  public setMusicDucked(_ducked: boolean): void {
    // No background music active.
  }

  public startAmbient(): void {
    // Background music intentionally removed; SFX remain fully enabled.
  }

  public stopAmbient(): void {
    // Background music intentionally removed; nothing to stop.
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ): void {
    if (!this.unlocked || this.settings.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, endFreq),
        start + duration
      );
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + Math.min(0.015, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  private playNoise(
    duration: number,
    filterFreq: number,
    volume: number,
    filterType: BiquadFilterType = 'bandpass',
    delay = 0
  ): void {
    if (!this.unlocked || this.settings.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const start = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, start);
    filter.Q.value = 1.4;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(start);
    src.stop(start + duration + 0.02);
  }

  public playClick(): void {
    this.markUserGesture();
    this.playTone(620, 780, 0.055, 'triangle', 0.14);
  }

  public playFootstep(): void {
    this.playNoise(0.042, 420 + Math.random() * 140, 0.068, 'lowpass');
  }

  public playLaneSwitch(): void {
    this.playNoise(0.085, 1150, 0.09, 'bandpass');
    this.playTone(300, 460, 0.075, 'sine', 0.065);
  }

  public playJump(): void {
    this.playTone(215, 510, 0.14, 'triangle', 0.16);
    this.playNoise(0.075, 1250, 0.07, 'highpass');
  }

  public playHighJump(): void {
    this.playTone(250, 720, 0.19, 'triangle', 0.18);
    this.playTone(390, 960, 0.21, 'sine', 0.13, 0.03);
    this.playNoise(0.1, 1650, 0.07, 'highpass');
  }

  public playDoubleJump(): void {
    this.playTone(360, 780, 0.16, 'sine', 0.18);
    this.playTone(540, 980, 0.14, 'triangle', 0.1, 0.03);
  }

  public playLand(): void {
    this.playTone(135, 55, 0.095, 'sine', 0.16);
    this.playNoise(0.07, 360, 0.11, 'lowpass');
  }

  public playSlide(): void {
    this.playNoise(0.24, 920, 0.12, 'bandpass');
    this.playTone(250, 145, 0.18, 'sine', 0.06);
  }

  public playPositiveMoral(streak = 1): void {
    const boost = Math.min(streak, 12) * 16;
    this.playTone(523.25 + boost, 523.25 + boost, 0.13, 'triangle', 0.16, 0);
    this.playTone(659.25 + boost, 659.25 + boost, 0.14, 'triangle', 0.16, 0.05);
    this.playTone(783.99 + boost, 880 + boost, 0.22, 'sine', 0.15, 0.1);
  }

  public playQuadPoint(combo = 0): void {
    const pitch = Math.min(combo, 10) * 32;
    this.playTone(784 + pitch, 1046.5 + pitch, 0.085, 'sine', 0.11, 0);
    this.playTone(1174.66 + pitch, 1318.5 + pitch, 0.09, 'triangle', 0.07, 0.025);
  }

  public playNearMiss(): void {
    this.playNoise(0.07, 1700, 0.085, 'bandpass');
    this.playTone(640, 980, 0.11, 'triangle', 0.13, 0);
    this.playTone(980, 1240, 0.11, 'sine', 0.1, 0.04);
  }

  public playStreakCelebration(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, n * 1.01, 0.22, 'triangle', 0.16, i * 0.055);
    });
  }

  public playNegativeMoral(): void {
    this.playTone(250, 190, 0.18, 'triangle', 0.13, 0);
    this.playTone(195, 145, 0.2, 'sine', 0.11, 0.08);
  }

  public playPowerUp(): void {
    this.playTone(392, 587, 0.15, 'triangle', 0.16, 0);
    this.playTone(587, 880, 0.2, 'sine', 0.16, 0.07);
    this.playTone(880, 1174, 0.26, 'sine', 0.12, 0.14);
  }

  public playHoverboard(): void {
    this.playNoise(0.18, 1500, 0.12, 'bandpass');
    this.playTone(280, 560, 0.18, 'sine', 0.15, 0);
    this.playTone(560, 740, 0.18, 'triangle', 0.11, 0.06);
  }

  public playFlight(): void {
    this.playNoise(0.28, 1750, 0.11, 'bandpass');
    this.playTone(330, 660, 0.24, 'sine', 0.15, 0);
    this.playTone(495, 990, 0.28, 'triangle', 0.13, 0.07);
  }

  public playShieldBreak(): void {
    this.playNoise(0.22, 2200, 0.19, 'highpass');
    this.playTone(640, 210, 0.22, 'triangle', 0.16);
  }

  public playVehicleWarning(): void {
    this.playTone(520, 480, 0.08, 'triangle', 0.08, 0);
    this.playTone(520, 480, 0.08, 'triangle', 0.08, 0.12);
  }

  public playStumble(): void {
    this.playTone(170, 95, 0.14, 'triangle', 0.16);
    this.playNoise(0.12, 420, 0.14, 'lowpass');
  }

  /** Satisfying cloth/air tumble whoosh for forward roll (stronger punch on airborne dive-roll). */
  public playRoll(isDiveRoll = false): void {
    this.playNoise(
      isDiveRoll ? 0.24 : 0.18,
      isDiveRoll ? 720 : 960,
      isDiveRoll ? 0.17 : 0.13,
      'bandpass'
    );
    this.playTone(
      isDiveRoll ? 210 : 280,
      isDiveRoll ? 95 : 135,
      isDiveRoll ? 0.18 : 0.14,
      'triangle',
      isDiveRoll ? 0.16 : 0.11,
      0
    );
    this.playTone(190, 340, 0.12, 'sine', 0.08, 0.09);
  }

  /** Crisp upward spinning air whoosh when performing a 360° flip. */
  public playFlipWhoosh(isBackflip = false): void {
    this.playNoise(0.2, 1650, 0.11, 'bandpass');
    this.playTone(
      isBackflip ? 340 : 290,
      isBackflip ? 680 : 590,
      0.16,
      'sine',
      0.1,
      0
    );
  }

  /** Subtle athletic spring-up pop on roll exit or Roll->Jump Spring Jump. */
  public playSpringPop(isSpringJump = false): void {
    this.playTone(
      isSpringJump ? 360 : 300,
      isSpringJump ? 760 : 520,
      isSpringJump ? 0.14 : 0.1,
      'sine',
      isSpringJump ? 0.13 : 0.08,
      0
    );
    if (isSpringJump) {
      this.playTone(540, 920, 0.12, 'triangle', 0.09, 0.04);
    }
  }

  /** Light celebratory sparkle chime on completed flip/spin («أداء مميز»). */
  public playStuntSparkle(): void {
    this.playTone(784, 1175, 0.12, 'sine', 0.09, 0);
    this.playTone(1046, 1568, 0.14, 'triangle', 0.07, 0.055);
  }

  public playCollision(cause: CrashCauseKey = 'barrier'): void {
    if (cause === 'crate') {
      this.playNoise(0.24, 680, 0.22, 'bandpass');
      this.playTone(210, 82, 0.2, 'triangle', 0.2);
    } else if (cause === 'vehicle') {
      this.playNoise(0.3, 420, 0.26, 'lowpass');
      this.playTone(150, 52, 0.3, 'sawtooth', 0.22);
    } else if (cause === 'gap') {
      this.playTone(310, 95, 0.32, 'sine', 0.2);
    } else {
      this.playNoise(0.24, 340, 0.25, 'lowpass');
      this.playTone(145, 58, 0.26, 'sawtooth', 0.2);
    }
  }

  public playRevive(): void {
    this.playTone(440, 660, 0.18, 'sine', 0.16, 0);
    this.playTone(660, 880, 0.22, 'triangle', 0.16, 0.08);
    this.playTone(880, 1174, 0.26, 'sine', 0.14, 0.16);
  }

  public playCountdown(go = false): void {
    if (go) {
      this.playTone(587.33, 880, 0.22, 'triangle', 0.2);
    } else {
      this.playTone(440, 440, 0.11, 'sine', 0.14);
    }
  }

  public playAchievement(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, n, 0.22, 'triangle', 0.16, i * 0.075);
    });
  }

  public dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
