/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Navbar } from './components/layout/Navbar';
import { Sidebar, NavTab } from './components/layout/Sidebar';
import { DashboardView } from './components/dashboard/DashboardView';
import { LeadsView } from './components/leads/LeadsView';
import { CallingQueueView } from './components/queue/CallingQueueView';
import { LiveCallScreen } from './components/calls/LiveCallScreen';
import { CallHistoryView } from './components/calls/CallHistoryView';
import { AnalyticsView } from './components/analytics/AnalyticsView';
import { ScriptsView } from './components/scripts/ScriptsView';
import { ComplianceView } from './components/compliance/ComplianceView';
import { CallbacksView } from './components/callbacks/CallbacksView';
import { AuditLogView } from './components/audit/AuditLogView';
import { SettingsView } from './components/settings/SettingsView';
import { CallDetailModal } from './components/calls/CallDetailModal';
import { LeadDetailModal } from './components/leads/LeadDetailModal';
import { HotLeadAlertModal } from './components/calls/HotLeadAlertModal';
import { CsvUploadModal } from './components/leads/CsvUploadModal';
import { CustomerHomeView } from './components/customer/CustomerHomeView';
import { AdminAuthModal } from './components/admin/AdminAuthModal';
import { PropertiesManagerView } from './components/admin/PropertiesManagerView';
import { EnquiriesManagerView } from './components/admin/EnquiriesManagerView';
import { KnowledgeDocsView } from './components/admin/KnowledgeDocsView';
import { BulkInventoryUploadModal } from './components/admin/BulkInventoryUploadModal';
import { CustomerAIAdvisorDrawer } from './components/customer/CustomerAIAdvisorDrawer';
import { CustomerMatchCriteria, PropertyRecord } from './types/property';
import { Sparkles } from 'lucide-react';
import { StorageService } from './services/storageService';
import { Lead, Call, Callback, BlockListItem, ScriptConfig, SystemSettings, UserRole } from './types';
import './styles/staff-portal.css';
import './styles/liquid-glass.css';

const ADMIN_TABS: NavTab[] = [
  'dashboard',
  'leads',
  'properties',
  'enquiries',
  'queue',
  'live_call',
  'history',
  'analytics',
  'knowledge',
  'scripts',
  'compliance',
  'callbacks',
  'audit',
  'settings',
];

const CALL_HISTORY_FILTERS = ['ALL', 'HOT', 'WARM', 'COLD', 'OPT_OUT', 'NO_ANSWER', 'WRONG_NUMBER'];

const getInitialTab = (): NavTab => {
  if (typeof window === 'undefined') return 'dashboard';
  const tab = new URLSearchParams(window.location.search).get('tab');
  return tab && ADMIN_TABS.includes(tab as NavTab) ? (tab as NavTab) : 'dashboard';
};

const getInitialCallHistoryFilter = (): string => {
  if (typeof window === 'undefined') return 'ALL';
  const filter = new URLSearchParams(window.location.search).get('filter');
  if (!filter) return 'ALL';
  const normalized = filter.toUpperCase().replace(/[\s-]+/g, '_');
  return CALL_HISTORY_FILTERS.includes(normalized) ? normalized : 'ALL';
};

