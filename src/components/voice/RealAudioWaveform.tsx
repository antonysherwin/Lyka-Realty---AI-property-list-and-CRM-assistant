import React, { useEffect, useRef } from 'react';
import { audioAnalyser } from '../../services/voice/AudioAnalyserService';
import { AudioState } from '../../types';

interface RealAudioWaveformProps {
  audioState: AudioState;
  height?: number;
  isAiSpeaking?: boolean;
}

export const RealAudioWaveform: React.FC<RealAudioWaveformProps> = ({
  audioState,
  height = 56,
  isAiSpeaking = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    const buffer = new Uint8Array(64);
    let syntheticPhase = 0;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const width = canvas.width;
      const centerY = canvas.height / 2;

      // 1. If AI is speaking: render smooth cyan audio wave
      if (isAiSpeaking || audioState === 'AI_SPEAKING') {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.9)'; // sky blue AI speaking
        syntheticPhase += 0.12;

        const bars = 36;
        const barWidth = 3;
        const spacing = (width - bars * barWidth) / (bars - 1);

        for (let i = 0; i < bars; i++) {
          const offset = (i / bars) * Math.PI * 4;
          const amp = 18 * (0.3 + 0.7 * Math.abs(Math.sin(syntheticPhase + offset)));
          const barHeight = Math.max(3, amp);
          const x = i * (barWidth + spacing);
          const y = centerY - barHeight / 2;

          ctx.beginPath();
          ctx.roundRect(x, y, barWidth, barHeight, 2);
          ctx.fill();
        }
      }
      // 2. If Interrupted: show rose spike
      else if (audioState === 'AI_INTERRUPTED') {
        ctx.fillStyle = 'rgba(244, 63, 94, 0.95)'; // rose alert
        const bars = 36;
        const barWidth = 3;
        const spacing = (width - bars * barWidth) / (bars - 1);

        for (let i = 0; i < bars; i++) {
          const barHeight = Math.max(4, Math.random() * 26);
          const x = i * (barWidth + spacing);
          const y = centerY - barHeight / 2;
          ctx.beginPath();
          ctx.roundRect(x, y, barWidth, barHeight, 2);
          ctx.fill();
        }
      }
      // 3. Otherwise, render REAL MICROPHONE FREQUENCY DATA
      else {
        audioAnalyser.getFrequencyData(buffer);

        // Check if user is actually speaking vs silence
        const bars = 36;
        const barWidth = 3;
        const spacing = (width - bars * barWidth) / (bars - 1);

        let sum = 0;
        for (let i = 0; i < buffer.length; i++) {
          sum += buffer[i];
        }
        const avg = sum / buffer.length;
        const hasRealVoice = avg > 8;

        if (hasRealVoice || audioState === 'USER_SPEAKING') {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.95)'; // bright red when user speaks
        } else if (audioState === 'LISTENING') {
          ctx.fillStyle = 'rgba(52, 211, 153, 0.7)'; // emerald ready
        } else {
          ctx.fillStyle = 'rgba(100, 116, 139, 0.35)'; // slate idle / flat
        }

        for (let i = 0; i < bars; i++) {
          // Map bar to frequency bin
          const binIndex = Math.floor((i / bars) * (buffer.length / 2));
          const binValue = buffer[binIndex] || 0;

          // If silence, bar is nearly flat (1-3px), exactly as requested
          let barHeight = (binValue / 255) * (height - 8);
          if (barHeight < 2) barHeight = 2;

          const x = i * (barWidth + spacing);
          const y = centerY - barHeight / 2;

          ctx.beginPath();
          ctx.roundRect(x, y, barWidth, barHeight, 2);
          ctx.fill();
        }
      }

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [audioState, height, isAiSpeaking]);

  return (
    <div className="w-full flex items-center justify-center py-1">
      <canvas
        ref={canvasRef}
        width={360}
        height={height}
        className="w-full max-w-sm rounded"
      />
    </div>
  );
};
