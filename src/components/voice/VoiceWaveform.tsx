import React, { useEffect, useRef } from 'react';

interface VoiceWaveformProps {
  state: 'idle' | 'listening' | 'thinking' | 'speaking' | 'interrupted';
  height?: number;
  audioLevel?: number; // 0 to 100 representing live mic volume
}

export const VoiceWaveform: React.FC<VoiceWaveformProps> = ({
  state,
  height = 50,
  audioLevel = 0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let phase = 0;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const width = canvas.width;
      const centerY = canvas.height / 2;

      let color = 'rgba(100, 116, 139, 0.4)'; // slate idle
      let amplitude = 4;
      const bars = 36;

      if (state === 'speaking') {
        color = 'rgba(56, 189, 248, 0.9)'; // sky blue AI speaking
        amplitude = 18;
      } else if (state === 'listening') {
        color = audioLevel > 5 ? 'rgba(52, 211, 153, 0.95)' : 'rgba(52, 211, 153, 0.6)'; // emerald listening to customer
        amplitude = Math.max(8, (audioLevel / 100) * 32);
      } else if (state === 'thinking') {
        color = 'rgba(251, 191, 36, 0.9)'; // amber thinking
        amplitude = 9;
      } else if (state === 'interrupted') {
        color = 'rgba(244, 63, 94, 0.9)'; // rose interrupted
        amplitude = 22;
      }

      ctx.fillStyle = color;

      const barWidth = 3;
      const spacing = (width - bars * barWidth) / (bars - 1);

      for (let i = 0; i < bars; i++) {
        const offset = (i / bars) * Math.PI * 4;
        let dynamicAmp = amplitude;

        if (state === 'speaking') {
          dynamicAmp = amplitude * (0.3 + 0.7 * Math.abs(Math.sin(phase + offset)));
        } else if (state === 'listening') {
          if (audioLevel > 5) {
            dynamicAmp = amplitude * (0.4 + 0.6 * Math.abs(Math.sin(phase * 2 + offset * 1.5)));
          } else {
            dynamicAmp = amplitude * (0.4 + 0.6 * Math.abs(Math.cos(phase * 1.5 + offset * 1.2)));
          }
        } else if (state === 'thinking') {
          dynamicAmp = amplitude * (0.5 + 0.5 * Math.sin(phase * 2 + offset));
        } else if (state === 'interrupted') {
          dynamicAmp = amplitude * (0.8 + 0.2 * Math.random());
        }

        const barHeight = Math.max(3, dynamicAmp * 1.5);
        const x = i * (barWidth + spacing);
        const y = centerY - barHeight / 2;

        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 2);
        ctx.fill();
      }

      phase += state === 'thinking' ? 0.08 : state === 'speaking' ? 0.12 : 0.06;
      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [state, audioLevel]);

  return (
    <div className="w-full flex items-center justify-center py-2">
      <canvas
        ref={canvasRef}
        width={320}
        height={height}
        className="w-full max-w-sm rounded"
      />
    </div>
  );
};
