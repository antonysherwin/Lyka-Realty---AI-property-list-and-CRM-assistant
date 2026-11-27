import React, { useState } from 'react';
import { FileCode2, Save, Send, RotateCcw, CheckCircle, AlertTriangle, Plus, Trash2 } from 'lucide-react';
import { ScriptConfig } from '../../types';

interface ScriptsViewProps {
  script: ScriptConfig;
  onSaveDraft: (draft: ScriptConfig) => void;
  onPublish: (script: ScriptConfig) => void;
  onReset: () => void;
}

export const ScriptsView: React.FC<ScriptsViewProps> = ({
  script,
  onSaveDraft,
  onPublish,
  onReset,
}) => {
  const [formData, setFormData] = useState<ScriptConfig>({ ...script });
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const handleFieldChange = (key: keyof ScriptConfig, val: any) => {
    setFormData((prev) => ({ ...prev, [key]: val, isDraft: true }));
    setHasUnsavedChanges(true);
  };

  const handleQuestionChange = (index: number, val: string) => {
    const updated = [...formData.qualificationQuestions];
    updated[index] = val;
    handleFieldChange('qualificationQuestions', updated);
  };

  const handleSaveDraft = () => {
    onSaveDraft(formData);
    setHasUnsavedChanges(false);
    setSuccessBanner('Draft version saved locally. Active calls will continue using the Published version.');
    setTimeout(() => setSuccessBanner(null), 3500);
  };

  const handlePublish = () => {
    const published: ScriptConfig = {
      ...formData,
      version: `v2.${Math.floor(Math.random() * 90) + 10} (Production)`,
      lastUpdated: new Date().toISOString(),
      publishedBy: 'Compliance & Quality Lead',
      isDraft: false,
    };
    setFormData(published);
    onPublish(published);
    setHasUnsavedChanges(false);
    setSuccessBanner(`Script version ${published.version} published to active outbound dialer!`);
    setTimeout(() => setSuccessBanner(null), 4000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header bar */}
      <div className="bg-white border border-[#EDE3EA] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-xl font-serif font-bold text-[#2B0F22] tracking-tight">AI Script Studio</h2>
            <span className="text-xs font-mono font-bold text-[#B98A2E] bg-[#FBF3E0] px-2.5 py-0.5 rounded-full border border-[#E6C27A]/40">
              {formData.version}
            </span>
            {formData.isDraft && (
              <span className="text-xs font-mono font-bold text-[#92400E] bg-[#FEF7EC] px-2.5 py-0.5 rounded-full border border-[#FCE1B6]">
                UNPUBLISHED DRAFT
              </span>
            )}
          </div>
          <p className="text-xs text-[#6B5563]">
            Approved conversation flows, 5 qualification questions, and approved objection responses.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={onReset}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] text-[#6B5563] hover:text-[#2B0F22] text-xs font-medium border border-[#EDE3EA] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Default</span>
          </button>
          <button
            onClick={handleSaveDraft}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] text-[#B98A2E] text-xs font-bold border border-[#EDE3EA] transition-colors cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-[#B98A2E]" />
            <span>Save Draft</span>
          </button>
          <button
            onClick={handlePublish}
            className="staff-btn-gold shimmer-active flex items-center gap-1.5 px-5 py-2 text-xs font-bold shadow-xs transition-all cursor-pointer active:scale-95"
          >
            <Send className="w-3.5 h-3.5 text-[#2E0D25]" />
            <span>Publish Script</span>
          </button>
        </div>
      </div>

      {successBanner && (
        <div className="bg-[#E8F8F0] border border-[#A6E8C8] rounded-2xl p-4 text-xs text-[#166534] font-medium flex items-center gap-2.5 shadow-2xs">
          <CheckCircle className="w-4 h-4 text-[#1FA971] shrink-0" />
          <span>{successBanner}</span>
        </div>
      )}

      {/* Editor Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Col: Opening & Permission */}
        <div className="space-y-5">
          {/* Opening Greeting */}
          <div className="bg-white border border-[#EDE3EA] rounded-2xl p-5 space-y-2.5 shadow-sm">
            <label className="block text-xs font-serif font-bold text-[#2B0F22]">
              1. Opening Identity Verification Script
            </label>
            <p className="text-[11px] text-[#6B5563]">
              Must clearly establish recipient identity without assuming.
            </p>
            <textarea
              rows={2}
              value={formData.openingScript}
              onChange={(e) => handleFieldChange('openingScript', e.target.value)}
              className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl p-3 text-xs text-[#2B0F22] focus:outline-none focus:border-[#D4A24C] font-sans"
            />
          </div>

          {/* AI Disclosure & Permission Request */}
          <div className="bg-white border border-[#EDE3EA] rounded-2xl p-5 space-y-2.5 shadow-sm">
            <label className="block text-xs font-serif font-bold text-[#2B0F22]">
              2. Permission Request &amp; AI Identification (Mandatory)
            </label>
            <p className="text-[11px] text-[#6B5563]">
              Must state clearly: "I'm an AI assistant calling from Lyka Realty" and ask permission to continue.
            </p>
            <textarea
              rows={3}
              value={formData.permissionRequest}
              onChange={(e) => handleFieldChange('permissionRequest', e.target.value)}
              className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl p-3 text-xs text-[#2B0F22] focus:outline-none focus:border-[#D4A24C] font-sans"
            />
          </div>

          {/* Closing & Opt-out Scripts */}
          <div className="bg-white border border-[#EDE3EA] rounded-2xl p-5 space-y-3.5 shadow-sm">
            <label className="block text-xs font-serif font-bold text-[#2B0F22]">
              3. Closing &amp; Safety Endings
            </label>
            <div>
              <span className="text-[11px] text-[#6B5563] font-medium block mb-1">Standard Polite Closing:</span>
              <input
                type="text"
                value={formData.closingScript}
                onChange={(e) => handleFieldChange('closingScript', e.target.value)}
                className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-xs text-[#2B0F22] focus:outline-none focus:border-[#D4A24C]"
              />
            </div>
            <div>
              <span className="text-[11px] text-[#991B1B] font-medium block mb-1">Opt-Out Immediate Closing:</span>
              <input
                type="text"
                value={formData.optOutClosing}
                onChange={(e) => handleFieldChange('optOutClosing', e.target.value)}
                className="w-full bg-[#FEECEE] border border-[#FDB8BF] rounded-xl px-3 py-2 text-xs text-[#991B1B] focus:outline-none focus:border-[#E5484D]"
              />
            </div>
            <div>
              <span className="text-[11px] text-[#B98A2E] font-medium block mb-1">Human Handoff Closing:</span>
              <input
                type="text"
                value={formData.humanHandoffClosing}
                onChange={(e) => handleFieldChange('humanHandoffClosing', e.target.value)}
                className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-xs text-[#2B0F22] focus:outline-none focus:border-[#D4A24C]"
              />
            </div>
          </div>
        </div>

        {/* Right Col: 5 Qualification Questions & Objections */}
        <div className="space-y-5">
          {/* Max 5 Questions */}
          <div className="bg-white border border-[#EDE3EA] rounded-2xl p-5 space-y-3.5 shadow-sm">
            <div className="flex items-center justify-between">
              <label className="text-xs font-serif font-bold text-[#2B0F22]">
                4. Five Qualification Questions (Strict Max 5 Rule)
              </label>
              <span className="text-[10px] font-mono text-[#166534] bg-[#E8F8F0] px-2.5 py-0.5 rounded-full border border-[#A6E8C8] font-bold">
                5 / 5 Configured
              </span>
            </div>

            <div className="space-y-2.5">
              {formData.qualificationQuestions.map((q, idx) => (
                <div key={idx} className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#FAF2F7] text-[#4E1A3D] border border-[#EDE3EA] flex items-center justify-center font-mono text-[10px] font-bold shrink-0 mt-1">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={q}
                    onChange={(e) => handleQuestionChange(idx, e.target.value)}
                    className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-xs text-[#2B0F22] focus:outline-none focus:border-[#D4A24C]"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Approved Objection Handling Responses */}
          <div className="bg-white border border-[#EDE3EA] rounded-2xl p-5 space-y-3.5 shadow-sm">
            <label className="block text-xs font-serif font-bold text-[#2B0F22]">
              5. Approved Objection Responses (Section 15 Safety Compliance)
            </label>
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {formData.objectionResponses.map((item, idx) => (
                <div key={idx} className="bg-[#FAF7F9] p-3 rounded-xl border border-[#EDE3EA] space-y-1 text-xs">
                  <div className="text-[#B98A2E] font-bold text-[11px]">
                    Customer: "{item.trigger}"
                  </div>
                  <div className="text-[#2B0F22] italic text-[11px] leading-relaxed">
                    AI Response: "{item.response}"
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
