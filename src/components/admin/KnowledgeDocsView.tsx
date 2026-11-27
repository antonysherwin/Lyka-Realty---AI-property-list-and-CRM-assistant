import React, { useState } from 'react';
import { KnowledgeDocumentRecord } from '../../types/property';
import { INITIAL_KNOWLEDGE_DOCUMENTS } from '../../services/sampleInventory';
import {
  FileText,
  Plus,
  Trash2,
  CheckCircle2,
  UploadCloud,
  FileCheck,
  Search,
  BookOpen,
} from 'lucide-react';

interface KnowledgeDocsViewProps {
  onToast: (msg: string) => void;
}

export const KnowledgeDocsView: React.FC<KnowledgeDocsViewProps> = ({ onToast }) => {
  const [docs, setDocs] = useState<KnowledgeDocumentRecord[]>(INITIAL_KNOWLEDGE_DOCUMENTS);
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<KnowledgeDocumentRecord['document_type']>('developer_faq');
  const [newContent, setNewContent] = useState('');

  const handleAddDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;

    const created: KnowledgeDocumentRecord = {
      document_id: 'doc-' + Date.now(),
      title: newTitle,
      document_type: newType,
      content: newContent,
      source: 'Admin RAG Upload',
      processing_status: 'indexed',
      access_permissions: ['public', 'staff'],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setDocs((prev) => [created, ...prev]);
    setIsAdding(false);
    setNewTitle('');
    setNewContent('');
    onToast(`Document "${created.title}" uploaded and indexed into knowledge base.`);
  };

  const handleDeleteDoc = (id: string) => {
    setDocs((prev) => prev.filter((d) => d.document_id !== id));
    onToast('Document removed from knowledge base index.');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-white border border-[#EDE3EA] shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <BookOpen className="w-5 h-5 text-[#B98A2E]" />
            <h2 className="text-xl font-serif font-bold text-[#2B0F22] tracking-tight">RAG Knowledge Documents</h2>
            <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-[#FAF2F7] text-[#4E1A3D] border border-[#EDE3EA] font-semibold">
              {docs.length} Documents Indexed
            </span>
          </div>
          <p className="text-xs text-[#6B5563]">
            Unstructured developer brochures, investment FAQs, payment plan terms, and legal policies used by AI.
          </p>
        </div>

        <button
          onClick={() => setIsAdding(true)}
          className="staff-btn-gold shimmer-active flex items-center gap-2 px-5 py-2.5 text-xs font-bold shadow-xs transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#2E0D25]" />
          <span>Upload Knowledge Doc</span>
        </button>
      </div>

      {/* Add Form */}
      {isAdding && (
        <form
          onSubmit={handleAddDoc}
          className="p-6 rounded-2xl bg-white border border-[#D4A24C] space-y-4 shadow-md animate-in slide-in-from-top duration-200"
        >
          <h3 className="text-sm font-serif font-bold text-[#2B0F22] flex items-center gap-2">
            <UploadCloud className="w-4 h-4 text-[#B98A2E]" />
            Add Document to RAG Pipeline
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="text-[#2B0F22] font-semibold">Document Title *</label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Dubai Golden Visa Investment Rules 2026"
                className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-[#2B0F22] placeholder-[#9A8794] focus:outline-none focus:border-[#D4A24C]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[#2B0F22] font-semibold">Document Type</label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as any)}
                className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl px-3 py-2 text-[#2B0F22] focus:outline-none focus:border-[#D4A24C]"
              >
                <option value="developer_faq">Developer FAQ</option>
                <option value="payment_guide">Payment Guide</option>
                <option value="brochure">Project Brochure</option>
                <option value="floorplan_spec">Floorplan Spec</option>
                <option value="compliance_rule">Compliance Rule</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5 text-xs">
            <label className="text-[#2B0F22] font-semibold">Text Content / Knowledge Extract *</label>
            <textarea
              rows={4}
              required
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="Paste brochure passages, payment milestones, or FAQs to be indexed..."
              className="w-full bg-[#FAF7F9] border border-[#EDE3EA] rounded-xl p-3 text-[#2B0F22] placeholder-[#9A8794] focus:outline-none focus:border-[#D4A24C] font-mono text-xs"
            />
          </div>

          <div className="flex justify-end gap-2.5 text-xs pt-1">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-4 py-2 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] text-[#2B0F22] border border-[#EDE3EA] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="staff-btn-gold px-5 py-2 text-xs font-bold shadow-xs cursor-pointer"
            >
              Index Document
            </button>
          </div>
        </form>
      )}

      {/* Docs List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {docs.map((d) => (
          <div
            key={d.document_id}
            className="p-5 rounded-2xl bg-white border border-[#EDE3EA] hover:border-[#D4A24C] flex flex-col justify-between space-y-3.5 transition-all shadow-xs hover:shadow-sm"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#FBF3E0] border border-[#E6C27A]/50 text-[#B98A2E]">
                  {d.document_type.replace('_', ' ')}
                </span>
                <span className="flex items-center gap-1 text-[10px] text-[#166534] font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#1FA971]" />
                  Indexed
                </span>
              </div>
              <h4 className="font-bold text-[#2B0F22] text-sm tracking-tight line-clamp-2">{d.title}</h4>
              <p className="text-xs text-[#6B5563] mt-2.5 line-clamp-4 leading-relaxed font-mono text-[11px] bg-[#FAF7F9] p-3 rounded-xl border border-[#EDE3EA]">
                {d.content}
              </p>
            </div>

            <div className="pt-2.5 border-t border-[#EDE3EA] flex items-center justify-between text-xs text-[#9A8794]">
              <span>{d.source}</span>
              <button
                onClick={() => handleDeleteDoc(d.document_id)}
                className="p-1.5 rounded-lg hover:bg-[#FEECEE] text-[#9A8794] hover:text-[#991B1B] transition-colors cursor-pointer"
                title="Delete Document"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
