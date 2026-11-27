import React, { useState } from 'react';
import { UserRole } from '../../types';
import { Shield, Lock, ArrowRight, UserCheck, CheckCircle2, KeyRound, Building2 } from 'lucide-react';

interface AdminAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticate: (role: UserRole) => void;
}

export const AdminAuthModal: React.FC<AdminAuthModalProps> = ({
  isOpen,
  onClose,
  onAuthenticate,
}) => {
  const [pin, setPin] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>('Admin');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Default staff PIN or role quick login
    if (pin === 'lyka2026' || pin === 'admin' || pin === '1234' || pin === '') {
      onAuthenticate(selectedRole);
    } else {
      setErrorMsg('Invalid staff passcode. (Hint: Use default "lyka2026" or Quick Access)');
    }
  };

  const handleQuickLogin = (role: UserRole) => {
    onAuthenticate(role);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white border border-[#EDE3EA] rounded-3xl shadow-2xl overflow-hidden text-[#2B0F22] p-7 space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-tr from-[#3B1230] to-[#662450] p-1 mx-auto flex items-center justify-center shadow-lg shadow-[#3B1230]/20">
            <div className="w-full h-full bg-white/10 rounded-[12px] flex items-center justify-center">
              <Shield className="w-7 h-7 text-[#E6C27A]" />
            </div>
          </div>
          <h3 className="font-serif font-bold text-2xl text-[#2B0F22] tracking-tight">Staff Portal Access</h3>
          <p className="text-xs text-[#6B5563] max-w-xs mx-auto leading-relaxed">
            Authorized staff verification for CRM Dashboard, Inventory Management, and AI Cold-Calling Agent
          </p>
        </div>

        {/* Quick Role Selection */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-[#2B0F22] uppercase tracking-wider block text-left">
            Select Staff Role:
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(['Admin', 'Sales Leader', 'Sales Agent'] as UserRole[]).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setSelectedRole(role)}
                className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  selectedRole === role
                    ? 'bg-[#FBF3E0] border-[#D4A24C] text-[#B98A2E] shadow-sm'
                    : 'bg-[#FAF7F9] border-[#EDE3EA] text-[#6B5563] hover:border-[#D4A24C]/40 hover:text-[#2B0F22]'
                }`}
              >
                {role}
              </button>
            ))}
          </div>
        </div>

        {/* PIN Form */}
        <form onSubmit={handlePinSubmit} className="space-y-3.5">
          <div className="space-y-1.5 text-left">
            <label className="text-xs font-bold text-[#2B0F22] flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#B98A2E]" />
                Staff Passcode
              </span>
              <span className="text-[10px] text-[#9A8794] font-mono">Default: lyka2026</span>
            </label>
            <input
              type="password"
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="Enter PIN (e.g. lyka2026)"
              className="w-full bg-[#FAF7F9] focus:bg-white border border-[#EDE3EA] focus:border-[#D4A24C] rounded-xl px-4 py-2.5 text-sm text-[#2B0F22] placeholder-[#9A8794] focus:outline-none text-center font-mono tracking-widest transition-all"
            />
            {errorMsg && <p className="text-[11px] text-rose-600 font-medium mt-1">{errorMsg}</p>}
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[#D4A24C] via-[#E6C27A] to-[#B98A2E] text-[#2E0D25] font-bold text-xs shadow-lg shadow-[#D4A24C]/25 hover:brightness-105 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <KeyRound className="w-4 h-4 text-[#2E0D25]" />
            <span>Enter Staff Portal as {selectedRole}</span>
          </button>
        </form>

        {/* 1-Click Quick Access Buttons for Demo/Evaluation */}
        <div className="pt-3 border-t border-[#EDE3EA] space-y-2">
          <div className="text-[11px] text-[#9A8794] text-center font-medium">Quick Access (1-Click):</div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleQuickLogin('Admin')}
              className="flex-1 py-2 px-2 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] border border-[#EDE3EA] hover:border-[#D4A24C]/40 text-[11px] font-bold text-[#2B0F22] flex items-center justify-center gap-1 cursor-pointer transition-colors"
            >
              <span>Login Admin</span>
            </button>
            <button
              onClick={() => handleQuickLogin('Sales Leader')}
              className="flex-1 py-2 px-2 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] border border-[#EDE3EA] hover:border-[#D4A24C]/40 text-[11px] font-bold text-[#2B0F22] flex items-center justify-center gap-1 cursor-pointer transition-colors"
            >
              <span>Login Leader</span>
            </button>
          </div>
        </div>

        {/* Close */}
        <button
          onClick={onClose}
          className="w-full py-2 text-center text-xs text-[#9A8794] hover:text-[#2B0F22] font-medium transition-colors cursor-pointer"
        >
          Return to Customer Website
        </button>
      </div>
    </div>
  );
};
