/**
 * SpeechRecognitionService - High-reliability, ultra-fast speech recognition service
 * Specifically tuned for real-time live calling with zero unnecessary delays.
 */

import { MicGateState, SpeechLanguage } from '../../types';

export class SpeechRecognitionService {
  private static instance: SpeechRecognitionService | null = null;
  private recognition: any = null;
  private listening: boolean = false;
  private gateState: MicGateState = 'MIC_OPEN';
  private currentLanguage: SpeechLanguage = 'en-IN';

  // Callbacks
  private interimResultCallbacks: Set<(text: string) => void> = new Set();
  private finalResultCallbacks: Set<(text: string) => void> = new Set();
  private errorCallbacks: Set<(error: string, code?: string) => void> = new Set();
  private speechStartCallbacks: Set<() => void> = new Set();
  private speechEndCallbacks: Set<() => void> = new Set();
  private interruptionSpeechCallbacks: Set<(speech: string) => void> = new Set();
  private stateChangeCallbacks: Set<(status: 'STARTING' | 'LISTENING' | 'STOPPED' | 'ERROR') => void> = new Set();

  // Sentence completion / silence debounce fallback timer
  private accumulatedInterim: string = '';
  private sentenceDebounceTimer: NodeJS.Timeout | null = null;
  private restartTimer: NodeJS.Timeout | null = null;
  private lastFinalText: string = '';
  private lastFinalTimestamp: number = 0;

  private lastGatedTimestamp: number = 0;

  // Small speech-end delay (300 to 500 ms) for interim fallback
  private readonly INTERIM_SILENCE_DELAY_MS = 450;

  // Interruption triggers during AI speech
  private readonly INTERRUPT_TRIGGER_WORDS = [
    'wait',
    'stop',
    'no',
    'hold on',
    'excuse me',
    'listen',
    'actually',
    'sorry',
    'hey',
    'hang on',
    'pause',
    'hello',
  ];

  private constructor() {
    this.initRecognition();
  }

  public static getInstance(): SpeechRecognitionService {
    if (!SpeechRecognitionService.instance) {
      SpeechRecognitionService.instance = new SpeechRecognitionService();
    }
    return SpeechRecognitionService.instance;
  }

