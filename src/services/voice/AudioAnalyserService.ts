/**
 * AudioAnalyserService - Manages real microphone access, Web Audio API context,
 * automatic noise floor calibration, robust Voice Activity Detection (VAD),
 * application-level audio gating, and sustained speech interruption confirmation.
 */

import { AudioOutputMode, MicGateState, MicSensitivity } from '../../types';

export interface VADMetrics {
  ambientNoiseFloorDb: number;
  currentDecibels: number;
  currentLevelNormalized: number;
  speechThresholdDb: number;
  interruptThresholdDb: number;
  gateState: MicGateState;
  vadSpeechDetected: boolean;
  potentialSpeechActive: boolean;
  interruptionConfidencePct: number;
  audioMode: AudioOutputMode;
  sensitivity: MicSensitivity;
}

export class AudioAnalyserService {
  private static instance: AudioAnalyserService | null = null;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private mediaStream: MediaStream | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private animFrameId: number | null = null;

  // Audio Mode & Sensitivity Configuration
  private audioMode: AudioOutputMode = 'speaker';
  private sensitivity: MicSensitivity = 'auto';

  // Calibration & Dynamic Thresholds (in Decibels: -90dB to 0dB)
  private ambientNoiseFloorDb: number = -55;
  private currentDecibels: number = -90;
  private currentLevelNormalized: number = 0; // 0 - 100
  private speechThresholdDb: number = -48;
  private interruptThresholdDb: number = -36;

  // Gate & State Machine
  private gateState: MicGateState = 'MIC_OPEN';
  private postTtsCooldownTimer: NodeJS.Timeout | null = null;
  private postTtsCooldownMs: number = 350; // Configurable 250-500ms

  // Sustained Speech & Interruption Validation Window
  private potentialSpeechStartTime: number = 0;
  private minimumSpeechDurationMs: number = 280; // 250-350ms sustained speech required
  private isInterruptionConfirmed: boolean = false;
  private interruptionConfidencePct: number = 0;

  // Normal Speech Activity & Silence Debounce
  private isSpeechActive: boolean = false;
  private speechSilenceTimer: NodeJS.Timeout | null = null;
  private readonly silenceDurationMs: number = 700; // 700ms silence before speech ends

  // Event Listeners
  private levelListeners: Set<(metrics: VADMetrics) => void> = new Set();
  private levelChangeListeners: Set<(level: number) => void> = new Set();
  private speechStartListeners: Set<() => void> = new Set();
  private speechEndListeners: Set<() => void> = new Set();
  private potentialSpeechListeners: Set<(isPotential: boolean) => void> = new Set();
  private interruptionConfirmedListeners: Set<(data: { decibels: number; durationMs: number }) => void> = new Set();

  private constructor() {
    this.recalculateThresholds();
  }

  public static getInstance(): AudioAnalyserService {
    if (!AudioAnalyserService.instance) {
      AudioAnalyserService.instance = new AudioAnalyserService();
    }
    return AudioAnalyserService.instance;
  }

  public isSupported(): boolean {
    return (
      typeof navigator !== 'undefined' &&
      !!navigator.mediaDevices &&
      !!navigator.mediaDevices.getUserMedia
    );
  }

  public setAudioMode(mode: AudioOutputMode) {
    this.audioMode = mode;
    this.recalculateThresholds();
  }

  public setSensitivity(sensitivity: MicSensitivity) {
    this.sensitivity = sensitivity;
    this.recalculateThresholds();
  }

  public setPostTtsCooldownMs(ms: number) {
    this.postTtsCooldownMs = Math.max(250, Math.min(800, ms));
  }

  /**
   * Recalculates speech and interruption thresholds based on ambient noise floor,
   * audio mode (speaker vs headphones), and sensitivity.
   */
  private recalculateThresholds() {
    let speechDelta = 7;
    let interruptDelta = 16;

    switch (this.sensitivity) {
      case 'low':
        speechDelta = 11;
        interruptDelta = 22;
        break;
      case 'medium':
        speechDelta = 7;
        interruptDelta = 16;
        break;
      case 'high':
        speechDelta = 4;
        interruptDelta = 12;
        break;
      case 'auto':
      default:
        // Dynamically scale based on room loudness
        if (this.ambientNoiseFloorDb > -44) {
          // Louder environment
          speechDelta = 6;
          interruptDelta = 14;
        } else {
          // Quiet / normal room
          speechDelta = 7;
          interruptDelta = 16;
        }
        break;
    }

    // In speaker mode, add margin against loudspeaker leakage during AI speech
    if (this.audioMode === 'speaker') {
      interruptDelta += 5;
    }

    this.speechThresholdDb = Math.min(-20, Math.max(-65, this.ambientNoiseFloorDb + speechDelta));
    this.interruptThresholdDb = Math.min(-12, Math.max(-50, this.ambientNoiseFloorDb + interruptDelta));
  }

