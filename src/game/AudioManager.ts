import type { CrashCauseKey, GameSettings } from './types';

/**
 * Calm, uplifting, wordless procedural audio & realistic Foley engine.
 * - Soft warm low-pass filtering ensures zero harsh or piercing frequencies.
 * - Wordless instrumental background loop (gentle pentatonic plucked notes + soft frame drum pulse)
 *   that automatically ducks when a Values Question modal opens.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private sfxWarmFilter: BiquadFilterNode | null = null;
  private musicGain: GainNode | null = null;
  private musicDuckGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private ambientNodes: AudioNode[] = [];
  private musicTimer: number | null = null;
  private musicStep = 0;
  private ambientRunning = false;
  private musicDucked = false;
  private hasUserGesture = false;
  private pendingAmbient = false;
  private settings: GameSettings;

  // Uplifting warm D-major / pentatonic instrumental motif (Hz) — calm & wordless
  private static readonly MELODY_NOTES = [
    293.66, // D4
    329.63, // E4
    369.99, // F#4
    440.0,  // A4
    493.88, // B4
    440.0,  // A4
    369.99, // F#4
    329.63, // E4
    293.66, // D4
    369.99, // F#4
    440.0,  // A4
    587.33, // D5
    493.88, // B4
    440.0,  // A4
    369.99, // F#4
    329.63, // E4
  ];

  private static readonly BASS_NOTES = [
    146.83, // D3
    146.83,
    110.0,  // A2
    110.0,
    123.47, // B2
    123.47,
    146.83, // D3
    110.0,  // A2
  ];

  constructor(settings: GameSettings) {
    this.settings = { ...settings };
  }

  public markUserGesture(): void {
    this.hasUserGesture = true;
    this.unlock();
    if (this.pendingAmbient && !this.ambientRunning) {
      this.pendingAmbient = false;
      this.startAmbient();
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined' || !this.hasUserGesture) return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.musicDuckGain = this.ctx.createGain();
      this.musicDuckGain.gain.value = this.musicDucked ? 0.2 : 1.0;

      // Warm global low-pass softener for SFX
      this.sfxWarmFilter = this.ctx.createBiquadFilter();
      this.sfxWarmFilter.type = 'lowpass';
      this.sfxWarmFilter.frequency.value = 1950;
      this.sfxWarmFilter.Q.value = 0.65;

      // Warm low-pass softener for instrumental background music
      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 1280;
      this.musicFilter.Q.value = 0.55;

      this.sfxGain.connect(this.sfxWarmFilter);
      this.sfxWarmFilter.connect(this.masterGain);

      this.musicGain.connect(this.musicDuckGain);
      this.musicDuckGain.connect(this.musicFilter);
      this.musicFilter.connect(this.masterGain);

      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public updateSettings(settings: GameSettings): void {
    this.settings = { ...settings };
    this.applyVolumes();
  }

  public setMusicDucked(ducked: boolean): void {
    this.musicDucked = ducked;
    if (!this.ctx || !this.musicDuckGain) return;
    const now = this.ctx.currentTime;
    this.musicDuckGain.gain.setTargetAtTime(ducked ? 0.2 : 1.0, now, 0.16);
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.musicGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const master = this.settings.muted ? 0 : this.settings.masterVolume * 0.68;
    this.masterGain.gain.setTargetAtTime(master, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume * 0.65, now, 0.05);
    this.musicGain.gain.setTargetAtTime(
      this.settings.musicVolume * 0.42,
      now,
      0.08
    );
  }

  public startAmbient(): void {
    if (!this.hasUserGesture) {
      this.pendingAmbient = true;
      return;
    }
    this.unlock();
    if (!this.ctx || !this.musicGain || this.ambientRunning) return;
    this.ambientRunning = true;

    // 1. Whisper-soft outdoor breeze bed
    const bufferSize = this.ctx.sampleRate * 3;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.03 * white) / 1.03;
      data[i] = lastOut * 1.25;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 195;
    filter.Q.value = 0.5;

    const breezeGain = this.ctx.createGain();
    breezeGain.gain.value = 0.06;

    noise.connect(filter);
    filter.connect(breezeGain);
    breezeGain.connect(this.musicGain);
    noise.start();

    this.ambientNodes = [noise, filter, breezeGain];

    // 2. Calm, uplifting, wordless instrumental step sequencer (~112 BPM eighth-pulse = 268ms)
    this.musicStep = 0;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
    }
    this.musicTimer = window.setInterval(() => {
      this.scheduleMusicStep();
    }, 268);
  }

  private scheduleMusicStep(): void {
    if (
      !this.ctx ||
      !this.musicGain ||
      !this.ambientRunning ||
      this.settings.muted ||
      this.settings.musicVolume <= 0.01 ||
      this.ctx.state !== 'running'
    ) {
      return;
    }

    const now = this.ctx.currentTime + 0.02;
    const step = this.musicStep++;

    // Gentle plucked melody on alternating steps for airy breathing room
    if (step % 2 === 0 || step % 8 === 5) {
      const noteFreq =
        AudioManager.MELODY_NOTES[step % AudioManager.MELODY_NOTES.length];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(noteFreq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.52);
    }

    // Warm resonant low-register harmonic pad every 4 steps
    if (step % 4 === 0) {
      const bassFreq =
        AudioManager.BASS_NOTES[
          Math.floor(step / 4) % AudioManager.BASS_NOTES.length
        ];
      const bassOsc = this.ctx.createOscillator();
      const bassGain = this.ctx.createGain();
      bassOsc.type = 'sine';
      bassOsc.frequency.setValueAtTime(bassFreq, now);
      bassGain.gain.setValueAtTime(0.0001, now);
      bassGain.gain.linearRampToValueAtTime(0.07, now + 0.09);
      bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.98);
      bassOsc.connect(bassGain);
      bassGain.connect(this.musicGain);
      bassOsc.start(now);
      bassOsc.stop(now + 1.02);
    }

    // Subtle soft frame-drum / daf-like pulse for forward runner momentum
    if (step % 4 === 0 || step % 4 === 2) {
      const drumOsc = this.ctx.createOscillator();
      const drumGain = this.ctx.createGain();
      drumOsc.type = 'sine';
      const isDownbeat = step % 4 === 0;
      drumOsc.frequency.setValueAtTime(isDownbeat ? 112 : 168, now);
      drumOsc.frequency.exponentialRampToValueAtTime(
        isDownbeat ? 56 : 96,
        now + 0.11
      );
      drumGain.gain.setValueAtTime(0.0001, now);
      drumGain.gain.linearRampToValueAtTime(
        isDownbeat ? 0.068 : 0.032,
        now + 0.012
      );
      drumGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      drumOsc.connect(drumGain);
      drumGain.connect(this.musicGain);
      drumOsc.start(now);
      drumOsc.stop(now + 0.16);
    }
  }

  public stopAmbient(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    for (const node of this.ambientNodes) {
      try {
        if (
          'stop' in node &&
          typeof (node as AudioBufferSourceNode).stop === 'function'
        ) {
          (node as AudioBufferSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already stopped nodes
      }
    }
    this.ambientNodes = [];
    this.ambientRunning = false;
  }

  /**
   * Soft sine-only organic pulse (no harsh sawtooth/square waveforms).
   */
  private playSoftPulse(
    freq: number,
    endFreq: number,
    duration: number,
    volume: number,
    delay = 0,
    type: OscillatorType = 'sine'
  ): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(30, endFreq),
        now + duration
      );
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.016);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  /**
   * Soft air / cloth / asphalt friction Foley burst.
   */
  private playAirFoley(
    duration: number,
    filterFreq: number,
    volume: number,
    filterType: BiquadFilterType = 'bandpass',
    q = 0.9
  ): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.max(64, Math.floor(this.ctx.sampleRate * duration));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      ch[i] = (Math.random() * 2 - 1) * env;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = filterFreq;
    filter.Q.value = q;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + duration * 0.2);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
  }

  public playFootstep(): void {
    const jitter = 0.92 + Math.random() * 0.16;
    this.playAirFoley(0.042, 340 * jitter, 0.075, 'lowpass', 0.7);
    this.playSoftPulse(78 * jitter, 46, 0.045, 0.045);
  }

  public playLaneSwitch(): void {
    const jitter = 0.95 + Math.random() * 0.1;
    this.playAirFoley(0.085, 640 * jitter, 0.09, 'bandpass', 0.85);
  }

  public playJump(): void {
    this.playAirFoley(0.11, 560, 0.1, 'bandpass', 0.85);
    this.playSoftPulse(145, 250, 0.095, 0.06);
  }

  public playHighJump(): void {
    this.playAirFoley(0.16, 760, 0.11, 'bandpass', 0.9);
    this.playSoftPulse(195, 420, 0.17, 0.08, 0, 'triangle');
    this.playSoftPulse(310, 520, 0.14, 0.05, 0.04, 'sine');
  }

  public playQuadPoint(combo = 0): void {
    const steps = [523.25, 587.33, 659.25, 739.99, 783.99, 880.0];
    const baseFreq = steps[combo % steps.length];
    this.playSoftPulse(baseFreq, baseFreq * 1.06, 0.095, 0.062, 0, 'triangle');
    this.playSoftPulse(baseFreq * 1.5, baseFreq * 1.52, 0.075, 0.028, 0.02, 'sine');
  }

  public playLand(): void {
    this.playSoftPulse(95, 48, 0.085, 0.095);
    this.playAirFoley(0.075, 280, 0.095, 'lowpass', 0.7);
  }

  public playSlide(): void {
    this.playAirFoley(0.24, 480, 0.115, 'bandpass', 0.75);
    this.playSoftPulse(135, 80, 0.14, 0.045);
  }

  public playSideGraze(): void {
    this.playAirFoley(0.09, 320, 0.07, 'lowpass', 0.6);
    this.playSoftPulse(105, 72, 0.06, 0.04);
  }

  public playStumble(): void {
    this.playSoftPulse(125, 62, 0.16, 0.12);
    this.playAirFoley(0.14, 380, 0.11, 'lowpass', 0.7);
  }

  public playVehicleWarning(): void {
    this.playSoftPulse(220, 206, 0.14, 0.07, 0);
    this.playSoftPulse(220, 204, 0.14, 0.06, 0.18);
  }

  public playHoverboard(): void {
    this.playAirFoley(0.18, 860, 0.11, 'bandpass', 1.0);
    this.playSoftPulse(220, 380, 0.15, 0.075);
  }

  public playFlight(): void {
    this.playAirFoley(0.32, 680, 0.12, 'bandpass', 0.85);
    this.playSoftPulse(180, 360, 0.24, 0.08);
  }

  public playStreakCelebration(): void {
    this.playSoftPulse(440, 493.88, 0.13, 0.085, 0, 'triangle');
    this.playSoftPulse(587.33, 659.25, 0.19, 0.085, 0.075, 'triangle');
    this.playAirFoley(0.12, 1150, 0.045, 'bandpass', 1.2);
  }

  public playPositiveMoral(streak: number): void {
    const pitch = 420 * Math.min(1.28, 1 + streak * 0.032);
    this.playSoftPulse(pitch, pitch * 1.12, 0.15, 0.095, 0, 'triangle');
    this.playSoftPulse(pitch * 1.25, pitch * 1.32, 0.16, 0.055, 0.055, 'sine');
    this.playAirFoley(0.06, 1020, 0.04, 'bandpass', 1.3);
  }

  public playNegativeMoral(): void {
    // Calm cautionary muted wooden tap (non-harsh)
    this.playSoftPulse(170, 124, 0.15, 0.08, 0);
    this.playAirFoley(0.1, 250, 0.06, 'lowpass', 0.7);
  }

  public playPowerUp(): void {
    this.playAirFoley(0.22, 740, 0.11, 'bandpass', 0.9);
    this.playSoftPulse(260, 440, 0.18, 0.08, 0, 'triangle');
  }

  public playShieldBreak(): void {
    this.playAirFoley(0.16, 820, 0.11, 'bandpass', 0.8);
    this.playSoftPulse(260, 120, 0.16, 0.08);
  }

  public playCollision(cause: CrashCauseKey = 'barrier'): void {
    if (cause === 'crate') {
      // Crisp wooden crate crack + hollow thump
      this.playSoftPulse(165, 68, 0.18, 0.15, 0, 'triangle');
      this.playAirFoley(0.15, 760, 0.16, 'bandpass', 1.1);
    } else if (cause === 'vehicle') {
      // Heavy damped metallic vehicle thud
      this.playSoftPulse(92, 34, 0.28, 0.19);
      this.playSoftPulse(220, 118, 0.16, 0.08, 0.01, 'triangle');
      this.playAirFoley(0.22, 320, 0.17, 'lowpass', 0.6);
    } else if (cause === 'overhead') {
      // Hollow metallic overhead beam knock
      this.playSoftPulse(195, 84, 0.2, 0.15, 0, 'triangle');
      this.playAirFoley(0.16, 540, 0.14, 'bandpass', 0.9);
    } else {
      // Solid concrete barrier / road impact
      this.playSoftPulse(118, 38, 0.24, 0.17);
      this.playAirFoley(0.2, 260, 0.16, 'lowpass', 0.65);
    }
  }

  public playRevive(): void {
    // Warm, uplifting 3-note rising chime when reviving
    this.playSoftPulse(369.99, 369.99, 0.16, 0.08, 0, 'triangle');
    this.playSoftPulse(440.0, 440.0, 0.18, 0.085, 0.08, 'triangle');
    this.playSoftPulse(587.33, 610.0, 0.26, 0.09, 0.16, 'triangle');
  }

  public playCountdown(isGo: boolean): void {
    if (isGo) {
      this.playAirFoley(0.14, 720, 0.09, 'bandpass', 0.9);
      this.playSoftPulse(330, 440, 0.16, 0.085, 0, 'triangle');
    } else {
      this.playSoftPulse(280, 270, 0.09, 0.065);
    }
  }

  public playAchievement(): void {
    this.playSoftPulse(440, 460, 0.14, 0.075, 0, 'triangle');
    this.playSoftPulse(587.33, 600, 0.2, 0.075, 0.085, 'triangle');
  }

  public playClick(): void {
    this.markUserGesture();
    this.playSoftPulse(340, 260, 0.035, 0.045);
  }

  public dispose(): void {
    this.stopAmbient();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