  public isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)
    );
  }

  public setGateState(gate: MicGateState) {
    this.gateState = gate;
    if (gate !== 'MIC_OPEN') {
      this.accumulatedInterim = '';
      if (this.sentenceDebounceTimer) {
        clearTimeout(this.sentenceDebounceTimer);
        this.sentenceDebounceTimer = null;
      }
    }
  }

  private initRecognition() {
    if (!this.isSupported()) return;

    try {
      if (this.recognition) {
        try {
          this.recognition.abort();
        } catch {}
      }

      const SpeechRecognitionClass =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      const rec = new SpeechRecognitionClass();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = this.currentLanguage;
      rec.maxAlternatives = 1;

      rec.onstart = () => {
        this.listening = true;
        console.log('[VOICE] speech recognition started');
        this.stateChangeCallbacks.forEach((cb) => cb('LISTENING'));
      };

      rec.onspeechstart = () => {
        if (this.gateState === 'MIC_OPEN') {
          this.speechStartCallbacks.forEach((cb) => cb());
        }
      };

      rec.onspeechend = () => {
        if (this.gateState === 'MIC_OPEN') {
          this.speechEndCallbacks.forEach((cb) => cb());
        }
      };

      rec.onresult = (event: any) => {
        let interimStr = '';
        let finalChunk = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const item = event.results[i];
          const text = item[0]?.transcript || '';
          if (item.isFinal) {
            finalChunk += ' ' + text;
          } else {
            interimStr += ' ' + text;
          }
        }

        interimStr = interimStr.trim();
        finalChunk = finalChunk.trim();
        const combined = (finalChunk || interimStr).toLowerCase().trim();

        // 1. AI is Speaking -> Discard completely to prevent self-voice echo loop
        if (this.gateState !== 'MIC_OPEN') {
          this.accumulatedInterim = '';
          return;
        }

        // 2. Normal Listening Mode (MIC_OPEN)
        // CRITICAL: If browser flags result as isFinal === true, PROCESS IMMEDIATELY!
        if (finalChunk) {
          if (this.sentenceDebounceTimer) {
            clearTimeout(this.sentenceDebounceTimer);
            this.sentenceDebounceTimer = null;
          }
          this.accumulatedInterim = '';
          console.log('[VOICE] FINAL:', finalChunk);
          this.finalizeSpeech(finalChunk);
          return;
        }

        // If interim text received: Show immediately and set short safety silence fallback
        if (interimStr) {
          this.accumulatedInterim = interimStr;
          console.log('[VOICE] interim:', interimStr);
          this.speechStartCallbacks.forEach((cb) => cb());
          this.interimResultCallbacks.forEach((cb) => cb(interimStr));

          if (this.sentenceDebounceTimer) {
            clearTimeout(this.sentenceDebounceTimer);
          }
          // Fallback debounce: If user pauses speaking and browser doesn't emit isFinal, finalize after 450ms
          this.sentenceDebounceTimer = setTimeout(() => {
            if (this.accumulatedInterim.trim() && this.gateState === 'MIC_OPEN') {
              console.log('[VOICE] FINAL (via short pause):', this.accumulatedInterim.trim());
              this.finalizeSpeech(this.accumulatedInterim.trim());
            }
          }, this.INTERIM_SILENCE_DELAY_MS);
        }
      };

      rec.onerror = (event: any) => {
        if (event.error === 'no-speech' || event.error === 'aborted') {
          // Normal silence or expected abort, do not crash
          return;
        }

        console.warn('[VOICE] speech recognition error:', event.error);
        if (event.error === 'not-allowed') {
          const userMsg = 'Microphone permission not allowed';
          this.stateChangeCallbacks.forEach((cb) => cb('ERROR'));
          this.errorCallbacks.forEach((cb) => cb(userMsg, event.error));
          return;
        }

        // Auto-recover for transient errors (e.g., temporary network hiccup)
        if (this.listening) {
          setTimeout(() => {
            if (this.listening) {
              try {
                this.recognition?.start();
              } catch {}
            }
          }, 300);
        }
      };

      rec.onend = () => {
        console.log('[VOICE] speech recognition ended');
        // Auto-restart with safe debounce if we should still be listening
        if (this.listening) {
          if (this.restartTimer) {
            clearTimeout(this.restartTimer);
          }
          this.restartTimer = setTimeout(() => {
            if (this.listening) {
              try {
                this.recognition?.start();
                console.log('[VOICE] speech recognition auto-restarted');
              } catch (err: any) {
                if (err.name !== 'InvalidStateError') {
                  try {
                    this.initRecognition();
                    this.recognition?.start();
                  } catch {}
                }
              }
            }
          }, 80);
        } else {
          this.listening = false;
          this.stateChangeCallbacks.forEach((cb) => cb('STOPPED'));
        }
      };

      this.recognition = rec;
    } catch (e) {
      console.warn('SpeechRecognition initialization error:', e);
    }
  }

  private finalizeSpeech(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;

    // Prevent duplicate messages within 1.2s window
    const now = Date.now();
    if (trimmed.toLowerCase() === this.lastFinalText.toLowerCase() && now - this.lastFinalTimestamp < 1200) {
      return;
    }

    this.lastFinalText = trimmed;
    this.lastFinalTimestamp = now;
    this.accumulatedInterim = '';

    if (this.sentenceDebounceTimer) {
      clearTimeout(this.sentenceDebounceTimer);
      this.sentenceDebounceTimer = null;
    }

    this.finalResultCallbacks.forEach((cb) => cb(trimmed));
  }

  public setLanguage(lang: SpeechLanguage) {
    this.currentLanguage = lang;
    if (this.recognition) {
      this.recognition.lang = lang;
    }
  }

  public getLanguage(): SpeechLanguage {
    return this.currentLanguage;
  }

  public start(lang?: SpeechLanguage) {
    if (lang) {
      this.setLanguage(lang);
    }

    this.setGateState('MIC_OPEN');
    this.lastGatedTimestamp = 0;

    if (!this.recognition) {
      this.initRecognition();
    }

    if (!this.recognition) {
      this.errorCallbacks.forEach((cb) =>
        cb('Speech recognition is not supported in this browser.', 'unsupported')
      );
      return;
    }

    this.accumulatedInterim = '';
    this.listening = true;

    try {
      this.recognition.start();
      console.log('[VOICE] speech recognition started');
    } catch (e: any) {
      if (e.name === 'InvalidStateError') {
        this.listening = true;
      } else {
        console.warn('SpeechRecognition.start error:', e);
        try {
          this.initRecognition();
          this.recognition?.start();
        } catch {}
      }
    }
  }

  public stop() {
    this.listening = false;
    this.accumulatedInterim = '';

    if (this.restartTimer) {
      clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }

    if (this.sentenceDebounceTimer) {
      clearTimeout(this.sentenceDebounceTimer);
      this.sentenceDebounceTimer = null;
    }

    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {}
    }
    this.stateChangeCallbacks.forEach((cb) => cb('STOPPED'));
  }

  public pause(): void {
    this.setGateState('MIC_GATED');
    this.lastGatedTimestamp = Date.now();
    this.listening = false;
    if (this.restartTimer) {
      clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
    if (this.sentenceDebounceTimer) {
      clearTimeout(this.sentenceDebounceTimer);
      this.sentenceDebounceTimer = null;
    }
    this.accumulatedInterim = '';
    if (this.recognition) {
      try {
        this.recognition.abort();
      } catch {}
    }
  }

  public resume(): void {
    this.setGateState('MIC_OPEN');
    this.lastGatedTimestamp = 0;
    this.listening = true;
    this.accumulatedInterim = '';
    this.lastFinalText = '';
    this.lastFinalTimestamp = 0;
    if (!this.recognition) {
      this.start(this.currentLanguage);
    } else {
      try {
        this.recognition.start();
      } catch (e: any) {
        if (e.name !== 'InvalidStateError') {
          try {
            this.initRecognition();
            this.recognition?.start();
          } catch {}
        }
      }
    }
  }

  public getGateState(): MicGateState {
    return this.gateState;
  }

  public isListening(): boolean {
    return this.listening && this.gateState === 'MIC_OPEN';
  }

  public onInterimResult(callback: (text: string) => void): () => void {
    this.interimResultCallbacks.add(callback);
    return () => this.interimResultCallbacks.delete(callback);
  }

  public onFinalResult(callback: (text: string) => void): () => void {
    this.finalResultCallbacks.add(callback);
    return () => this.finalResultCallbacks.delete(callback);
  }

  public onError(callback: (error: string, code?: string) => void): () => void {
    this.errorCallbacks.add(callback);
    return () => this.errorCallbacks.delete(callback);
  }

  public onSpeechStart(callback: () => void): () => void {
    this.speechStartCallbacks.add(callback);
    return () => this.speechStartCallbacks.delete(callback);
  }

  public onSpeechEnd(callback: () => void): () => void {
    this.speechEndCallbacks.add(callback);
    return () => this.speechEndCallbacks.delete(callback);
  }

  public onInterruptionSpeech(callback: (speech: string) => void): () => void {
    this.interruptionSpeechCallbacks.add(callback);
    return () => this.interruptionSpeechCallbacks.delete(callback);
  }

  public onStateChange(callback: (status: 'STARTING' | 'LISTENING' | 'STOPPED' | 'ERROR') => void): () => void {
    this.stateChangeCallbacks.add(callback);
    return () => this.stateChangeCallbacks.delete(callback);
  }
}

export const speechRecognitionService = SpeechRecognitionService.getInstance();
