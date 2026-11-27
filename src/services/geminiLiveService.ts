import { GoogleGenAI, Modality, LiveServerMessage } from '@google/genai';

export type LiveConnectionStatus =
  | 'DISCONNECTED'
  | 'CONNECTING'
  | 'CONNECTED'
  | 'LISTENING'
  | 'AI_THINKING'
  | 'AI_SPEAKING'
  | 'INTERRUPTED'
  | 'ERROR';

export interface GeminiLiveCallbacks {
  onInputTranscription?: (text: string, isFinal: boolean) => void;
  onOutputTranscription?: (text: string) => void;
  onInterrupted?: () => void;
  onAiTurnComplete?: () => void;
  onStatusChange?: (status: LiveConnectionStatus) => void;
  onAudioLevel?: (level: number) => void;
  onError?: (error: string) => void;
}

export interface LiveStartOptions {
  leadName?: string;
  leadPhone?: string;
  systemInstruction?: string;
  initialPrompt?: string;
}

/**
 * Gemini Live API Service for Real-Time Bidirectional Voice Conversation.
 * Powered by GoogleGenAI (@google/genai) and gemini-3.8-live.
 * - Streams 16-bit PCM 16kHz microphone audio via session.sendRealtimeInput()
 * - Streams 24kHz native audio output with gapless AudioBuffer scheduling
 * - Handles real-time inputTranscription and outputTranscription
 * - Handles automatic VAD and natural speech interruption / barge-in
 */
export class GeminiLiveService {
  private static instance: GeminiLiveService;

  // GoogleGenAI instance & active session
  private ai: GoogleGenAI | null = null;
  private liveSession: any = null;
  private wsFallback: WebSocket | null = null;
  private isUsingWebSocketProxy: boolean = false;

  // Audio Contexts & Hardware Streams
  private micStream: MediaStream | null = null;
  private micAudioContext: AudioContext | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private micProcessor: ScriptProcessorNode | null = null;
  private micMuteGain: GainNode | null = null;

  // Playback Context for 24kHz Gemini native audio output
  private playbackContext: AudioContext | null = null;
  private activeAudioSources: AudioBufferSourceNode[] = [];
  private nextPlaybackStartTime: number = 0;

  // State & Callbacks
  private status: LiveConnectionStatus = 'DISCONNECTED';
  private callbacks: GeminiLiveCallbacks = {};
  private isMicGated: boolean = false;
  private isConnecting: boolean = false;

  public static getInstance(): GeminiLiveService {
    if (!GeminiLiveService.instance) {
      GeminiLiveService.instance = new GeminiLiveService();
    }
    return GeminiLiveService.instance;
  }

  // ==========================================
  // Public Connection & Lifecycle Methods
  // ==========================================