export default function App() {
  // Application Mode: 'customer' (default public website) | 'admin' (protected staff portal)
  const [appMode, setAppMode] = useState<'customer' | 'admin'>(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('mode') === 'admin') {
      return 'admin';
    }
    return 'customer';
  });
  const [adminSection, setAdminSection] = useState<'crm' | 'cold_calling'>('crm');
  const [isAdminAuthModalOpen, setIsAdminAuthModalOpen] = useState(false);
  const [isBulkInventoryUploadModalOpen, setIsBulkInventoryUploadModalOpen] = useState(false);
  const [isAuthenticatedStaff, setIsAuthenticatedStaff] = useState(false);

  // Navigation & Role State inside Admin (tab/filter restored from deep-link URL)
  const [currentTab, setCurrentTab] = useState<NavTab>(getInitialTab);
  const [currentRole, setCurrentRole] = useState<UserRole>('Admin');
  const [crmTheme, setCrmTheme] = useState<'dark' | 'light'>('dark');

  // Core Data States
  const [leads, setLeads] = useState<Lead[]>(() => StorageService.getLeads());
  const [calls, setCalls] = useState<Call[]>(() => StorageService.getCalls());
  const [blockList, setBlockList] = useState<BlockListItem[]>(() => StorageService.getBlockList());
  const [callbacks, setCallbacks] = useState<Callback[]>(() => StorageService.getCallbacks());
  const [script, setScript] = useState<ScriptConfig>(() => StorageService.getScript());
  const [settings, setSettings] = useState<SystemSettings>(() => StorageService.getSettings());
  const [auditLogs, setAuditLogs] = useState(() => StorageService.getAuditLogs());

  // Active Call & Queue state
  const [activeCallLead, setActiveCallLead] = useState<Lead | null>(() => leads[0] || null);
  const [isCallActive, setIsCallActive] = useState(false);
  const [isQueueRunning, setIsQueueRunning] = useState(false);

  // Modals state
  const [selectedCallForModal, setSelectedCallForModal] = useState<Call | null>(null);
  const [selectedLeadForModal, setSelectedLeadForModal] = useState<Lead | null>(null);
  const [hotLeadAlert, setHotLeadAlert] = useState<{ lead: Lead; call: Call } | null>(null);
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [leadsFilter, setLeadsFilter] = useState<'all' | 'eligible' | 'blocked' | 'hot' | 'completed'>('all');
  const [callHistoryFilter, setCallHistoryFilter] = useState<string>(getInitialCallHistoryFilter);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Global AI Advisor floating widget (rendered on every page, customer site & staff portal)
  const [isAdvisorDrawerOpen, setIsAdvisorDrawerOpen] = useState(false);
  const [advisorInitialVoice, setAdvisorInitialVoice] = useState(false);
  const [advisorCriteria, setAdvisorCriteria] = useState<CustomerMatchCriteria>({});
  const advisorSelectPropertyRef = useRef<((prop: PropertyRecord) => void) | null>(null);
  const advisorCriteriaChangeRef = useRef<((c: CustomerMatchCriteria) => void) | null>(null);

  const openAdvisor = (voiceMode: boolean) => {
    setAdvisorInitialVoice(voiceMode);
    setIsAdvisorDrawerOpen(true);
  };

  const closeAdvisor = () => {
    setIsAdvisorDrawerOpen(false);
  };

  const renderGlobalAdvisor = () => (
    <>
      {/* Floating AI Advisor Trigger Button (all pages) */}
      <button
        onClick={() => openAdvisor(false)}
        className="fixed bottom-6 right-24 z-40 px-5 py-3 rounded-full bg-[#E5BA73] hover:bg-[#ecc784] text-[#2E0B22] font-semibold text-xs sm:text-sm shadow-2xl flex items-center gap-2 cursor-pointer hover:scale-105 active:scale-95 transition-all"
        title="Open AI Property Advisor"
      >
        <Sparkles className="w-4 h-4 text-[#2E0B22]" />
        <span>Ask Lyka AI Advisor</span>
      </button>

      <CustomerAIAdvisorDrawer
        isOpen={isAdvisorDrawerOpen}
        onClose={closeAdvisor}
        criteria={advisorCriteria}
        onCriteriaChange={(newCriteria) => {
          setAdvisorCriteria(newCriteria);
          advisorCriteriaChangeRef.current?.(newCriteria);
        }}
        onSelectProperty={(prop) => advisorSelectPropertyRef.current?.(prop)}
        initialVoiceMode={advisorInitialVoice}
      />
    </>
  );

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Re-sync leads when updated across tabs or components
  useEffect(() => {
    const handleLeadsUpdated = () => {
      setLeads(StorageService.getLeads());
    };
    window.addEventListener('lyka_leads_updated', handleLeadsUpdated);
    window.addEventListener('storage', handleLeadsUpdated);
    return () => {
      window.removeEventListener('lyka_leads_updated', handleLeadsUpdated);
      window.removeEventListener('storage', handleLeadsUpdated);
    };
  }, []);

  // Keep admin tab + Call History filter in the URL so filtered views survive refresh / direct links
  useEffect(() => {
    if (appMode !== 'admin') return;
    const params = new URLSearchParams(window.location.search);
    params.set('mode', 'admin');
    if (currentTab === 'dashboard') params.delete('tab');
    else params.set('tab', currentTab);
    if (currentTab === 'history' && callHistoryFilter !== 'ALL') params.set('filter', callHistoryFilter);
    else params.delete('filter');
    window.history.replaceState({}, '', `${window.location.pathname}?${params.toString()}`);
  }, [appMode, currentTab, callHistoryFilter]);

  // Re-sync metrics
  const metrics = StorageService.getMetrics();
  const hotCalls = calls.filter((c) => c.outcome === 'HOT');
  const queuedLeads = leads.filter(
    (l) => l.status === 'new' || l.status === 'queued'
  );

  // Kill Switch Handler
  const handleToggleKillSwitch = (active: boolean) => {
    StorageService.setKillSwitch(active, currentRole);
    setSettings(StorageService.getSettings());
    setAuditLogs(StorageService.getAuditLogs());

    if (active) {
      setIsQueueRunning(false);
      setIsCallActive(false);
      showToast('EMERGENCY KILL SWITCH ACTIVATED: All outbound calling suspended.');
    } else {
      showToast('Emergency Kill Switch deactivated. Outbound calling resumed.');
    }
  };

  // Call Handlers
  const handleStartCallWithLead = (lead: Lead) => {
    if (settings.killSwitchActive) {
      showToast('Unable to start call: Kill switch is active.');
      return;
    }
    setActiveCallLead(lead);
    setIsCallActive(true);
    setCurrentTab('live_call');
  };

  const handleCallEnded = (completedCall: Call) => {
    setIsCallActive(false);
    const updatedCalls = StorageService.getCalls();
    const updatedLeads = StorageService.getLeads();
    const updatedBlockList = StorageService.getBlockList();
    const updatedLogs = StorageService.getAuditLogs();

    setCalls(updatedCalls);
    setLeads(updatedLeads);
    setBlockList(updatedBlockList);
    setAuditLogs(updatedLogs);

    showToast(`Call #${completedCall.callId} completed. Outcome: ${completedCall.outcome}`);

    // If queue is running, auto-advance to next lead after delay
    if (isQueueRunning && !settings.killSwitchActive) {
      setTimeout(() => {
        const nextLeads = updatedLeads.filter(
          (l) => (l.status === 'new' || l.status === 'queued') && l.consent && !l.optOut && !l.doNotCall
        );
        if (nextLeads.length > 0) {
          handleStartCallWithLead(nextLeads[0]);
        } else {
          setIsQueueRunning(false);
          showToast('Calling queue finished! All eligible leads processed.');
        }
      }, (settings.delayBetweenCallsSeconds || 3) * 1000);
    }
  };

  const handleHotLeadDetected = (lead: Lead, call: Call) => {
    setHotLeadAlert({ lead, call });
    showToast(`🔥 HOT LEAD DETECTED: ${lead.name} (${call.score}/100)`);
  };

  // Run 60s Demo Flow (Section 61)
  const handleRunDemo = () => {
    if (settings.killSwitchActive) {
      showToast('Cannot run demo: Emergency kill switch is active.');
      return;
    }

    // Pick top qualified demo lead (Arun Kumar)
    const demoLead = leads.find((l) => l.name.includes('Arun')) || leads[0];
    if (!demoLead) return;

    showToast('Starting 60s End-to-End Demo with qualified lead: ' + demoLead.name);
    handleStartCallWithLead(demoLead);
  };

  // CSV Import
  const handleImportLeads = (newLeads: Lead[]) => {
    const existing = StorageService.getLeads();
    const combined = [...newLeads, ...existing];
    StorageService.saveLeads(combined);
    setLeads(combined);
    StorageService.logAudit(
      currentRole,
      'Leads Uploaded',
      `${newLeads.length} leads imported`,
      'Uploaded via CSV import with consent validation gate.'
    );
    setAuditLogs(StorageService.getAuditLogs());
    showToast(`Successfully imported ${newLeads.length} leads into the database.`);
  };

  // Reset Demo Data
  const handleResetDemoData = () => {
    StorageService.resetAllDemoData();
    setLeads(StorageService.getLeads());
    setCalls(StorageService.getCalls());
    setBlockList(StorageService.getBlockList());
    setCallbacks(StorageService.getCallbacks());
    setScript(StorageService.getScript());
    setSettings(StorageService.getSettings());
    setAuditLogs(StorageService.getAuditLogs());
    setIsCallActive(false);
    setIsQueueRunning(false);
    showToast('All demo leads, calls, and compliance records reset to pristine baseline.');
  };

  // If user is on default public Customer Website
  if (appMode === 'customer') {
    return (
      <div className={crmTheme === 'light' ? 'crm-theme-light' : ''}>
        <CustomerHomeView
          onOpenAdmin={() => {
            if (isAuthenticatedStaff) {
              setAppMode('admin');
            } else {
              setIsAdminAuthModalOpen(true);
            }
          }}
          themeMode={crmTheme}
          onToggleTheme={setCrmTheme}
          isAdvisorDrawerOpen={isAdvisorDrawerOpen}
          onCloseAdvisor={closeAdvisor}
          onOpenAdvisor={openAdvisor}
          advisorInitialVoice={advisorInitialVoice}
          criteria={advisorCriteria}
          onCriteriaChange={setAdvisorCriteria}
          registerAdvisorHandlers={(handlers) => {
            advisorSelectPropertyRef.current = handlers?.onSelectProperty || null;
            advisorCriteriaChangeRef.current = handlers?.onCriteriaChange || null;
          }}
        />
        {renderGlobalAdvisor()}
        <AdminAuthModal
          isOpen={isAdminAuthModalOpen}
          onClose={() => setIsAdminAuthModalOpen(false)}
          onAuthenticate={(role) => {
            setCurrentRole(role);
            setIsAuthenticatedStaff(true);
            setIsAdminAuthModalOpen(false);
            setAppMode('admin');
          }}
        />
      </div>
    );
  }

  const headerHeightClass = settings.killSwitchActive
    ? 'mt-[92px] h-[calc(100vh-92px)]'
    : 'mt-14 h-[calc(100vh-3.5rem)]';

  return (
    <div className={`staff-v2 h-screen overflow-hidden bg-[#FAF7F9] text-[#2B0F22] flex flex-col font-sans selection:bg-[#E6C27A] selection:text-[#2E0D25] ${crmTheme === 'light' ? 'crm-theme-light' : ''}`}>
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-16 right-4 z-50 bg-[#3d112f] border border-[#E5BA73]/60 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-2xl shadow-black/80 flex items-center gap-2 animate-in slide-in-from-top duration-200">
          <span className="w-2 h-2 rounded-full bg-[#E5BA73] animate-ping" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Navbar (Fixed to Viewport top-0 right-0 left-0 lg:left-64) */}
      <Navbar
        currentRole={currentRole}
        onRoleChange={setCurrentRole}
        settings={settings}
        onToggleKillSwitch={handleToggleKillSwitch}
        onRunDemo={handleRunDemo}
        isCallActive={isCallActive}
        activeCallNumber={activeCallLead?.phone}
        onOpenLiveCall={() => {
          setAdminSection('cold_calling');
          setCurrentTab('live_call');
        }}
        adminSection={adminSection}
        onSelectAdminSection={(sec) => {
          setAdminSection(sec);
          if (sec === 'cold_calling') {
            setCurrentTab('live_call');
          } else if (currentTab === 'live_call') {
            setCurrentTab('dashboard');
          }
        }}
        onExitToCustomer={() => setAppMode('customer')}
        themeMode={crmTheme}
        onToggleTheme={setCrmTheme}
        onToggleMobileSidebar={() => setIsMobileSidebarOpen((prev) => !prev)}
      />

      {/* Left Sidebar (Fixed to Viewport top-0 left-0 w-64 h-screen) */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={(tab) => {
          if (tab === 'leads') setLeadsFilter('all');
          if (tab === 'history') setCallHistoryFilter('ALL');
          if (tab === 'live_call') {
            setAdminSection('cold_calling');
          } else {
            setAdminSection('crm');
          }
          setCurrentTab(tab);
          setIsMobileSidebarOpen(false);
        }}
        currentRole={currentRole}
        queueCount={queuedLeads.length}
        hotLeadsCount={hotCalls.length}
        isCallActive={isCallActive}
        isOpenMobile={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onExitToCustomer={() => setAppMode('customer')}
        killSwitchActive={settings.killSwitchActive}
      />

      {/* Mobile Sidebar Backdrop Overlay */}
      {isMobileSidebarOpen && (
        <div
          onClick={() => setIsMobileSidebarOpen(false)}
          className="fixed inset-0 z-20 bg-black/60 backdrop-blur-xs lg:hidden animate-in fade-in duration-200"
        />
      )}

      {/* Viewport Content Area (Independently scrollable vertically) */}
      <main className={`flex-1 overflow-y-auto lg:ml-64 ${headerHeightClass} p-4 lg:p-6 bg-[#FAF7F9]`}>
        <div className="max-w-7xl mx-auto">
          {currentTab === 'dashboard' && (
                <DashboardView
                  metrics={metrics}
                  hotCalls={hotCalls}
                  recentCalls={calls}
                  queuedLeads={queuedLeads}
                  onStartCall={handleStartCallWithLead}
                  onViewCall={(c) => setSelectedCallForModal(c)}
                  onOpenLeads={(filter) => {
                    setLeadsFilter((filter as any) || 'all');
                    setCurrentTab('leads');
                  }}
                  onOpenCallHistory={(filter) => {
                    setCallHistoryFilter(filter || 'ALL');
                    setCurrentTab('history');
                  }}
                  onOpenCompliance={() => {
                    setCurrentTab('compliance');
                  }}
                  onOpenQueue={() => setCurrentTab('queue')}
                  onSimulateSalesHandoff={(c) => {
                    const l = leads.find((lead) => lead.id === c.leadId) || {
                      id: c.leadId,
                      name: c.leadName,
                      phone: c.leadPhone,
                      source: 'Lyka Realty Direct',
                      consent: true,
                      consentDate: '',
                      optOut: false,
                      doNotCall: false,
                      status: 'completed' as const,
                      priority: 'high' as const,
                      retryCount: 0,
                      createdAt: '',
                    };
                    setHotLeadAlert({ lead: l, call: c });
                  }}
                  allLeads={leads}
                  activeHistoryFilter={callHistoryFilter}
                />
              )}

              {currentTab === 'properties' && (
                <PropertiesManagerView
                  onOpenBulkUpload={() => setIsBulkInventoryUploadModalOpen(true)}
                  onToast={showToast}
                />
              )}

              {currentTab === 'enquiries' && (
                <EnquiriesManagerView onToast={showToast} />
              )}

            {currentTab === 'leads' && (
              <LeadsView
                leads={leads}
                initialFilter={leadsFilter}
                onStartCallWithLead={handleStartCallWithLead}
                onOpenImportModal={() => setIsCsvModalOpen(true)}
                onSelectLeadDetail={(lead) => setSelectedLeadForModal(lead)}
                onResetDemoData={handleResetDemoData}
                onQueueLead={(id) => {
                  StorageService.updateLead(id, { status: 'queued' });
                  setLeads(StorageService.getLeads());
                  showToast('Lead queued for calling.');
                }}
                onToggleBlockLead={(lead) => {
                  const isBlocked = lead.optOut || lead.status === 'blocked';
                  if (isBlocked) {
                    StorageService.removeFromBlockList(lead.phone);
                    StorageService.updateLead(lead.id, { optOut: false, status: 'new' });
                    showToast(`Unblocked ${lead.phone}`);
                  } else {
                    StorageService.addToBlockList({
                      id: 'blk_' + Date.now(),
                      phone: lead.phone,
                      name: lead.name,
                      reason: 'Admin Block',
                      dateAdded: new Date().toISOString(),
                      source: 'Manual Admin Action',
                      addedBy: currentRole,
                      permanent: false,
                    });
                    StorageService.updateLead(lead.id, { status: 'blocked' });
                    showToast(`Blocked ${lead.phone}`);
                  }
                  setLeads(StorageService.getLeads());
                  setBlockList(StorageService.getBlockList());
                }}
              />
            )}

            {currentTab === 'queue' && (
              <CallingQueueView
                leads={leads}
                onStartCall={handleStartCallWithLead}
                isQueueRunning={isQueueRunning}
                onToggleQueue={(running) => {
                  if (running && settings.killSwitchActive) {
                    showToast('Cannot start queue: Kill switch is active.');
                    return;
                  }
                  setIsQueueRunning(running);
                  if (running) {
                    showToast('Calling queue started. Auto-dialing next eligible lead...');
                    const next = queuedLeads[0];
                    if (next) handleStartCallWithLead(next);
                  } else {
                    showToast('Calling queue paused.');
                  }
                }}
                settings={settings}
                onUpdateSettings={(newSettings) => {
                  StorageService.saveSettings(newSettings);
                  setSettings(newSettings);
                }}
                activeCallingLeadId={isCallActive ? activeCallLead?.id : undefined}
              />
            )}

            {currentTab === 'live_call' && (
              <LiveCallScreen
                lead={activeCallLead}
                onCallEnded={handleCallEnded}
                onHotLeadDetected={handleHotLeadDetected}
                onSelectLeadToCall={(l) => setActiveCallLead(l)}
                allLeads={leads}
              />
            )}

            {currentTab === 'history' && (
              <CallHistoryView
                calls={calls}
                initialFilter={callHistoryFilter}
                onFilterChange={(filter) => setCallHistoryFilter(filter)}
                onSelectCall={(c) => setSelectedCallForModal(c)}
              />
            )}

            {currentTab === 'callbacks' && (
              <CallbacksView
                callbacks={callbacks}
                leads={leads}
                onAddCallback={(cb) => {
                  StorageService.addCallback(cb);
                  setCallbacks(StorageService.getCallbacks());
                  showToast('Callback scheduled for ' + cb.callbackDate);
                }}
                onUpdateStatus={(id, status) => {
                  StorageService.updateCallbackStatus(id, status);
                  setCallbacks(StorageService.getCallbacks());
                  showToast('Callback status updated to ' + status);
                }}
                onCallLead={(lead) => handleStartCallWithLead(lead)}
              />
            )}

            {currentTab === 'analytics' && (
              <AnalyticsView metrics={metrics} calls={calls} />
            )}

            {currentTab === 'knowledge' && (
              <KnowledgeDocsView onToast={showToast} />
            )}

            {currentTab === 'scripts' && (
              <ScriptsView
                script={script}
                onSaveDraft={(draft) => {
                  StorageService.saveScript(draft);
                  setScript(draft);
                  StorageService.logAudit(
                    currentRole,
                    'Script Draft Saved',
                    draft.version,
                    'Draft updated by ' + currentRole
                  );
                  setAuditLogs(StorageService.getAuditLogs());
                }}
                onPublish={(published) => {
                  StorageService.saveScript(published);
                  setScript(published);
                  StorageService.logAudit(
                    currentRole,
                    'Script Published',
                    published.version,
                    'Script published to production by ' + currentRole
                  );
                  setAuditLogs(StorageService.getAuditLogs());
                  showToast('Script ' + published.version + ' published to active dialer!');
                }}
                onReset={() => {
                  const res = StorageService.resetScript();
                  setScript(res);
                  showToast('Script reset to approved default.');
                }}
              />
            )}

            {currentTab === 'compliance' && (
              <ComplianceView
                blockList={blockList}
                onAddBlockListItem={(item) => {
                  StorageService.addToBlockList(item);
                  setBlockList(StorageService.getBlockList());
                  StorageService.logAudit(
                    currentRole,
                    'Number Added to Block List',
                    item.phone,
                    item.reason
                  );
                  setAuditLogs(StorageService.getAuditLogs());
                  showToast('Added ' + item.phone + ' to compliance blocklist.');
                }}
                onRemoveBlockListItem={(phone) => {
                  StorageService.removeFromBlockList(phone);
                  setBlockList(StorageService.getBlockList());
                  StorageService.logAudit(
                    currentRole,
                    'Number Removed from Block List',
                    phone,
                    'Removed by ' + currentRole
                  );
                  setAuditLogs(StorageService.getAuditLogs());
                  showToast('Removed ' + phone + ' from blocklist.');
                }}
                consentedCount={leads.filter((l) => l.consent).length}
                blockedCount={leads.filter((l) => l.optOut || l.doNotCall || !l.consent).length}
                optOutCount={leads.filter((l) => l.optOut).length}
                dncCount={leads.filter((l) => l.doNotCall).length}
              />
            )}

            {currentTab === 'audit' && (
              <AuditLogView logs={auditLogs} />
            )}

            {currentTab === 'settings' && (
              <SettingsView
                settings={settings}
                onSaveSettings={(newSettings) => {
                  StorageService.saveSettings(newSettings);
                  setSettings(newSettings);
                  StorageService.logAudit(
                    currentRole,
                    'Settings Updated',
                    'Dialer & Telephony',
                    'Configuration parameters modified.'
                  );
                  setAuditLogs(StorageService.getAuditLogs());
                  showToast('Settings saved successfully.');
                }}
                onResetDemoData={handleResetDemoData}
              />
            )}
          </div>
        </main>

      {/* Modals */}
      {selectedCallForModal && (
        <CallDetailModal
          call={selectedCallForModal}
          onClose={() => setSelectedCallForModal(null)}
        />
      )}

      {selectedLeadForModal && (
        <LeadDetailModal
          lead={selectedLeadForModal}
          onClose={() => setSelectedLeadForModal(null)}
          onStartCall={(l) => {
            setSelectedLeadForModal(null);
            handleStartCallWithLead(l);
          }}
          onToggleBlock={(l) => {
            const isBlocked = l.optOut || l.status === 'blocked';
            if (isBlocked) {
              StorageService.removeFromBlockList(l.phone);
              StorageService.updateLead(l.id, { optOut: false, status: 'new' });
              showToast('Unblocked ' + l.phone);
            } else {
              StorageService.addToBlockList({
                id: 'blk_' + Date.now(),
                phone: l.phone,
                name: l.name,
                reason: 'Admin Block',
                dateAdded: new Date().toISOString(),
                source: 'Lead Detail View',
                addedBy: currentRole,
                permanent: false,
              });
              StorageService.updateLead(l.id, { status: 'blocked' });
              showToast('Blocked ' + l.phone);
            }
            setLeads(StorageService.getLeads());
            setBlockList(StorageService.getBlockList());
            setSelectedLeadForModal(StorageService.getLeads().find((x) => x.id === l.id) || null);
          }}
          onScheduleCallback={(l) => {
            setSelectedLeadForModal(null);
            setCurrentTab('callbacks');
          }}
          calls={calls}
          onAddNote={(leadId, note) => {
            const currentNotes = selectedLeadForModal.notes || '';
            const updated = currentNotes ? `${currentNotes} • ${note}` : note;
            StorageService.updateLead(leadId, { notes: updated });
            setLeads(StorageService.getLeads());
            setSelectedLeadForModal(StorageService.getLeads().find((x) => x.id === leadId) || null);
            showToast('Note added to lead.');
          }}
        />
      )}

      {hotLeadAlert && (
        <HotLeadAlertModal
          lead={hotLeadAlert.lead}
          call={hotLeadAlert.call}
          onClose={() => setHotLeadAlert(null)}
          onScheduleCallback={(l) => {
            setHotLeadAlert(null);
            setCurrentTab('callbacks');
          }}
          onMarkContacted={(leadId) => {
            StorageService.updateLead(leadId, { status: 'completed' });
            setLeads(StorageService.getLeads());
            showToast('Marked lead as contacted.');
          }}
          onViewSummary={(call) => {
            setHotLeadAlert(null);
            setSelectedCallForModal(call);
          }}
        />
      )}

      {isCsvModalOpen && (
        <CsvUploadModal
          onClose={() => setIsCsvModalOpen(false)}
          onImportLeads={handleImportLeads}
        />
      )}

      {isBulkInventoryUploadModalOpen && (
        <BulkInventoryUploadModal
          isOpen={isBulkInventoryUploadModalOpen}
          onClose={() => setIsBulkInventoryUploadModalOpen(false)}
          onSuccess={(count) => {
            showToast(`Successfully imported ${count} properties into database.`);
          }}
        />
      )}

      {renderGlobalAdvisor()}
    </div>
  );
}

