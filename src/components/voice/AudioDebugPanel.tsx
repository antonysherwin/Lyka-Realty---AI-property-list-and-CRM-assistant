import React from 'react';
import {
  X,
  Terminal,
  Volume2,
  Mic,
  ShieldAlert,
  Headphones,
  Sliders,
  Sparkles,
  Gauge,
  Clock,
  Radio,
} from 'lucide-react';
import { AudioState, AudioOutputMode, MicSensitivity, MicGateState } from '../../types';
import { VADMetrics } from '../../services/voice/AudioAnalyserService';

interface AudioDebugPanelProps {
  isOpen: boolean;
  onClose: () => void;
  audioState: AudioState;
  micConnected: boolean;
  micPermission: 'granted' | 'prompt' | 'denied' | 'unknown';
  speechRecActive: boolean;
  audioLevel: number;
  interimTranscript: string;
  lastFinalTranscript: string;
  geminiStatus: 'CONNECTED' | 'ERROR';
  ttsStatus: 'READY' | 'PLAYING';
  responseLatencyMs: number;
  vadMetrics?: VADMetrics;
  audioMode?: AudioOutputMode;
  onAudioModeChange?: (mode: AudioOutputMode) => void;
  sensitivity?: MicSensitivity;
  onSensitivityChange?: (s: MicSensitivity) => void;
  postTtsCooldownMs?: number;
  onCooldownChange?: (ms: number) => void;
  onCalibrateNoiseFloor?: () => void;
}