  /**
   * Connects to the Gemini Live API session.
   * Uses @google/genai with model 'gemini-3.8-live'.
   * Gracefully supports direct client connection or server-side WebSocket proxy.
   */
  public async connect(
    callbacks: GeminiLiveCallbacks,
    options?: LiveStartOptions
  ): Promise<boolean> {
    if (this.isConnecting || this.isConnected()) {
      return true;
    }

    this.isConnecting = true;
    this.callbacks = callbacks;
    this.updateStatus('CONNECTING');

    const leadName = options?.leadName || 'Customer';
    const now = new Date();
    const currentTimeStr = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    const currentDateStr = now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' });

    const systemPrompt =
      options?.systemInstruction ||
      `You are the professional, friendly, and natural human-like AI Cold-Calling Assistant for Lyka Realty calling ${leadName}.
Current local time is ${currentTimeStr} (${currentDateStr}).

Operating guidelines:
1. ALWAYS answer directly, politely, and naturally if the customer asks about the time, date, how you are doing, the weather, what company you are with, or any other basic/general questions.
   - If asked time: "It's ${currentTimeStr} right now. How are you doing today?"
   - If asked date/day: "Today is ${currentDateStr}."
   - If asked who you are: "I'm an AI assistant calling on behalf of Lyka Realty here in Dubai."
2. Speak concisely in 1-2 natural, conversational sentences suitable for fluent spoken telephone dialogue.
3. After addressing any basic question or small talk, smoothly transition back to qualifying their property interest in Dubai (own use vs investment, budget, location, timeline).
4. Strictly protect accuracy: Never fabricate property prices, floor plans, or ROI guarantees. If asked for specific quotes, offer to have a licensed Lyka Realty broker follow up.
5. If the customer asks to opt out or not be called: "Understood, I will remove your number from our contact list right away. Have a wonderful day!" and conclude.
6. Speak with warmth, clarity, and genuine human fluency.
7. BILINGUAL DUAL-LANGUAGE FLUENCY: You are completely fluent in both Tamil (தமிழ்) and English. If the customer speaks to you in Tamil (or Tanglish), you MUST respond in fluent, polite, warm, spoken Tamil. If the customer speaks to you in English, respond in English. Always match the customer's language seamlessly and immediately.`;

    try {
      // 1. Fetch live configuration from server
      let apiKey = '';
      try {
        const res = await fetch('/api/live-config');
        if (res.ok) {
          const config = await res.json();
          apiKey = config.apiKey || '';
        }
      } catch (e) {
        console.warn('[GEMINI-LIVE] Could not fetch live-config:', e);
      }

      // Check if client has key or environment has key
      if (!apiKey && (import.meta as any).env?.VITE_GEMINI_API_KEY) {
        apiKey = (import.meta as any).env.VITE_GEMINI_API_KEY;
      }

      // 2. Try direct GoogleGenAI ai.live.connect() if API key is accessible
      let directConnected = false;
      if (apiKey) {
        try {
          console.log('[GEMINI-LIVE] Initializing GoogleGenAI with model gemini-3.8-live...');
          this.ai = new GoogleGenAI({
            apiKey,
            httpOptions: {
              headers: {
                'User-Agent': 'aistudio-build',
              },
            },
          });

          this.liveSession = await this.ai.live.connect({
            model: 'gemini-3.8-live',
            config: {
              responseModalities: [Modality.AUDIO],
              systemInstruction: {
                parts: [{ text: systemPrompt }],
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
            },
            callbacks: {
              onmessage: (message: LiveServerMessage) => {
                this.handleServerMessage(message);
              },
              onclose: () => {
                console.log('[GEMINI-LIVE] Session closed by server');
                this.handleSessionEnded();
              },
              onerror: (err: any) => {
                console.warn('[GEMINI-LIVE] Session error:', err);
                this.handleError(err?.message || 'Live session error');
              },
            },
          });

          this.isUsingWebSocketProxy = false;
          directConnected = true;
          console.log('[GEMINI-LIVE] Connected directly via @google/genai');
        } catch (directErr: any) {
          console.warn('[GEMINI-LIVE] Direct connection failed, falling back to server proxy:', directErr?.message);
        }
      }

      // 3. Fallback: Connect via Server WebSocket Proxy /api/live-call
      if (!directConnected) {
        console.log('[GEMINI-LIVE] Connecting via Server WebSocket proxy...');
        await this.connectViaServerProxy(systemPrompt, options);
      }

      this.updateStatus('CONNECTED');
      this.isConnecting = false;

      // Initialize audio playback context
      this.initPlaybackContext();

      // Start capturing microphone audio
      await this.startMicrophoneCapture();

      this.updateStatus('LISTENING');
      return true;
    } catch (err: any) {
      this.isConnecting = false;
      this.updateStatus('ERROR');
      const msg = err?.message || 'Failed to establish Gemini Live connection';
      this.handleError(msg);
      return false;
    }
  }

  /**
   * Connects through the Express /api/live-call WebSocket proxy
   */
  private connectViaServerProxy(systemPrompt: string, options?: LiveStartOptions): Promise<void> {
    return new Promise((resolve, reject) => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/api/live-call`;

      console.log('[GEMINI-LIVE] Opening WebSocket to:', wsUrl);
      const ws = new WebSocket(wsUrl);
      this.wsFallback = ws;

      const connectionTimeout = setTimeout(() => {
        if (ws.readyState !== WebSocket.OPEN) {
          ws.close();
          reject(new Error('WebSocket connection to /api/live-call timed out.'));
        }
      }, 7000);

      ws.onopen = () => {
        clearTimeout(connectionTimeout);
        this.isUsingWebSocketProxy = true;
        console.log('[GEMINI-LIVE] WebSocket connected, sending start message...');
        ws.send(
          JSON.stringify({
            type: 'start',
            systemInstruction: systemPrompt,
            lead: {
              name: options?.leadName,
              phone: options?.leadPhone,
            },
          })
        );
        resolve();
      };

      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === 'serverContent' && payload.data) {
            this.handleServerMessage(payload.data);
          } else if (payload.type === 'error') {
            this.handleError(payload.error || 'Server Live error');
          } else if (payload.type === 'sessionClosed') {
            this.handleSessionEnded();
          }
        } catch (e) {
          console.warn('[GEMINI-LIVE] Failed to parse WebSocket message:', e);
        }
      };

      ws.onerror = (err) => {
        clearTimeout(connectionTimeout);
        console.warn('[GEMINI-LIVE] WebSocket error:', err);
        reject(new Error('Live WebSocket proxy encountered a network error.'));
      };

      ws.onclose = () => {
        console.log('[GEMINI-LIVE] WebSocket proxy closed');
        this.handleSessionEnded();
      };
    });
  }

  /**
   * Handles incoming LiveServerMessage from Gemini Live API
   */
  private handleServerMessage(message: LiveServerMessage) {
    const sc = message.serverContent;
    if (!sc) return;

    // 1. Natural Interruption / User Barge-in
    if (sc.interrupted) {
      console.log('[GEMINI-LIVE] Customer interrupted AI speech (barge-in)');
      this.stopAudioPlayback();
      this.updateStatus('INTERRUPTED');
      this.callbacks.onInterrupted?.();
      setTimeout(() => {
        if (this.status === 'INTERRUPTED') {
          this.updateStatus('LISTENING');
        }
      }, 300);
      return;
    }

    // 2. Input Audio Transcription (Customer Speech recognized by Gemini)
    // Extract real-time text recognized from user microphone
    const inputTranscriptionText =
      sc.inputTranscription?.text ||
      (sc as any).inputAudioTranscription?.text ||
      (message as any).inputTranscription?.text;

    if (inputTranscriptionText) {
      console.log('[GEMINI-LIVE] Input transcription:', inputTranscriptionText);
      this.updateStatus('LISTENING');
      this.callbacks.onInputTranscription?.(inputTranscriptionText, false);
    }

    // 3. Output Audio Transcription (AI spoken response text)
    const outputTranscriptionText =
      sc.outputTranscription?.text ||
      (sc as any).outputAudioTranscription?.text ||
      (message as any).outputTranscription?.text;

    if (outputTranscriptionText) {
      console.log('[GEMINI-LIVE] Output transcription:', outputTranscriptionText);
      this.updateStatus('AI_SPEAKING');
      this.callbacks.onOutputTranscription?.(outputTranscriptionText);
    }

    // 4. Model Turn Parts (contains native 24kHz PCM audio chunks & text)
    if (sc.modelTurn?.parts) {
      for (const part of sc.modelTurn.parts) {
        // Output text part (if included)
        if (part.text && !outputTranscriptionText) {
          this.updateStatus('AI_SPEAKING');
          this.callbacks.onOutputTranscription?.(part.text);
        }

        // Native audio chunk
        const audioBase64 = part.inlineData?.data;
        if (audioBase64) {
          this.updateStatus('AI_SPEAKING');
          this.scheduleAudioChunkForPlayback(audioBase64);
        }
      }
    }

    // 5. Turn Complete
    if (sc.turnComplete) {
      console.log('[GEMINI-LIVE] Model turn complete');
      // If no audio is currently scheduled, transition to LISTENING
      if (this.activeAudioSources.length === 0) {
        this.updateStatus('LISTENING');
        this.callbacks.onAiTurnComplete?.();
      }
    }
  }

  // ==========================================
  // Real Microphone Capture & 16kHz PCM Stream
  // ==========================================

  /**
   * Initializes real microphone access and begins streaming 16-bit PCM 16kHz audio.
   */
  public async startMicrophoneCapture(): Promise<boolean> {
    try {
      this.stopMicrophoneCapture();

      console.log('[GEMINI-LIVE] Requesting microphone access...');
      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.micAudioContext = new AudioCtx();

      if (this.micAudioContext.state === 'suspended') {
        await this.micAudioContext.resume();
      }

      this.micSource = this.micAudioContext.createMediaStreamSource(this.micStream);

      // Buffer size 4096 gives ~92ms chunks at 44.1kHz / ~85ms at 48kHz
      this.micProcessor = this.micAudioContext.createScriptProcessor(4096, 1, 1);

      // Silent gain node to prevent local feedback/echo into speaker
      this.micMuteGain = this.micAudioContext.createGain();
      this.micMuteGain.gain.value = 0;

      this.micProcessor.onaudioprocess = (event: AudioProcessingEvent) => {
        if (!this.isConnected() || this.isMicGated) {
          return;
        }

        const inputChannelData = event.inputBuffer.getChannelData(0);

        // 1. Calculate RMS volume level for UI waveform
        let sumSquares = 0;
        for (let i = 0; i < inputChannelData.length; i++) {
          sumSquares += inputChannelData[i] * inputChannelData[i];
        }
        const rms = Math.sqrt(sumSquares / inputChannelData.length);
        const normalizedLevel = Math.min(100, Math.round(rms * 320));
        this.callbacks.onAudioLevel?.(normalizedLevel);

        // 2. Downsample audio to 16,000 Hz for Gemini Live API
        const sampleRate = this.micAudioContext?.sampleRate || 48000;
        const downsampled = this.downsampleTo16000(inputChannelData, sampleRate);

        // 3. Convert Float32Array (-1.0 to 1.0) to 16-bit signed PCM (Little-Endian)
        const pcmBuffer = this.float32To16BitPcm(downsampled);

        // 4. Convert ArrayBuffer to Base64
        const base64Audio = this.arrayBufferToBase64(pcmBuffer);

        // 5. Send real-time audio chunk to Gemini Live API
        this.sendAudioChunk(base64Audio);
      };

      // Connect pipeline: micSource -> micProcessor -> muteGain -> destination
      this.micSource.connect(this.micProcessor);
      this.micProcessor.connect(this.micMuteGain);
      this.micMuteGain.connect(this.micAudioContext.destination);

      console.log('[GEMINI-LIVE] Microphone capture active and streaming to Live API');
      return true;
    } catch (err: any) {
      console.warn('[GEMINI-LIVE] Microphone capture error:', err);
      this.handleError('Microphone access denied: ' + (err?.message || 'Permission error'));
      return false;
    }
  }

  /**
   * Sends 16kHz PCM audio chunk to Gemini Live API
   */
  public sendAudioChunk(base64Pcm: string) {
    if (!this.isConnected()) return;

    if (this.liveSession && !this.isUsingWebSocketProxy) {
      try {
        this.liveSession.sendRealtimeInput({
          audio: {
            data: base64Pcm,
            mimeType: 'audio/pcm;rate=16000',
          },
        });
      } catch (e) {
        console.warn('[GEMINI-LIVE] Error sending audio chunk to session:', e);
      }
    } else if (this.wsFallback && this.wsFallback.readyState === WebSocket.OPEN) {
      try {
        this.wsFallback.send(
          JSON.stringify({
            type: 'audio',
            data: base64Pcm,
          })
        );
      } catch (e) {
        console.warn('[GEMINI-LIVE] Error sending audio chunk to ws:', e);
      }
    }
  }

  /**
   * Sends text input to Gemini Live API (for test chips or manual prompt)
   */
  public sendTextMessage(text: string) {
    if (!this.isConnected()) return;

    console.log('[GEMINI-LIVE] Sending text message to Live API:', text);
    this.updateStatus('AI_THINKING');

    if (this.liveSession && !this.isUsingWebSocketProxy) {
      try {
        this.liveSession.sendRealtimeInput({
          text,
        });
      } catch (e) {
        console.warn('[GEMINI-LIVE] Error sending text to session:', e);
      }
    } else if (this.wsFallback && this.wsFallback.readyState === WebSocket.OPEN) {
      try {
        this.wsFallback.send(
          JSON.stringify({
            type: 'text',
            text,
          })
        );
      } catch (e) {
        console.warn('[GEMINI-LIVE] Error sending text to ws:', e);
      }
    }
  }

  // ==========================================
  // Native 24kHz PCM Audio Playback
  // ==========================================

  private initPlaybackContext() {
    if (!this.playbackContext || this.playbackContext.state === 'closed') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.playbackContext = new AudioCtx({ sampleRate: 24000 });
      this.nextPlaybackStartTime = 0;
    }
    if (this.playbackContext.state === 'suspended') {
      this.playbackContext.resume();
    }
  }

  /**
   * Schedules a 24kHz raw PCM audio chunk for gapless playback
   */
  private scheduleAudioChunkForPlayback(base64Pcm: string) {
    try {
      this.initPlaybackContext();
      if (!this.playbackContext) return;

      const audioBuffer = this.decodeBase64PcmToAudioBuffer(base64Pcm, 24000, this.playbackContext);
      if (!audioBuffer) return;

      const source = this.playbackContext.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(this.playbackContext.destination);

      const currentTime = this.playbackContext.currentTime;
      if (this.nextPlaybackStartTime < currentTime) {
        // Small 30ms jitter buffer to prevent clipping
        this.nextPlaybackStartTime = currentTime + 0.03;
      }

      source.start(this.nextPlaybackStartTime);
      this.nextPlaybackStartTime += audioBuffer.duration;
      this.activeAudioSources.push(source);

      source.onended = () => {
        const idx = this.activeAudioSources.indexOf(source);
        if (idx !== -1) {
          this.activeAudioSources.splice(idx, 1);
        }
        if (
          this.activeAudioSources.length === 0 &&
          this.nextPlaybackStartTime <= (this.playbackContext?.currentTime || 0)
        ) {
          if (this.status === 'AI_SPEAKING') {
            this.updateStatus('LISTENING');
          }
          this.callbacks.onAiTurnComplete?.();
        }
      };
    } catch (err) {
      console.warn('[GEMINI-LIVE] Audio chunk playback error:', err);
    }
  }

  /**
   * Halts all scheduled audio playback instantly (e.g. for customer interruption / barge-in)
   */
  public stopAudioPlayback() {
    for (const src of this.activeAudioSources) {
      try {
        src.stop();
        src.disconnect();
      } catch (_) {}
    }
    this.activeAudioSources = [];
    if (this.playbackContext) {
      this.nextPlaybackStartTime = this.playbackContext.currentTime;
    }
  }

  /**
   * Decodes Base64 16-bit PCM (little-endian) into an AudioBuffer
   */
  private decodeBase64PcmToAudioBuffer(
    base64: string,
    sampleRate: number,
    ctx: AudioContext
  ): AudioBuffer | null {
    try {
      const binaryString = atob(base64);
      const byteLength = binaryString.length;
      const bytes = new Uint8Array(byteLength);
      for (let i = 0; i < byteLength; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      const numSamples = Math.floor(byteLength / 2);
      const int16Array = new Int16Array(bytes.buffer, 0, numSamples);

      const audioBuffer = ctx.createBuffer(1, numSamples, sampleRate);
      const channelData = audioBuffer.getChannelData(0);

      for (let i = 0; i < numSamples; i++) {
        channelData[i] = int16Array[i] / 32768.0;
      }

      return audioBuffer;
    } catch (e) {
      console.warn('[GEMINI-LIVE] PCM decode error:', e);
      return null;
    }
  }

  // ==========================================
  // PCM & Sample Rate Conversion Helpers
  // ==========================================

  /**
   * Linear downsampling of Float32Array to 16,000 Hz
   */
  private downsampleTo16000(input: Float32Array, inputSampleRate: number): Float32Array {
    if (inputSampleRate === 16000) return input;
    const ratio = inputSampleRate / 16000;
    const newLength = Math.round(input.length / ratio);
    const result = new Float32Array(newLength);
    let offsetResult = 0;
    let offsetInput = 0;

    while (offsetResult < result.length) {
      const nextOffsetInput = Math.round((offsetResult + 1) * ratio);
      let sum = 0;
      let count = 0;
      for (let i = offsetInput; i < nextOffsetInput && i < input.length; i++) {
        sum += input[i];
        count++;
      }
      result[offsetResult] = count > 0 ? sum / count : 0;
      offsetResult++;
      offsetInput = nextOffsetInput;
    }

    return result;
  }

  /**
   * Converts Float32Array (-1.0 to 1.0) into Little-Endian 16-bit signed PCM ArrayBuffer
   */
  private float32To16BitPcm(input: Float32Array): ArrayBuffer {
    const buffer = new ArrayBuffer(input.length * 2);
    const view = new DataView(buffer);
    let byteOffset = 0;
    for (let i = 0; i < input.length; i++, byteOffset += 2) {
      const sample = Math.max(-1, Math.min(1, input[i]));
      view.setInt16(byteOffset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    }
    return buffer;
  }

  /**
   * Converts ArrayBuffer to Base64 string
   */
  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  // ==========================================
  // Gating & Controls
  // ==========================================

  public setMicGated(gated: boolean) {
    this.isMicGated = gated;
  }

  public isConnected(): boolean {
    const isSocketOrSessionActive = this.isUsingWebSocketProxy
      ? this.wsFallback !== null && this.wsFallback.readyState === WebSocket.OPEN
      : this.liveSession !== null;
    return (
      isSocketOrSessionActive &&
      this.status !== 'DISCONNECTED' &&
      this.status !== 'ERROR'
    );
  }

  public getStatus(): LiveConnectionStatus {
    return this.status;
  }

  public stopMicrophoneCapture() {
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    if (this.micProcessor) {
      this.micProcessor.disconnect();
      this.micProcessor = null;
    }
    if (this.micSource) {
      this.micSource.disconnect();
      this.micSource = null;
    }
    if (this.micMuteGain) {
      this.micMuteGain.disconnect();
      this.micMuteGain = null;
    }
    if (this.micAudioContext && this.micAudioContext.state !== 'closed') {
      this.micAudioContext.close().catch(() => {});
      this.micAudioContext = null;
    }
  }

  public disconnect() {
    this.stopAudioPlayback();
    this.stopMicrophoneCapture();

    if (this.liveSession) {
      try {
        this.liveSession.close();
      } catch (_) {}
      this.liveSession = null;
    }

    if (this.wsFallback) {
      try {
        this.wsFallback.close();
      } catch (_) {}
      this.wsFallback = null;
    }

    if (this.playbackContext && this.playbackContext.state !== 'closed') {
      this.playbackContext.close().catch(() => {});
      this.playbackContext = null;
    }

    this.isUsingWebSocketProxy = false;
    this.updateStatus('DISCONNECTED');
  }

  // ==========================================
  // Internal Helpers
  // ==========================================

  private updateStatus(newStatus: LiveConnectionStatus) {
    this.status = newStatus;
    this.callbacks.onStatusChange?.(newStatus);
  }

  private handleError(err: string) {
    this.callbacks.onError?.(err);
  }

  private handleSessionEnded() {
    if (this.status !== 'DISCONNECTED') {
      this.updateStatus('DISCONNECTED');
    }
  }
}

export const geminiLiveService = GeminiLiveService.getInstance();
