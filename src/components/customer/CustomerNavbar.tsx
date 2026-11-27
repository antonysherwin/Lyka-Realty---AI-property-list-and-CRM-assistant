import React, { useState } from 'react';
import { Shield, ArrowRight, Settings, Sun, Moon, X } from 'lucide-react';
import { LykaLogo } from '../LykaLogo';

interface CustomerNavbarProps {
  onOpenAdmin: () => void;
  activeLanguage?: string;
  onLanguageChange?: (lang: string) => void;
  onOpenChat?: () => void;
  onOpenVoice?: () => void;
  onBookCall?: () => void;
  themeMode?: 'dark' | 'light';
  onToggleTheme?: (theme: 'dark' | 'light') => void;
}

export const CustomerNavbar: React.FC<CustomerNavbarProps> = ({
  onOpenAdmin,
  onOpenVoice,
  onBookCall,
  themeMode = 'dark',
  onToggleTheme = () => {},
}) => {
  const [showSettings, setShowSettings] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-[#340e26]/95 backdrop-blur-md border-b border-[#4d1839] px-4 lg:px-8 py-3 text-white transition-all shadow-md">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Brand Logo matching reference */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center cursor-pointer transition-transform hover:scale-105 active:scale-95"
            title="Lyka Realty Home"
          >
            <LykaLogo size="md" />
          </button>
        </div>

        {/* Right Action Controls */}
        <div className="flex items-center gap-3 shrink-0">
          {/* About & Contact Links */}
          <div className="flex items-center gap-3 text-xs sm:text-sm font-medium text-[#E5D7E0]">
            <a
              href="#about"
              onClick={(e) => {
                e.preventDefault();
                const el = document.getElementById('why-choose-lyka-section');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="hover:text-white transition-colors cursor-pointer px-2 py-1"
            >
              About
            </a>
            <a
              href="#contact"
              onClick={(e) => {
                e.preventDefault();
                onBookCall?.() || onOpenVoice();
              }}
              className="hover:text-white transition-colors cursor-pointer px-2 py-1"
            >
              Contact
            </a>
          </div>

          {/* Settings Button with Staff CRM & Theme Toggles inside */}
          <div className="relative">
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-2 sm:px-3 sm:py-2 rounded-full text-xs font-medium text-[#E5D7E0] hover:text-white bg-[#461637]/70 hover:bg-[#581c46] border border-[#5d2047] transition-all flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
              title="Settings & Staff Access"
            >
              <Settings className="w-4 h-4 text-[#E5BA73]" />
              <span className="hidden sm:inline">Settings</span>
            </button>

            {/* Settings Popover Dropdown */}
            {showSettings && (
              <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-[#340e26] border border-[#521b3f] shadow-2xl p-4 z-50 text-xs space-y-3.5 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between border-b border-[#521b3f] pb-2.5">
                  <div className="flex items-center gap-1.5 font-bold text-white">
                    <Settings className="w-4 h-4 text-[#E5BA73]" />
                    <span>Settings & Preferences</span>
                  </div>
                  <button
                    onClick={() => setShowSettings(false)}
                    className="text-[#A894A2] hover:text-white p-1 rounded-lg hover:bg-[#461637] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Staff CRM Access Button */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold text-[#A894A2] uppercase tracking-wider block">
                    Staff Portal
                  </span>
                  <button
                    onClick={() => {
                      setShowSettings(false);
                      onOpenAdmin();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#26091d] hover:bg-[#4e193e] border border-[#521b3f] text-[#E5D7E0] hover:text-white text-xs font-semibold transition-all cursor-pointer group shadow-sm"
                  >
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-[#E5BA73]" />
                      <span>Open Staff CRM</span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[#E5BA73] group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>

                {/* Theme Mode Toggle (Dark & Light) */}
                <div className="space-y-1.5 pt-1 border-t border-[#521b3f]">
                  <div className="flex items-center justify-between text-[#C4B2BE]">
                    <span className="text-[11px] font-semibold text-[#A894A2] uppercase tracking-wider">
                      Theme Mode
                    </span>
                    <span className="text-[10px] font-mono text-[#E5BA73] uppercase">{themeMode}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 p-1 bg-[#26091d] rounded-xl border border-[#521b3f]">
                    <button
                      onClick={() => onToggleTheme('dark')}
                      className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg font-bold text-xs transition-all cursor-pointer ${
                        themeMode === 'dark'
                          ? 'bg-[#E5BA73] text-[#2E0B22] shadow-sm'
                          : 'text-[#C4B2BE] hover:text-white'
                      }`}
                    >
                      <Moon className="w-3.5 h-3.5" />
                      <span>Dark</span>
                    </button>

                    <button
                      onClick={() => onToggleTheme('light')}
                      className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg font-bold text-xs transition-all cursor-pointer ${
                        themeMode === 'light'
                          ? 'bg-[#E5BA73] text-[#2E0B22] shadow-sm'
                          : 'text-[#C4B2BE] hover:text-white'
                      }`}
                    >
                      <Sun className="w-3.5 h-3.5" />
                      <span>Light</span>
                    </button>
                  </div>
                </div>

                <div className="text-[10px] text-[#A894A2] pt-1">
                  Adjust theme styling across customer and staff views.
                </div>
              </div>
            )}
          </div>

          {/* Book a Call Button (Moved to far right) */}
          <button
            onClick={onBookCall || onOpenVoice}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#E5BA73] hover:bg-[#edd093] text-[#2E0B22] font-semibold text-xs sm:text-sm shadow-sm transition-all duration-200 cursor-pointer active:scale-95 whitespace-nowrap"
          >
            <span>Book a call</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