  /**
   * Application-Level Audio Gate
   */
  public setGateState(state: MicGateState) {
    if (this.postTtsCooldownTimer) {
      clearTimeout(this.postTtsCooldownTimer);
      this.postTtsCooldownTimer = null;
    }

    this.gateState = state;
    this.potentialSpeechStartTime = 0;
    this.isInterruptionConfirmed = false;
    this.interruptionConfidencePct = 0;

    this.notifyMetrics();
  }

  /**
   * Post-TTS Cooldown transition (Section 2 & 17)
   */
  public startPostTtsCooldown(onDone?: () => void) {
    if (this.postTtsCooldownTimer) {
      clearTimeout(this.postTtsCooldownTimer);
      this.postTtsCooldownTimer = null;
    }

    this.setGateState('POST_TTS_COOLDOWN');

    this.postTtsCooldownTimer = setTimeout(() => {
      this.gateState = 'MIC_OPEN';
      this.potentialSpeechStartTime = 0;
      this.notifyMetrics();
      onDone?.();
    }, this.postTtsCooldownMs);
  }

  public getGateState(): MicGateState {
    return this.gateState;
  }

  public getMediaStream(): MediaStream | null {
    return this.mediaStream;
  }

  /**
   * Request real browser microphone access with full echo cancellation & noise suppression
   */
  public async requestMicrophone(): Promise<MediaStream> {
    if (!this.isSupported()) {
      throw new Error('Microphone access is not supported in this browser environment.');
    }

    if (this.mediaStream && this.mediaStream.active) {
      return this.mediaStream;
    }

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            channelCount: 1,
          },
        });
      } catch (constraintErr: any) {
        // Fallback for hardware or virtual audio devices that reject channelCount: 1
        console.warn('Strict audio constraints failed, retrying with default audio:', constraintErr);
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }

      this.mediaStream = stream;
      this.initAudioPipeline(stream);
      return stream;
    } catch (err: any) {
      let friendlyMessage = 'Microphone access is required for the voice conversation.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        friendlyMessage = 'No microphone permission. Please allow microphone access in your browser.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        friendlyMessage = 'No microphone device was found on your system.';
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        friendlyMessage = 'Your microphone is currently being used by another application.';
      } else if (err.name === 'OverconstrainedError') {
        friendlyMessage = 'Microphone hardware constraints cannot be satisfied.';
      }

      const enhancedError = new Error(friendlyMessage);
      (enhancedError as any).originalName = err.name;
      throw enhancedError;
    }
  }

  private initAudioPipeline(stream: MediaStream) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    if (!this.audioContext || this.audioContext.state === 'closed') {
      this.audioContext = new AudioContextClass();
    } else if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }

    const analyser = this.audioContext.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.3;

    const source = this.audioContext.createMediaStreamSource(stream);
    source.connect(analyser);

    this.analyser = analyser;
    this.sourceNode = source;

    this.startMonitoringLoop();
  }

  /**
   * Automatic Noise Floor Calibration (Section 5)
   * Measures ambient microphone room level for 500-1000ms.
   */
  public async calibrateNoiseFloor(durationMs: number = 800): Promise<number> {
    if (!this.analyser) {
      await this.requestMicrophone();
    }

    return new Promise((resolve) => {
      const samples: number[] = [];
      const buffer = new Uint8Array(this.analyser?.frequencyBinCount || 128);
      const startTime = Date.now();

      const sampleInterval = setInterval(() => {
        if (!this.analyser) return;
        this.analyser.getByteTimeDomainData(buffer);

        let sumSquares = 0;
        for (let i = 0; i < buffer.length; i++) {
          const norm = (buffer[i] - 128) / 128;
          sumSquares += norm * norm;
        }
        const rms = Math.sqrt(sumSquares / buffer.length);
        const db = rms > 0.00001 ? Math.max(-90, Math.min(0, 20 * Math.log10(rms))) : -90;
        samples.push(db);

        if (Date.now() - startTime >= durationMs) {
          clearInterval(sampleInterval);
          if (samples.length > 0) {
            // Sort and take 40th percentile as steady ambient baseline
            samples.sort((a, b) => a - b);
            const p40Index = Math.floor(samples.length * 0.4);
            this.ambientNoiseFloorDb = Math.round(samples[p40Index]);
            this.recalculateThresholds();
          }
          resolve(this.ambientNoiseFloorDb);
        }
      }, 40);
    });
  }

  private startMonitoringLoop() {
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
    }

    const timeDomainBuffer = new Uint8Array(this.analyser?.frequencyBinCount || 128);

    const tick = () => {
      if (!this.analyser) return;

      this.analyser.getByteTimeDomainData(timeDomainBuffer);

      // Compute exact RMS and Decibels
      let sumSquares = 0;
      for (let i = 0; i < timeDomainBuffer.length; i++) {
        const norm = (timeDomainBuffer[i] - 128) / 128;
        sumSquares += norm * norm;
      }
      const rms = Math.sqrt(sumSquares / timeDomainBuffer.length);
      const db = rms > 0.00001 ? Math.max(-90, Math.min(0, 20 * Math.log10(rms))) : -90;
      this.currentDecibels = Math.round(db);

      // Scale to 0-100 normalized level
      const normalized = Math.max(0, Math.min(100, Math.round(((db + 90) / 90) * 100)));
      this.currentLevelNormalized = normalized;

      // Slowly adapt ambient noise floor during steady quiet periods
      if (this.currentDecibels < this.speechThresholdDb - 8 && this.gateState === 'MIC_OPEN') {
        this.ambientNoiseFloorDb = 0.995 * this.ambientNoiseFloorDb + 0.005 * this.currentDecibels;
        this.recalculateThresholds();
      }

      this.processVADLogic();
      this.notifyMetrics();

      this.animFrameId = requestAnimationFrame(tick);
    };

    tick();
  }

  /**
   * Core VAD & Interruption Detection Engine
   */
  private processVADLogic() {
    const isAboveSpeechThreshold = this.currentDecibels >= this.speechThresholdDb;
    const isAboveInterruptThreshold = this.currentDecibels >= this.interruptThresholdDb;

    // CASE 1: AI is Speaking (MIC_GATED) - Barge-In Validation Window (Section 6, 7 & 8)
    if (this.gateState === 'MIC_GATED') {
      if (isAboveInterruptThreshold) {
        if (!this.potentialSpeechStartTime) {
          // First tick of potential speech detected!
          this.potentialSpeechStartTime = Date.now();
          this.interruptionConfidencePct = 30;
          this.potentialSpeechListeners.forEach((cb) => cb(true));
        } else {
          // Audio energy continues: increment sustained validation
          const sustainedDuration = Date.now() - this.potentialSpeechStartTime;
          const confidence = Math.min(
            99,
            Math.round(30 + (sustainedDuration / this.minimumSpeechDurationMs) * 70)
          );
          this.interruptionConfidencePct = confidence;

          // Only when sustained for 300ms+ do we confirm interruption!
          if (sustainedDuration >= this.minimumSpeechDurationMs && !this.isInterruptionConfirmed) {
            this.isInterruptionConfirmed = true;
            this.interruptionConfidencePct = 100;
            this.potentialSpeechListeners.forEach((cb) => cb(false));
            this.interruptionConfirmedListeners.forEach((cb) =>
              cb({ decibels: this.currentDecibels, durationMs: sustainedDuration })
            );
          }
        }
      } else {
        // Sound dropped before sustained threshold: reset! (Discarded noise spike, keyboard click, breath)
        if (this.potentialSpeechStartTime) {
          this.potentialSpeechStartTime = 0;
          this.interruptionConfidencePct = 0;
          this.potentialSpeechListeners.forEach((cb) => cb(false));
        }
      }
      return;
    }

    // CASE 2: Post-TTS Cooldown (Section 17) - Ignore residual speaker echo
    if (this.gateState === 'POST_TTS_COOLDOWN') {
      this.potentialSpeechStartTime = 0;
      this.isInterruptionConfirmed = false;
      this.interruptionConfidencePct = 0;
      return;
    }

    // CASE 3: Normal Listening Mode (MIC_OPEN)
    if (this.gateState === 'MIC_OPEN') {
      if (isAboveSpeechThreshold) {
        if (!this.isSpeechActive) {
          this.isSpeechActive = true;
          this.speechStartListeners.forEach((cb) => cb());
        }
        if (this.speechSilenceTimer) {
          clearTimeout(this.speechSilenceTimer);
          this.speechSilenceTimer = null;
        }
      } else if (this.isSpeechActive && !this.speechSilenceTimer) {
        // Wait for silence duration (850ms) before declaring speech ended
        this.speechSilenceTimer = setTimeout(() => {
          this.isSpeechActive = false;
          this.speechEndListeners.forEach((cb) => cb());
          this.speechSilenceTimer = null;
        }, this.silenceDurationMs);
      }
    }
  }

  private notifyMetrics() {
    const metrics: VADMetrics = {
      ambientNoiseFloorDb: Math.round(this.ambientNoiseFloorDb),
      currentDecibels: this.currentDecibels,
      currentLevelNormalized: this.currentLevelNormalized,
      speechThresholdDb: Math.round(this.speechThresholdDb),
      interruptThresholdDb: Math.round(this.interruptThresholdDb),
      gateState: this.gateState,
      vadSpeechDetected: this.isSpeechActive,
      potentialSpeechActive: this.potentialSpeechStartTime > 0,
      interruptionConfidencePct: this.interruptionConfidencePct,
      audioMode: this.audioMode,
      sensitivity: this.sensitivity,
    };

    this.levelListeners.forEach((cb) => {
      try {
        cb(metrics);
      } catch {}
    });

    this.levelChangeListeners.forEach((cb) => {
      try {
        cb(this.currentLevelNormalized);
      } catch {}
    });
  }

  public onLevelChange(callback: (level: number) => void): () => void {
    this.levelChangeListeners.add(callback);
    return () => this.levelChangeListeners.delete(callback);
  }

  public getPostTtsCooldownMs(): number {
    return this.postTtsCooldownMs;
  }

  public getAudioMode(): AudioOutputMode {
    return this.audioMode;
  }

  public getSensitivity(): MicSensitivity {
    return this.sensitivity;
  }

  public getFrequencyData(outputArray: Uint8Array<ArrayBuffer>): void {
    if (this.analyser) {
      this.analyser.getByteFrequencyData(outputArray);
    } else {
      outputArray.fill(0);
    }
  }

  public getMetrics(): VADMetrics {
    return {
      ambientNoiseFloorDb: Math.round(this.ambientNoiseFloorDb),
      currentDecibels: this.currentDecibels,
      currentLevelNormalized: this.currentLevelNormalized,
      speechThresholdDb: Math.round(this.speechThresholdDb),
      interruptThresholdDb: Math.round(this.interruptThresholdDb),
      gateState: this.gateState,
      vadSpeechDetected: this.isSpeechActive,
      potentialSpeechActive: this.potentialSpeechStartTime > 0,
      interruptionConfidencePct: this.interruptionConfidencePct,
      audioMode: this.audioMode,
      sensitivity: this.sensitivity,
    };
  }

  public onVADMetrics(callback: (metrics: VADMetrics) => void): () => void {
    this.levelListeners.add(callback);
    return () => this.levelListeners.delete(callback);
  }

  public onSpeechStart(callback: () => void): () => void {
    this.speechStartListeners.add(callback);
    return () => this.speechStartListeners.delete(callback);
  }

  public onSpeechEnd(callback: () => void): () => void {
    this.speechEndListeners.add(callback);
    return () => this.speechEndListeners.delete(callback);
  }

  public onPotentialSpeech(callback: (isPotential: boolean) => void): () => void {
    this.potentialSpeechListeners.add(callback);
    return () => this.potentialSpeechListeners.delete(callback);
  }

  public onInterruptionConfirmed(
    callback: (data: { decibels: number; durationMs: number }) => void
  ): () => void {
    this.interruptionConfirmedListeners.add(callback);
    return () => this.interruptionConfirmedListeners.delete(callback);
  }

  /**
   * Complete teardown and release of all microphone tracks and AudioContext
   */
  public release(): void {
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    if (this.postTtsCooldownTimer) {
      clearTimeout(this.postTtsCooldownTimer);
      this.postTtsCooldownTimer = null;
    }
    if (this.speechSilenceTimer) {
      clearTimeout(this.speechSilenceTimer);
      this.speechSilenceTimer = null;
    }

    if (this.sourceNode) {
      try {
        this.sourceNode.disconnect();
      } catch {}
      this.sourceNode = null;
    }

    if (this.analyser) {
      try {
        this.analyser.disconnect();
      } catch {}
      this.analyser = null;
    }

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {}
      });
      this.mediaStream = null;
    }

    if (this.audioContext && this.audioContext.state !== 'closed') {
      try {
        this.audioContext.close();
      } catch {}
      this.audioContext = null;
    }

    this.gateState = 'MIC_OPEN';
    this.currentLevelNormalized = 0;
    this.currentDecibels = -90;
    this.potentialSpeechStartTime = 0;
    this.isInterruptionConfirmed = false;
    this.isSpeechActive = false;
  }
}

export const audioAnalyser = AudioAnalyserService.getInstance();
