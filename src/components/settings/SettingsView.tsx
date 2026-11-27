import React, { useState } from 'react';
import { Sliders, Cpu, Save, RotateCcw, ShieldCheck, CheckCircle2, Server, Globe } from 'lucide-react';
import { SystemSettings } from '../../types';

interface SettingsViewProps {
  settings: SystemSettings;
  onSaveSettings: (settings: SystemSettings) => void;
  onResetDemoData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onSaveSettings,
  onResetDemoData,
}) => {
  const [formData, setFormData] = useState<SystemSettings>({ ...settings });
  const [savedBanner, setSavedBanner] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(formData);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl animate-in fade-in duration-200">
      {/* Header */}
      <div className="bg-white border border-[#EDE3EA] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div>
          <h2 className="text-xl font-serif font-bold text-[#2B0F22] tracking-tight">System &amp; Telephony Adapter Settings</h2>
          <p className="text-xs text-[#6B5563] mt-0.5">
            Configure dialer parameters, calling hours, telephony provider interfaces, and demo data state.
          </p>
        </div>

        <button
          onClick={onResetDemoData}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FEECEE] hover:bg-[#fed7db] text-[#991B1B] text-xs font-semibold border border-[#FDB8BF] cursor-pointer transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#E5484D]" />
          <span>Reset All Demo Data</span>
        </button>
      </div>

      {savedBanner && (
        <div className="bg-[#E8F8F0] border border-[#A6E8C8] rounded-2xl p-4 text-xs text-[#166534] font-medium flex items-center gap-2.5 shadow-2xs">
          <CheckCircle2 className="w-4 h-4 text-[#1FA971]" />
          <span>Dialer settings saved successfully!</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Telephony Adapter Interface Architecture (Section 57) */}
        <div className="bg-white border border-[#EDE3EA] rounded-2xl p-6 space-y-4 shadow-sm">
          <div className="flex items-center gap-2 border-b border-[#EDE3EA] pb-3">
            <Cpu className="w-4 h-4 text-[#B98A2E]" />
            <h3 className="text-sm font-serif font-bold text-[#2B0F22]">Telephony Provider Architecture (Adapter Pattern)</h3>
          </div>

          <p className="text-xs text-[#6B5563] leading-relaxed">
            The application is decoupled from the dialer engine via the <code className="text-[#B98A2E] bg-[#FAF7F9] px-1.5 py-0.5 rounded border border-[#EDE3EA] font-mono">TelephonyAdapter</code> interface.
            You can swap providers without modifying frontend or scoring components.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
            <label
              className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                formData.telephonyProvider === 'simulated'
                  ? 'bg-[#FAF2F7] border-[#D4A24C] shadow-sm'
                  : 'bg-[#FAF7F9] border-[#EDE3EA] hover:border-[#DEC9D7]'
              }`}
            >
              <input
                type="radio"
                name="provider"
                value="simulated"
                checked={formData.telephonyProvider === 'simulated'}
                onChange={() => setFormData({ ...formData, telephonyProvider: 'simulated' })}
                className="hidden"
              />
              <div className="font-bold text-xs flex items-center gap-2 text-[#2B0F22]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#1FA971] live-pulse-dot" />
                SimulatedTelephonyAdapter
              </div>
              <p className="text-[11px] text-[#6B5563] mt-1.5 leading-normal">
                Active testbed with browser Web Speech synthesis, mic capture, and persona engine.
              </p>
            </label>

            <label
              className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                formData.telephonyProvider === 'twilio'
                  ? 'bg-[#FAF2F7] border-[#D4A24C] shadow-sm'
                  : 'bg-[#FAF7F9] border-[#EDE3EA] hover:border-[#DEC9D7]'
              }`}
            >
              <input
                type="radio"
                name="provider"
                value="twilio"
                checked={formData.telephonyProvider === 'twilio'}
                onChange={() => setFormData({ ...formData, telephonyProvider: 'twilio' })}
                className="hidden"
              />
              <div className="font-bold text-xs flex items-center gap-2 text-[#2B0F22]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#9A8794]" />
                Twilio Media Streams
              </div>
              <p className="text-[11px] text-[#6B5563] mt-1.5 leading-normal">
                Bi-directional WebSocket streaming ready for production Twilio trunking.
              </p>
            </label>

            <label
              className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                formData.telephonyProvider === 'vonage'
                  ? 'bg-[#FAF2F7] border-[#D4A24C] shadow-sm'
                  : 'bg-[#FAF7F9] border-[#EDE3EA] hover:border-[#DEC9D7]'
              }`}
            >
              <input
                type="radio"
                name="provider"
                value="vonage"
                checked={formData.telephonyProvider === 'vonage'}
                onChange={() => setFormData({ ...formData, telephonyProvider: 'vonage' })}
                className="hidden"
              />
              <div className="font-bold text-xs flex items-center gap-2 text-[#2B0F22]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#9A8794]" />
                Vonage Voice API
              </div>
              <p className="text-[11px] text-[#6B5563] mt-1.5 leading-normal">
                NCCO WebSocket voice bridge ready for regional UAE numbers.
              </p>
            </label>
          </div>
        </div>

        {/* Speech Recognition Language (Section 18) */}
        <div className="bg-white border border-[#EDE3EA] rounded-2xl p-6 space-y-4 text-xs shadow-sm">
          <div className="flex items-center gap-2 border-b border-[#EDE3EA] pb-3">
            <Globe className="w-4 h-4 text-[#B98A2E]" />
            <h3 className="text-sm font-serif font-bold text-[#2B0F22]">Speech Recognition Language (Section 18)</h3>
          </div>

          <div className="max-w-md space-y-2">
            <label className="block text-[#6B5563] font-semibold">Default Call Language</label>
            <select
              value={formData.speechLanguage || 'en-US'}
              onChange={(e) => setFormData({ ...formData, speechLanguage: e.target.value as any })}
              className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-[#2B0F22] font-mono cursor-pointer focus:outline-none focus:border-[#D4A24C]"
            >
              <option value="en-US">English (US) - Production Default</option>
              <option value="en-IN">English (India) - en-IN</option>
              <option value="hi-IN">Hindi (India) - hi-IN</option>
              <option value="ta-IN">Tamil (India) - ta-IN</option>
            </select>
            <p className="text-[11px] text-[#9A8794]">
              Configures the default locale for both Web Speech Recognition and Text-To-Speech synthesis. English is standard MVP default.
            </p>
          </div>
        </div>

        {/* Operating Rules & Timing */}
        <div className="bg-white border border-[#EDE3EA] rounded-2xl p-6 space-y-4 text-xs shadow-sm">
          <div className="flex items-center gap-2 border-b border-[#EDE3EA] pb-3">
            <Sliders className="w-4 h-4 text-[#B98A2E]" />
            <h3 className="text-sm font-serif font-bold text-[#2B0F22]">Calling Hours &amp; Queue Timers</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-[#6B5563] font-semibold mb-1.5">Calling Hours Start (Local)</label>
              <input
                type="time"
                value={formData.callingHoursStart}
                onChange={(e) => setFormData({ ...formData, callingHoursStart: e.target.value })}
                className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-[#2B0F22] font-mono focus:outline-none focus:border-[#D4A24C]"
              />
            </div>

            <div>
              <label className="block text-[#6B5563] font-semibold mb-1.5">Calling Hours End (Local)</label>
              <input
                type="time"
                value={formData.callingHoursEnd}
                onChange={(e) => setFormData({ ...formData, callingHoursEnd: e.target.value })}
                className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-[#2B0F22] font-mono focus:outline-none focus:border-[#D4A24C]"
              />
            </div>

            <div>
              <label className="block text-[#6B5563] font-semibold mb-1.5">Max Retries for No Answer</label>
              <input
                type="number"
                min={1}
                max={5}
                value={formData.maxRetries}
                onChange={(e) => setFormData({ ...formData, maxRetries: Number(e.target.value) })}
                className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-[#2B0F22] font-mono focus:outline-none focus:border-[#D4A24C]"
              />
            </div>

            <div>
              <label className="block text-[#6B5563] font-semibold mb-1.5">Delay Between Calls (sec)</label>
              <input
                type="number"
                min={1}
                max={60}
                value={formData.delayBetweenCallsSeconds}
                onChange={(e) =>
                  setFormData({ ...formData, delayBetweenCallsSeconds: Number(e.target.value) })
                }
                className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-[#2B0F22] font-mono focus:outline-none focus:border-[#D4A24C]"
              />
            </div>
          </div>
        </div>

        {/* AI Latency SLA Target */}
        <div className="bg-white border border-[#EDE3EA] rounded-2xl p-6 space-y-4 text-xs shadow-sm">
          <div className="flex items-center gap-2 border-b border-[#EDE3EA] pb-3">
            <Server className="w-4 h-4 text-[#B98A2E]" />
            <h3 className="text-sm font-serif font-bold text-[#2B0F22]">SLA Performance Target</h3>
          </div>

          <div className="max-w-xs space-y-1.5">
            <label className="block text-[#6B5563] font-semibold">Max AI Reply Delay Target (ms)</label>
            <input
              type="number"
              step={100}
              min={500}
              max={3000}
              value={formData.aiReplyDelayTargetMs}
              onChange={(e) =>
                setFormData({ ...formData, aiReplyDelayTargetMs: Number(e.target.value) })
              }
              className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-[#2B0F22] font-mono focus:outline-none focus:border-[#D4A24C]"
            />
            <p className="text-[11px] text-[#9A8794]">Target: &lt; 1,500 ms for natural human conversation.</p>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="staff-btn-gold shimmer-active flex items-center gap-2 px-6 py-3 text-xs font-bold shadow-md transition-all cursor-pointer active:scale-95"
          >
            <Save className="w-4 h-4 text-[#2E0D25]" />
            <span>Save All Configuration</span>
          </button>
        </div>
      </form>
    </div>
  );
};
