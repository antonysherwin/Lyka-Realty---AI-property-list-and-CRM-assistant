/**
 * VoiceRecorderService - Real-time microphone audio recording fallback
 * Uses MediaRecorder on active microphone stream to record spoken customer utterances
 * and transcribe them via Gemini Multimodal if native browser SpeechRecognition is absent or fails.
 */

import { GeminiService } from '../geminiService';

export class VoiceRecorderService {
  private static instance: VoiceRecorderService | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private isRecording: boolean = false;
  private mimeType: string = 'audio/webm';

  private constructor() {}

  public static getInstance(): VoiceRecorderService {
    if (!VoiceRecorderService.instance) {
      VoiceRecorderService.instance = new VoiceRecorderService();
    }
    return VoiceRecorderService.instance;
  }

  public isSupported(): boolean {
    return typeof window !== 'undefined' && typeof MediaRecorder !== 'undefined';
  }

  public startRecording(stream: MediaStream): void {
    if (!this.isSupported() || !stream || !stream.active) return;
    if (this.isRecording) {
      this.stopRecording();
    }

    try {
      let selectedMime = 'audio/webm';
      if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
        selectedMime = 'audio/webm;codecs=opus';
      } else if (MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')) {
        selectedMime = 'audio/ogg;codecs=opus';
      } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
        selectedMime = 'audio/mp4';
      }

      this.mimeType = selectedMime;
      this.audioChunks = [];
      const recorder = new MediaRecorder(stream, { mimeType: selectedMime });

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };

      recorder.start(100); // 100ms slices
      this.mediaRecorder = recorder;
      this.isRecording = true;
    } catch (e) {
      console.warn('VoiceRecorderService start error:', e);
      this.isRecording = false;
    }
  }

  public stopAndTranscribe(): Promise<string> {
    return new Promise((resolve) => {
      if (!this.isRecording || !this.mediaRecorder) {
        resolve('');
        return;
      }

      this.isRecording = false;
      const recorder = this.mediaRecorder;

      recorder.onstop = async () => {
        try {
          if (this.audioChunks.length === 0) {
            resolve('');
            return;
          }

          const audioBlob = new Blob(this.audioChunks, { type: this.mimeType });
          this.audioChunks = [];

          // Discard empty or tiny noise blobs (< 400 bytes)
          if (audioBlob.size < 400) {
            resolve('');
            return;
          }

          // Convert blob to base64
          const reader = new FileReader();
          reader.onloadend = async () => {
            try {
              const base64Audio = (reader.result as string).split(',')[1];
              if (!base64Audio) {
                resolve('');
                return;
              }
              const transcribedText = await GeminiService.transcribeAudio(
                base64Audio,
                this.mimeType.split(';')[0]
              );
              resolve(transcribedText);
            } catch (err) {
              console.warn('Transcription error:', err);
              resolve('');
            }
          };
          reader.readAsDataURL(audioBlob);
        } catch (e) {
          console.warn('stopAndTranscribe error:', e);
          resolve('');
        }
      };

      try {
        recorder.stop();
      } catch {
        resolve('');
      }
    });
  }

  public stopRecording(): void {
    if (this.mediaRecorder && this.isRecording) {
      try {
        this.mediaRecorder.stop();
      } catch {}
    }
    this.isRecording = false;
    this.audioChunks = [];
  }
}

export const voiceRecorder = VoiceRecorderService.getInstance();
