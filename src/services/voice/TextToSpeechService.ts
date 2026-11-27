/**
 * TextToSpeechService - Dedicated TTS service abstraction for Lyka Realty AI
 * Controls AI voice synthesis, instantaneous interruption, and playback state tracking.
 */

export interface SpeakOptions {
  lang?: string;
  rate?: number;
  pitch?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (err: any) => void;
}

export class TextToSpeechService {
  private static instance: TextToSpeechService | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private playing: boolean = false;
  private voicesLoaded: boolean = false;
  private safetyTimer: NodeJS.Timeout | null = null;
  private resumePulseTimer: NodeJS.Timeout | null = null;

  private constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = () => {
        this.voicesLoaded = true;
      };
    }
  }

  public static getInstance(): TextToSpeechService {
    if (!TextToSpeechService.instance) {
      TextToSpeechService.instance = new TextToSpeechService();
    }
    return TextToSpeechService.instance;
  }

  public isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  public speak(text: string, options: SpeakOptions = {}): Promise<void> {
    return new Promise((resolve) => {
      let isDone = false;
      const finish = () => {
        if (isDone) return;
        isDone = true;
        this.playing = false;
        this.currentUtterance = null;
        if (this.safetyTimer) {
          clearTimeout(this.safetyTimer);
          this.safetyTimer = null;
        }
        if (this.resumePulseTimer) {
          clearInterval(this.resumePulseTimer);
          this.resumePulseTimer = null;
        }
        options.onEnd?.();
        resolve();
      };

      if (!this.isSupported()) {
        console.warn('TextToSpeechService: speechSynthesis not supported');
        options.onStart?.();
        setTimeout(finish, 1200);
        return;
      }

      // Immediately cancel any previous speech to avoid overlapping
      this.stop();

      // Ensure speechSynthesis is unpaused (browser bugfix)
      try {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
      } catch {}

      const cleanText = this.stripEmojis(text);

      // Auto-detect Tamil characters if language not explicitly passed
      const containsTamil = /[\u0B80-\u0BFF]/.test(cleanText);
      const targetLang = options.lang || (containsTamil ? 'ta-IN' : 'en-US');

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = targetLang;
      utterance.rate = options.rate ?? (containsTamil ? 1.05 : 1.12);
      utterance.pitch = options.pitch ?? 1.0;

      // Select voice matching language with guaranteed system fallback
      const voices = window.speechSynthesis.getVoices();
      let selectedVoice: SpeechSynthesisVoice | null = null;

      if (voices.length > 0) {
        if (targetLang.startsWith('ta')) {
          selectedVoice =
            voices.find(
              (v) =>
                v.lang.toLowerCase().startsWith('ta') ||
                v.name.toLowerCase().includes('tamil') ||
                v.name.toLowerCase().includes('valluvar')
            ) || null;
        } else {
          const langPrefix = targetLang.slice(0, 2);
          selectedVoice =
            voices.find(
              (v) =>
                v.lang.startsWith(langPrefix) &&
                (v.name.includes('Natural') ||
                  v.name.includes('Google') ||
                  v.name.includes('Samantha') ||
                  v.name.includes('Karen') ||
                  v.name.includes('Daniel') ||
                  v.name.includes('English'))
            ) ||
            voices.find((v) => v.lang.startsWith(langPrefix)) ||
            null;
        }

        // Guaranteed Fallback: If OS lacks voice for this language, fallback to default English/System voice
        if (!selectedVoice) {
          selectedVoice = voices.find((v) => v.lang.startsWith('en')) || voices[0] || null;
          if (selectedVoice) {
            utterance.voice = selectedVoice;
            utterance.lang = selectedVoice.lang || 'en-US';
          }
        } else {
          utterance.voice = selectedVoice;
        }
      }

      utterance.onstart = () => {
        this.playing = true;
        options.onStart?.();
      };

      utterance.onend = () => {
        finish();
      };

      utterance.onerror = (e) => {
        if (e.error !== 'interrupted' && e.error !== 'canceled') {
          console.warn('TextToSpeechService error:', e);
          // If voice/language was unavailable in this browser/OS, retry with fallback utterance
          if (
            (e.error === 'voice-unavailable' || e.error === 'language-unavailable') &&
            utterance.lang !== 'en-US'
          ) {
            try {
              const fallbackUtterance = new SpeechSynthesisUtterance(cleanText);
              fallbackUtterance.lang = 'en-US';
              fallbackUtterance.rate = 1.05;
              fallbackUtterance.onend = finish;
              fallbackUtterance.onerror = finish;
              window.speechSynthesis.speak(fallbackUtterance);
              return;
            } catch {}
          }
          options.onError?.(e);
        }
        finish();
      };

      this.currentUtterance = utterance;
      this.playing = true;

      // Safety Watchdog: Ensures AI speech never hangs indefinitely even if browser onend fails
      const estimatedMs = Math.max(1800, Math.min(10000, text.length * 55 + 800));
      this.safetyTimer = setTimeout(() => {
        if (this.playing) {
          finish();
        }
      }, estimatedMs);

      // Pulse resume every 3.5s to prevent Chromium garbage collection pause
      this.resumePulseTimer = setInterval(() => {
        if (this.playing && typeof window !== 'undefined' && 'speechSynthesis' in window) {
          try {
            window.speechSynthesis.resume();
          } catch {}
        }
      }, 3500);

      window.speechSynthesis.speak(utterance);
    });
  }

  /**
   * Immediately stops AI audio playback (used for barge-in / interruption)
   */
  public stop(): void {
    if (this.safetyTimer) {
      clearTimeout(this.safetyTimer);
      this.safetyTimer = null;
    }
    if (this.resumePulseTimer) {
      clearInterval(this.resumePulseTimer);
      this.resumePulseTimer = null;
    }
    if (this.isSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    this.playing = false;
    this.currentUtterance = null;
  }

  public pause(): void {
    if (this.isSupported() && this.playing) {
      window.speechSynthesis.pause();
    }
  }

  public resume(): void {
    if (this.isSupported() && window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  }

  /**
   * Strips all emoji characters from text so TTS doesn't read emoji names aloud
   */
  private stripEmojis(text: string): string {
    return text
      .replace(/[\u{1F600}-\u{1F64F}]/gu, '')  // Emoticons
      .replace(/[\u{1F300}-\u{1F5FF}]/gu, '')  // Misc symbols & pictographs
      .replace(/[\u{1F680}-\u{1F6FF}]/gu, '')  // Transport & map
      .replace(/[\u{1F1E0}-\u{1F1FF}]/gu, '')  // Flags
      .replace(/[\u{2600}-\u{26FF}]/gu, '')     // Misc symbols
      .replace(/[\u{2700}-\u{27BF}]/gu, '')     // Dingbats
      .replace(/[\u{FE00}-\u{FE0F}]/gu, '')     // Variation selectors
      .replace(/[\u{1F900}-\u{1F9FF}]/gu, '')   // Supplemental symbols
      .replace(/[\u{1FA00}-\u{1FA6F}]/gu, '')   // Chess symbols
      .replace(/[\u{1FA70}-\u{1FAFF}]/gu, '')   // Symbols extended-A
      .replace(/[\u{200D}]/gu, '')               // Zero-width joiner
      .replace(/[\u{20E3}]/gu, '')               // Combining enclosing keycap
      .replace(/\s{2,}/g, ' ')                   // Clean up extra whitespace
      .trim();
  }
}

export const ttsService = TextToSpeechService.getInstance();
