import React, { useState } from 'react';
import {
  PhoneCall,
  Power,
  ShieldAlert,
  PlayCircle,
  Building2,
  CheckCircle2,
  Users,
  AlertTriangle,
  Settings,
  Sun,
  Moon,
  Radio,
  Menu,
} from 'lucide-react';
import { UserRole, SystemSettings } from '../../types';
import { LykaLogo } from '../LykaLogo';

interface NavbarProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  settings: SystemSettings;
  onToggleKillSwitch: (active: boolean) => void;
  onRunDemo: () => void;
  isCallActive: boolean;
  activeCallNumber?: string;
  onOpenLiveCall: () => void;
  adminSection?: 'crm' | 'cold_calling';
  onSelectAdminSection?: (section: 'crm' | 'cold_calling') => void;
  onExitToCustomer?: () => void;
  themeMode?: 'dark' | 'light';
  onToggleTheme?: (theme: 'dark' | 'light') => void;
  onToggleMobileSidebar?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRole,
  onRoleChange,
  settings,
  onToggleKillSwitch,
  onRunDemo,
  isCallActive,
  activeCallNumber,
  onOpenLiveCall,
  adminSection = 'crm',
  onSelectAdminSection,
  onExitToCustomer,
  themeMode = 'dark',
  onToggleTheme = () => {},
  onToggleMobileSidebar,
}) => {
  const [showKillModal, setShowKillModal] = useState(false);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);

  const handleKillSwitchClick = () => {
    if (settings.killSwitchActive) {
      // Resume calling
      onToggleKillSwitch(false);
    } else {
      setShowKillModal(true);
    }
  };

  const confirmKillSwitch = () => {
    onToggleKillSwitch(true);
    setShowKillModal(false);
  };

  return (
    <>
      <div className="fixed top-0 right-0 left-0 z-40 flex flex-col shadow-md">
        <header className="h-14 bg-gradient-to-r from-[#2E0D25] via-[#3B1230] to-[#2E0D25] border-b border-[#521b3f]/80 px-4 lg:px-6 flex items-center justify-between text-white shrink-0">
          {/* Brand & Title */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {onToggleMobileSidebar && (
              <button
                onClick={onToggleMobileSidebar}
                className="lg:hidden p-1.5 rounded-xl bg-white/5 border border-white/10 hover:border-[#E6C27A]/40 text-[#E6C27A] cursor-pointer mr-1"
                title="Toggle Sidebar Navigation"
                aria-label="Toggle Sidebar Navigation"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}
            {/* 1. Original Lyka Logo (keep as a clickable button) */}
            <button
              type="button"
              onClick={onExitToCustomer}
              className="flex items-center cursor-pointer hover:opacity-90 transition-opacity active:scale-95 focus:outline-none"
              title="Return to Customer Home"
              aria-label="Return to Customer Home"
            >
              <LykaLogo size="sm" />
            </button>

            {/* 2. Lyka Realty Staff branding (moved to the blue-marked position) */}
            <div className="hidden xl:flex items-center gap-1.5 min-w-0">
              <span className="font-serif font-bold tracking-tight text-white text-sm truncate">
                Lyka Realty
              </span>
              <span className="text-[10px] font-semibold tracking-wider text-[#E6C27A] shrink-0 font-mono">
                STAFF
              </span>
            </div>

            {/* 3. Staff Portal */}
            <div className="h-5 w-px bg-white/15 hidden xl:block" />
            <span className="font-serif font-bold tracking-tight text-white text-sm hidden xl:inline">
              Staff Portal
            </span>

            {/* 4. AI Broker Suite */}
            <span className="text-xs font-semibold tracking-wide text-[#E6C27A] hidden min-[1440px]:inline">
              AI Broker Suite
            </span>
          </div>

          {/* Center / Right controls */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Primary Admin Module Switcher */}
            {onSelectAdminSection && (
              <div className="hidden lg:flex items-center p-1 rounded-xl bg-[#23061a]/90 border border-white/10 shadow-inner mr-1">
                <button
                  onClick={() => onSelectAdminSection('crm')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    adminSection === 'crm'
                      ? 'bg-gradient-to-r from-[#E6C27A] to-[#D4A24C] text-[#2E0D25] shadow-sm font-bold'
                      : 'text-[#F3E6EE]/80 hover:text-white'
                  }`}
                >
                  CRM Dashboard
                </button>
                <button
                  onClick={() => onSelectAdminSection('cold_calling')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    adminSection === 'cold_calling'
                      ? 'bg-gradient-to-r from-[#E6C27A] to-[#D4A24C] text-[#2E0D25] shadow-sm font-bold'
                      : 'text-[#F3E6EE]/80 hover:text-white'
                  }`}
                >
                  AI Cold-Calling Agent
                </button>
              </div>
            )}

            {/* Customer View */}
            {onExitToCustomer && (
              <button
                type="button"
                onClick={onExitToCustomer}
                className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 text-white/90 hover:text-white text-xs font-semibold transition-colors cursor-pointer focus:outline-none"
                title="Return to Customer Website"
              >
                <span>Customer View</span>
              </button>
            )}

            {/* Active Call indicator */}
            {isCallActive && (
              <button
                onClick={onOpenLiveCall}
                className="hidden min-[1440px]:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-xs font-medium animate-pulse hover:bg-emerald-500/30 transition-all cursor-pointer"
                aria-label={`Open live call${activeCallNumber ? ` (${activeCallNumber})` : ''}`}
                title={`Open live call${activeCallNumber ? ` (${activeCallNumber})` : ''}`}
              >
                <PhoneCall className="w-3.5 h-3.5 text-emerald-400" />
              </button>
            )}

            {/* Quick Demo Button */}
            <button
              type="button"
              onClick={onRunDemo}
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 text-[#E6C27A] hover:text-[#f3dcb0] text-xs font-semibold transition-colors cursor-pointer focus:outline-none"
              title="Run end-to-end 60s demo simulation"
              aria-label="Run end-to-end 60s demo simulation"
            >
              <PlayCircle className="w-3.5 h-3.5 text-[#E6C27A]" />
              <span className="hidden 2xl:inline">Run 60s Demo</span>
            </button>

            {/* 6. Operational Status Indicator */}
            <div className="hidden xl:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#23061a]/80 border border-white/10 text-xs text-[#F3E6EE]">
              <span
                className={`w-2 h-2 rounded-full ${
                  settings.killSwitchActive
                    ? 'bg-rose-500 animate-ping'
                    : 'bg-emerald-400 shadow-sm shadow-emerald-400/50'
                }`}
              />
              <span className="font-mono text-[11px] font-semibold text-emerald-400">
                {settings.killSwitchActive ? 'CALLING DISABLED' : 'OPERATIONAL'}
              </span>
            </div>

            {/* Role selector */}
            <div className="flex items-center gap-1.5 bg-[#23061a]/80 border border-white/10 rounded-lg px-1.5 sm:px-2.5 py-1 text-xs">
              <Users className="hidden sm:block w-3.5 h-3.5 text-[#E6C27A]" />
              <select
                value={currentRole}
                onChange={(e) => onRoleChange(e.target.value as UserRole)}
                className="bg-transparent text-white text-xs focus:outline-none cursor-pointer pr-1"
              >
                <option value="Admin" className="bg-[#2E0D25] text-white">
                  Admin
                </option>
                <option value="Sales Leader" className="bg-[#2E0D25] text-white">
                  Sales Leader
                </option>
                <option value="Sales Agent" className="bg-[#2E0D25] text-white">
                  Sales Agent
                </option>
              </select>
            </div>

            {/* Global Kill Switch */}
            {settings.killSwitchActive ? (
              <button
                onClick={handleKillSwitchClick}
                className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/30 transition-all cursor-pointer active:scale-95"
                title="Resume outbound calling"
                aria-label="Resume outbound calling"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span className="hidden md:inline">RESUME CALLING</span>
              </button>
            ) : (
              <button
                onClick={handleKillSwitchClick}
                className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-[#E5484D] hover:bg-[#d4373c] active:scale-95 text-white text-xs font-bold shadow-lg shadow-[#E5484D]/35 transition-all cursor-pointer"
                title="Global Emergency Kill Switch"
                aria-label="Global Emergency Kill Switch"
              >
                <Power className="w-3.5 h-3.5" />
                <span className="hidden md:inline tracking-wide">STOP ALL CALLING</span>
              </button>
            )}

            {/* Settings Icon Button at Top Right Corner */}
            <div className="relative">
              <button
                onClick={() => setShowSettingsMenu(!showSettingsMenu)}
                className="p-2 rounded-xl bg-[#23061a]/80 hover:bg-[#4E1A3D] border border-white/10 text-white hover:text-[#E6C27A] transition-all cursor-pointer flex items-center justify-center"
                title="Staff CRM Settings & Theme Preferences"
                aria-label="Staff CRM Settings and Theme Preferences"
              >
                <Settings className="w-4 h-4" />
              </button>

              {/* Settings Dropdown Popover */}
              {showSettingsMenu && (
                <div className="staff-glass-popover absolute right-0 mt-2 w-64 rounded-2xl bg-white border border-[#EDE3EA] shadow-2xl p-4 z-50 text-xs space-y-3 animate-in fade-in zoom-in-95 duration-150 text-[#2B0F22]">
                  <div className="flex items-center justify-between border-b border-[#EDE3EA] pb-2">
                    <div className="flex items-center gap-1.5 font-bold text-[#2B0F22]">
                      <Settings className="w-3.5 h-3.5 text-[#B98A2E]" />
                      <span>CRM Settings</span>
                    </div>
                    <button
                      onClick={() => setShowSettingsMenu(false)}
                      className="text-[#9A8794] hover:text-[#2B0F22] p-0.5 rounded cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>

                  {/* Theme Toggle Section */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[#6B5563]">
                      <span className="font-semibold text-[#2B0F22]">Theme Mode</span>
                      <span className="text-[10px] font-mono text-[#B98A2E] uppercase font-bold">{themeMode}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 p-1 bg-[#FAF7F9] rounded-xl border border-[#EDE3EA]">
                      <button
                        onClick={() => onToggleTheme('dark')}
                        className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg font-bold text-xs transition-all cursor-pointer ${
                          themeMode === 'dark'
                            ? 'bg-gradient-to-r from-[#4E1A3D] to-[#3B1230] text-white shadow-sm'
                            : 'text-[#6B5563] hover:text-[#2B0F22]'
                        }`}
                      >
                        <Moon className="w-3.5 h-3.5" />
                        <span>Dark</span>
                      </button>

                      <button
                        onClick={() => onToggleTheme('light')}
                        className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg font-bold text-xs transition-all cursor-pointer ${
                          themeMode === 'light'
                            ? 'bg-gradient-to-r from-[#E6C27A] to-[#D4A24C] text-[#2E0D25] shadow-sm'
                            : 'text-[#6B5563] hover:text-[#2B0F22]'
                        }`}
                      >
                        <Sun className="w-3.5 h-3.5" />
                        <span>Light</span>
                      </button>
                    </div>
                  </div>

                  {/* Customer View Navigation Option */}
                  {onExitToCustomer && (
                    <div className="pt-2 border-t border-[#EDE3EA]">
                      <button
                        type="button"
                        onClick={() => {
                          setShowSettingsMenu(false);
                          onExitToCustomer();
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] text-[#2B0F22] hover:text-[#4E1A3D] border border-[#EDE3EA] font-semibold transition-all cursor-pointer group"
                        title="Return to Customer Website"
                      >
                        <div className="flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-[#B98A2E] group-hover:scale-105 transition-transform" />
                          <span>Customer View</span>
                        </div>
                        <span className="text-[10px] text-[#B98A2E] font-medium group-hover:translate-x-0.5 transition-transform">
                          Open →
                        </span>
                      </button>
                    </div>
                  )}

                  <div className="text-[10px] text-[#9A8794] pt-1 border-t border-[#EDE3EA]">
                    Switch between luxury Dark Plum and clean Light Portal views.
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Kill Switch Warning Banner when active */}
        {settings.killSwitchActive && (
          <div className="bg-[#E5484D] text-white px-4 py-2 text-xs flex items-center justify-between shadow-md shrink-0">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-white animate-pulse" />
              <span className="font-bold">EMERGENCY KILL SWITCH ACTIVE:</span>
              <span>
                All outbound dialing and queue execution are strictly suspended.
              </span>
            </div>
            <button
              onClick={() => onToggleKillSwitch(false)}
              className="underline font-bold text-white hover:text-amber-100 ml-2 cursor-pointer"
            >
              Resume Calling
            </button>
          </div>
        )}
      </div>

      {/* Kill Switch Confirmation Modal */}
      {showKillModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white border border-[#FDB8BF] rounded-2xl max-w-md w-full p-6 shadow-2xl text-[#2B0F22]">
            <div className="flex items-center gap-3 text-[#E5484D] mb-3">
              <div className="p-2.5 rounded-xl bg-[#FEECEE] border border-[#FDB8BF]">
                <AlertTriangle className="w-6 h-6 text-[#E5484D]" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#2B0F22]">Activate Emergency Kill Switch?</h3>
                <p className="text-xs text-[#6B5563]">Immediate outbound calling suspension</p>
              </div>
            </div>

            <p className="text-sm text-[#2B0F22] mb-4 leading-relaxed">
              Activating the kill switch will immediately:
            </p>
            <ul className="text-xs text-[#6B5563] space-y-1.5 list-disc list-inside mb-6 bg-[#FAF7F9] p-3 rounded-xl border border-[#EDE3EA]">
              <li>Terminate all active simulated calls in progress</li>
              <li>Pause the calling queue</li>
              <li>Block all outbound call attempts at the compliance gate</li>
              <li>Log a high-priority event in the system audit log</li>
            </ul>

            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setShowKillModal(false)}
                className="px-4 py-2 rounded-xl bg-[#FAF7F9] hover:bg-[#F3E6EE] text-[#2B0F22] text-xs font-semibold transition-colors cursor-pointer border border-[#EDE3EA]"
              >
                Cancel
              </button>
              <button
                onClick={confirmKillSwitch}
                className="px-4 py-2 rounded-xl bg-[#E5484D] hover:bg-[#d4373c] text-white text-xs font-bold shadow-lg shadow-[#E5484D]/35 transition-colors cursor-pointer"
              >
                Yes, Stop All Calling
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
