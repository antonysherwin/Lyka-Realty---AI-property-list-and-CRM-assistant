/**
 * TelephonyAudioService - Generates authentic telephone sound effects using Web Audio API
 * Provides ringing, DTMF dialing tones, connected chimes, and hangup sounds.
 */

export class TelephonyAudioService {
  private static instance: TelephonyAudioService | null = null;
  private audioCtx: AudioContext | null = null;
  private ringOsc1: OscillatorNode | null = null;
  private ringOsc2: OscillatorNode | null = null;
  private ringGain: GainNode | null = null;
  private ringInterval: NodeJS.Timeout | null = null;

  private constructor() {}

  public static getInstance(): TelephonyAudioService {
    if (!TelephonyAudioService.instance) {
      TelephonyAudioService.instance = new TelephonyAudioService();
    }
    return TelephonyAudioService.instance;
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return null;

    if (!this.audioCtx || this.audioCtx.state === 'closed') {
      this.audioCtx = new AudioContextClass();
    } else if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  /**
   * Play short DTMF dial tone beep
   */
  public playDialTone(freq1 = 770, freq2 = 1336, durationMs = 120): void {
    const ctx = this.getAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq1, now);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq2, now);

      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durationMs / 1000);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + durationMs / 1000);
      osc2.stop(now + durationMs / 1000);
    } catch (e) {
      console.warn('Audio tone error:', e);
    }
  }

  /**
   * Start realistic telephone ring-back tone (440Hz + 480Hz)
   */
  public startRinging(): void {
    this.stopRinging();
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const playBurst = () => {
      try {
        if (!this.audioCtx || this.audioCtx.state === 'closed') return;
        const now = this.audioCtx.currentTime;

        const osc1 = this.audioCtx.createOscillator();
        const osc2 = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();

        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(440, now);
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(480, now);

        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.09, now + 0.05);
        gain.gain.setValueAtTime(0.09, now + 1.2);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(this.audioCtx.destination);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 1.4);
        osc2.stop(now + 1.4);
      } catch (e) {
        console.warn('Ringing error:', e);
      }
    };

    playBurst();
    this.ringInterval = setInterval(playBurst, 2800);
  }

  public stopRinging(): void {
    if (this.ringInterval) {
      clearInterval(this.ringInterval);
      this.ringInterval = null;
    }
    if (this.ringOsc1) {
      try {
        this.ringOsc1.stop();
      } catch {}
      this.ringOsc1 = null;
    }
    if (this.ringOsc2) {
      try {
        this.ringOsc2.stop();
      } catch {}
      this.ringOsc2 = null;
    }
  }

  /**
   * Play telephone pickup / connection sound
   */
  public playConnectedChime(): void {
    this.stopRinging();
    const ctx = this.getAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now); // D5
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.15); // A5

      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.25);
    } catch {}
  }

  /**
   * Play call ended busy tone
   */
  public playCallEndedTone(): void {
    this.stopRinging();
    const ctx = this.getAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      for (let i = 0; i < 3; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + i * 0.25;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(425, start);

        gain.gain.setValueAtTime(0.08, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(start);
        osc.stop(start + 0.18);
      }
    } catch {}
  }
}

export const telephonyAudio = TelephonyAudioService.getInstance();