export const AudioDebugPanel: React.FC<AudioDebugPanelProps> = ({
  isOpen,
  onClose,
  audioState,
  micConnected,
  micPermission,
  speechRecActive,
  audioLevel,
  interimTranscript,
  lastFinalTranscript,
  geminiStatus,
  ttsStatus,
  responseLatencyMs,
  vadMetrics,
  audioMode = 'speaker',
  onAudioModeChange,
  sensitivity = 'auto',
  onSensitivityChange,
  postTtsCooldownMs = 400,
  onCooldownChange,
  onCalibrateNoiseFloor,
}) => {
  if (!isOpen) return null;

  const gateState: MicGateState = vadMetrics?.gateState || (ttsStatus === 'PLAYING' ? 'MIC_GATED' : 'MIC_OPEN');

  return (
    <div className="bg-slate-950/95 border border-cyan-500/40 rounded-xl p-4 text-xs font-mono text-slate-300 shadow-2xl space-y-3 animate-in fade-in duration-150">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <div className="flex items-center gap-2 text-cyan-400 font-bold">
          <Terminal className="w-4 h-4" />
          <span>Real Microphone &amp; Audio Gate Diagnostics</span>
        </div>
        <div className="flex items-center gap-2">
          {onCalibrateNoiseFloor && (
            <button
              onClick={onCalibrateNoiseFloor}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-cyan-950 hover:bg-cyan-900 border border-cyan-700/60 text-cyan-300 text-[11px] cursor-pointer transition-colors"
              title="Calibrate microphone to ambient room noise floor"
            >
              <Gauge className="w-3.5 h-3.5" />
              <span>Calibrate Room Mic</span>
            </button>
          )}
          <button
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Grid 1: Hardware & Connectivity */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
          <span className="text-[10px] text-slate-400 block">Microphone Device</span>
          <span
            className={`font-bold text-xs ${
              micConnected ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {micConnected ? 'CONNECTED' : 'DISCONNECTED'}
          </span>
        </div>

        <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
          <span className="text-[10px] text-slate-400 block">Permission Status</span>
          <span
            className={`font-bold text-xs ${
              micPermission === 'granted'
                ? 'text-emerald-400'
                : micPermission === 'denied'
                ? 'text-rose-400'
                : 'text-amber-400'
            }`}
          >
            {micPermission.toUpperCase()}
          </span>
        </div>

        <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
          <span className="text-[10px] text-slate-400 block">Speech Recognition</span>
          <span
            className={`font-bold text-xs ${
              speechRecActive ? 'text-cyan-400 animate-pulse' : 'text-slate-400'
            }`}
          >
            {speechRecActive ? 'ACTIVE (Listening)' : 'IDLE / GATED'}
          </span>
        </div>

        <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
          <span className="text-[10px] text-slate-400 block">Audio Input Level</span>
          <div className="flex items-center gap-1.5 mt-0.5">
            <div className="w-16 bg-slate-800 h-2 rounded-full overflow-hidden">
              <div
                className={`h-full ${audioLevel > 18 ? 'bg-emerald-400' : 'bg-cyan-400'}`}
                style={{ width: `${audioLevel}%` }}
              />
            </div>
            <span className="text-white font-bold">{audioLevel}/100</span>
          </div>
        </div>
      </div>

      {/* Grid 2: Audio Gate & Noise Floor Metrics (New Section) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
          <span className="text-[10px] text-slate-400 block flex items-center gap-1">
            <ShieldAlert className="w-3 h-3 text-cyan-400" />
            <span>Audio Gate State</span>
          </span>
          <span
            className={`font-bold text-xs ${
              gateState === 'MIC_GATED'
                ? 'text-amber-400'
                : gateState === 'POST_TTS_COOLDOWN'
                ? 'text-purple-400 animate-pulse'
                : 'text-emerald-400'
            }`}
          >
            {gateState === 'MIC_GATED'
              ? 'MIC_GATED (AI Speaking)'
              : gateState === 'POST_TTS_COOLDOWN'
              ? 'POST_TTS_COOLDOWN'
              : 'MIC_OPEN (Listening)'}
          </span>
        </div>

        <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
          <span className="text-[10px] text-slate-400 block">Ambient Noise Floor</span>
          <span className="font-bold text-xs text-cyan-300">
            {vadMetrics?.ambientNoiseFloorDb ?? -52} dB
          </span>
          <span className="text-[9px] text-slate-500 block">Baseline Room Noise</span>
        </div>

        <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
          <span className="text-[10px] text-slate-400 block">Speech Threshold</span>
          <span className="font-bold text-xs text-emerald-400">
            {vadMetrics?.speechThresholdDb ?? -38} dB
          </span>
          <span className="text-[9px] text-slate-500 block">
            Current: {vadMetrics?.currentDecibels ?? -90} dB
          </span>
        </div>

        <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
          <span className="text-[10px] text-slate-400 block">Barge-In Interrupt Req</span>
          <span className="font-bold text-xs text-rose-400">
            {vadMetrics?.interruptThresholdDb ?? -24} dB
          </span>
          <span className="text-[9px] text-slate-500 block">
            Confidence: {vadMetrics?.interruptionConfidencePct ?? 0}%
          </span>
        </div>
      </div>

      {/* Grid 3: Hardware Tuning Controls (Speaker vs Headphones, Sensitivity, Safety Delay) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800/80">
        <div>
          <label className="text-[10px] text-slate-400 block mb-1 flex items-center gap-1 font-semibold">
            {audioMode === 'speaker' ? <Volume2 className="w-3 h-3 text-cyan-400" /> : <Headphones className="w-3 h-3 text-cyan-400" />}
            <span>Output Mode (Echo Margin):</span>
          </label>
          <div className="flex items-center gap-1">
            <button
              onClick={() => onAudioModeChange?.('speaker')}
              className={`flex-1 py-1 rounded text-[11px] font-bold cursor-pointer transition-all ${
                audioMode === 'speaker'
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              🔊 Speaker (+6dB Gate)
            </button>
            <button
              onClick={() => onAudioModeChange?.('headphones')}
              className={`flex-1 py-1 rounded text-[11px] font-bold cursor-pointer transition-all ${
                audioMode === 'headphones'
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              🎧 Headphones
            </button>
          </div>
        </div>

        <div>
          <label className="text-[10px] text-slate-400 block mb-1 flex items-center gap-1 font-semibold">
            <Sliders className="w-3 h-3 text-cyan-400" />
            <span>Mic Sensitivity:</span>
          </label>
          <div className="grid grid-cols-4 gap-1">
            {(['auto', 'low', 'medium', 'high'] as MicSensitivity[]).map((sens) => (
              <button
                key={sens}
                onClick={() => onSensitivityChange?.(sens)}
                className={`py-1 rounded text-[10px] uppercase font-bold cursor-pointer transition-all ${
                  sensitivity === sens
                    ? 'bg-cyan-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {sens}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-[10px] text-slate-400 block mb-1 flex items-center gap-1 font-semibold">
            <Clock className="w-3 h-3 text-cyan-400" />
            <span>Post-TTS Cooldown Buffer:</span>
          </label>
          <div className="grid grid-cols-3 gap-1">
            {[300, 400, 500].map((ms) => (
              <button
                key={ms}
                onClick={() => onCooldownChange?.(ms)}
                className={`py-1 rounded text-[10px] font-mono font-bold cursor-pointer transition-all ${
                  postTtsCooldownMs === ms
                    ? 'bg-cyan-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {ms}ms
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid 4: Live Transcripts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
        <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
          <span className="text-[10px] text-slate-400 block mb-1">
            Live Interim Transcript (Transcribing customer speech):
          </span>
          <div className="text-cyan-300 italic min-h-[1.5rem] bg-slate-950 p-1.5 rounded text-[11px]">
            {interimTranscript || '(Awaiting speech...)'}
          </div>
        </div>

        <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
          <span className="text-[10px] text-slate-400 block mb-1">
            Last Finalized Customer Text:
          </span>
          <div className="text-emerald-300 min-h-[1.5rem] bg-slate-950 p-1.5 rounded text-[11px]">
            {lastFinalTranscript || '(None yet)'}
          </div>
        </div>
      </div>
    </div>
  );
};
