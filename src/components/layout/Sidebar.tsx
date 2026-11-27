import React from 'react';
import {
  LayoutDashboard,
  Users,
  ListOrdered,
  PhoneCall,
  History,
  BarChart3,
  FileCode2,
  ShieldCheck,
  CalendarClock,
  ScrollText,
  Sliders,
  Cpu,
  Building2,
  BookOpen,
  MessageSquare,
  X,
} from 'lucide-react';
import { UserRole } from '../../types';
import { LykaLogo } from '../LykaLogo';

export type NavTab =
  | 'dashboard'
  | 'leads'
  | 'properties'
  | 'enquiries'
  | 'queue'
  | 'live_call'
  | 'history'
  | 'analytics'
  | 'knowledge'
  | 'scripts'
  | 'compliance'
  | 'callbacks'
  | 'audit'
  | 'settings';

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  currentRole: UserRole;
  queueCount: number;
  hotLeadsCount: number;
  isCallActive: boolean;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
  onExitToCustomer?: () => void;
  killSwitchActive?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  currentRole,
  queueCount,
  hotLeadsCount,
  isCallActive,
  isOpenMobile = false,
  onCloseMobile,
  onExitToCustomer,
  killSwitchActive = false,
}) => {
  const navItems = [
    {
      id: 'dashboard' as NavTab,
      label: 'Dashboard',
      icon: LayoutDashboard,
      roles: ['Admin', 'Sales Leader'],
    },
    {
      id: 'properties' as NavTab,
      label: 'Inventory & Packages',
      icon: Building2,
      badge: null,
      roles: ['Admin', 'Sales Leader'],
    },
    {
      id: 'enquiries' as NavTab,
      label: 'Enquiries & Viewings',
      icon: MessageSquare,
      badge: null,
      roles: ['Admin', 'Sales Leader', 'Sales Agent'],
    },
    {
      id: 'leads' as NavTab,
      label: 'Leads Manager',
      icon: Users,
      badge: null,
      roles: ['Admin', 'Sales Leader', 'Sales Agent'],
    },
    {
      id: 'queue' as NavTab,
      label: 'Calling Queue',
      icon: ListOrdered,
      badge: queueCount > 0 ? queueCount : null,
      badgeColor: 'bg-[#D4A24C] text-[#2E0D25] border-[#E6C27A] font-bold',
      roles: ['Admin', 'Sales Leader'],
    },
    {
      id: 'live_call' as NavTab,
      label: 'Live Call',
      icon: PhoneCall,
      highlight: isCallActive,
      roles: ['Admin', 'Sales Leader', 'Sales Agent'],
    },
    {
      id: 'history' as NavTab,
      label: 'Call History',
      icon: History,
      badge: hotLeadsCount > 0 ? `${hotLeadsCount} Hot` : null,
      badgeColor: 'bg-[#E5484D] text-white border-[#FDB8BF] font-bold shadow-xs',
      roles: ['Admin', 'Sales Leader', 'Sales Agent'],
    },
    {
      id: 'callbacks' as NavTab,
      label: 'Callbacks',
      icon: CalendarClock,
      roles: ['Admin', 'Sales Leader', 'Sales Agent'],
    },
    {
      id: 'analytics' as NavTab,
      label: 'Analytics',
      icon: BarChart3,
      roles: ['Admin', 'Sales Leader'],
    },
    {
      id: 'knowledge' as NavTab,
      label: 'RAG Knowledge Docs',
      icon: BookOpen,
      roles: ['Admin', 'Sales Leader'],
    },
    {
      id: 'scripts' as NavTab,
      label: 'Script Studio',
      icon: FileCode2,
      roles: ['Admin', 'Sales Leader'],
    },
    {
      id: 'compliance' as NavTab,
      label: 'Compliance Gate',
      icon: ShieldCheck,
      roles: ['Admin', 'Sales Leader'],
    },
    {
      id: 'audit' as NavTab,
      label: 'Audit Log',
      icon: ScrollText,
      roles: ['Admin', 'Sales Leader'],
    },
    {
      id: 'settings' as NavTab,
      label: 'Settings',
      icon: Sliders,
      roles: ['Admin'],
    },
  ];

  const visibleItems = navItems.filter((item) => item.roles.includes(currentRole));

  return (
    <aside
      className={`fixed ${
        killSwitchActive
          ? 'top-[92px] h-[calc(100vh-92px)]'
          : 'top-14 h-[calc(100vh-3.5rem)]'
      } left-0 w-64 bg-gradient-to-b from-[#2E0D25] via-[#2E0D25] to-[#25071d] border-r border-[#521b3f]/80 flex flex-col justify-between shrink-0 z-30 select-none shadow-xl transition-all duration-200 ease-in-out ${
        isOpenMobile ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`}
    >
      {/* Mobile-only Sidebar Close Header */}
      {onCloseMobile && (
        <div className="lg:hidden h-12 px-4 flex items-center justify-between border-b border-[#521b3f]/80 shrink-0 bg-[#25071d]/60">
          <span className="font-serif font-bold text-white text-xs tracking-tight">Navigation</span>
          <button
            onClick={onCloseMobile}
            className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
            aria-label="Close Sidebar"
          >
            <X className="w-4 h-4 text-[#E6C27A]" />
          </button>
        </div>
      )}

      {/* Scrollable Navigation Items */}
      <div className="p-3 space-y-1 overflow-y-auto flex-1 sidebar-scroll">
        <div className="px-3 py-2 text-[10px] font-bold text-[#E6C27A] uppercase tracking-wider font-mono">
          Main Navigation
        </div>

        {visibleItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onSelectTab(item.id);
                if (onCloseMobile) onCloseMobile();
              }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-[#4E1A3D] to-[#3B1230] text-white border-l-4 border-l-[#D4A24C] border-y border-r border-white/10 shadow-md'
                  : 'text-[#F3E6EE]/75 hover:text-white hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 transition-colors ${
                    isActive
                      ? 'text-[#E6C27A]'
                      : item.highlight
                      ? 'text-emerald-400 animate-pulse'
                      : 'text-[#DEC9D7]'
                  }`}
                />
                <span className="tracking-tight">{item.label}</span>
              </div>

              {item.badge && (
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded-full border shadow-2xs ${
                    item.badgeColor || 'bg-white/15 text-white border-white/20 font-semibold'
                  }`}
                >
                  {item.badge}
                </span>
              )}

              {item.highlight && !item.badge && (
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              )}
            </button>
          );
        })}
      </div>

      {/* Telephony Adapter Status Panel */}
      <div className="p-3.5 m-3 rounded-2xl bg-black/25 border border-white/10 text-xs shadow-inner shrink-0">
        <div className="flex items-center gap-2 mb-1.5 text-[#E6C27A] font-semibold">
          <Cpu className="w-3.5 h-3.5 text-[#E6C27A]" />
          <span>Telephony Adapter</span>
        </div>
        <div className="text-[11px] text-[#DEC9D7] leading-tight">
          <div className="flex items-center gap-1.5 font-semibold text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 live-pulse-dot" />
            <span>SimulatedTelephony</span>
          </div>
          <p className="mt-1.5 text-[10px] text-[#DEC9D7]/80 leading-normal">
            Connected to Web Speech API &amp; Gemini 3.8 Flash. Switchable to Twilio/Vonage.
          </p>
        </div>
      </div>
    </aside>
  );
};
