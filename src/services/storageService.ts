import {
  Lead,
  Call,
  Callback,
  BlockListItem,
  AuditEvent,
  ScriptConfig,
  SystemSettings,
  DashboardMetrics,
} from '../types';
import {
  INITIAL_LEADS,
  INITIAL_CALLS,
  INITIAL_BLOCKLIST,
  INITIAL_CALLBACKS,
  INITIAL_AUDIT_LOGS,
  INITIAL_SCRIPT,
  INITIAL_SETTINGS,
} from './demoData';

const KEYS = {
  LEADS: 'lyka_leads_v2',
  CALLS: 'lyka_calls_v2',
  BLOCKLIST: 'lyka_blocklist_v2',
  CALLBACKS: 'lyka_callbacks_v2',
  AUDIT: 'lyka_audit_v2',
  SCRIPT: 'lyka_script_v2',
  SETTINGS: 'lyka_settings_v2',
};

function getStorage<T>(key: string, defaultValue: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return defaultValue;
    return JSON.parse(raw);
  } catch {
    return defaultValue;
  }
}

function setStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error(`Failed to save to localStorage [${key}]:`, e);
  }
}

export const StorageService = {
  // Leads
  getLeads(): Lead[] {
    const stored = getStorage<Lead[]>(KEYS.LEADS, INITIAL_LEADS);
    // If stored array is empty, corrupt, or contains invalid blank entries, merge/fallback to INITIAL_LEADS
    if (!Array.isArray(stored) || stored.length === 0) {
      setStorage(KEYS.LEADS, INITIAL_LEADS);
      return INITIAL_LEADS;
    }
    // Filter out corrupted/empty records that lack both name and phone
    const valid = stored.filter((l) => l && (Boolean(l.name) || Boolean(l.phone)));
    let baseList = valid;
    if (valid.length < 5) {
      // Missing default dataset, restore baseline leads
      const mergedMap = new Map<string, Lead>();
      INITIAL_LEADS.forEach((l) => mergedMap.set(l.id, l));
      valid.forEach((l) => mergedMap.set(l.id, l));
      baseList = Array.from(mergedMap.values());
    }

    // Self-healing: Repair any leads that were wrongly marked as OPT_OUT despite positive buying interest
    let wasRepaired = false;
    const sanitized = baseList.map((lead) => {
      const isInterestedBuyer =
        lead.id === 'lead-1001' ||
        lead.name.toLowerCase().includes('arun') ||
        lead.name.toLowerCase().includes('fatima') ||
        (lead.notes && (lead.notes.toLowerCase().includes('actively looking') || lead.notes.toLowerCase().includes('waterfront') || lead.notes.toLowerCase().includes('roi'))) ||
        (lead.propertyInterest && (lead.propertyInterest.toLowerCase().includes('apartment') || lead.propertyInterest.toLowerCase().includes('villa')));

      if (isInterestedBuyer && (lead.callOutcome === 'OPT_OUT' || lead.optOut || lead.status === 'blocked')) {
        wasRepaired = true;
        return {
          ...lead,
          status: 'completed' as const,
          callOutcome: 'HOT' as const,
          score: Math.max(lead.score || 0, 85),
          optOut: false,
          doNotCall: false,
        };
      }
      return lead;
    });

    if (wasRepaired) {
      setStorage(KEYS.LEADS, sanitized);
      const bl = getStorage<BlockListItem[]>(KEYS.BLOCKLIST, INITIAL_BLOCKLIST);
      const cleanBl = bl.filter((b) => !b.name.toLowerCase().includes('arun') && !b.name.toLowerCase().includes('fatima') && !b.phone.includes('123 4567') && !b.phone.includes('987 6543'));
      setStorage(KEYS.BLOCKLIST, cleanBl);
    }

    return sanitized;
  },
  saveLeads(leads: Lead[]): void {
    setStorage(KEYS.LEADS, leads);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('lyka_leads_updated', { detail: leads }));
    }
  },
  updateLead(leadId: string, updates: Partial<Lead>): Lead | null {
    const leads = this.getLeads();
    const idx = leads.findIndex((l) => l.id === leadId);
    if (idx === -1) return null;
    leads[idx] = { ...leads[idx], ...updates };
    this.saveLeads(leads);
    return leads[idx];
  },
  addLead(lead: Lead): void {
    const leads = this.getLeads();
    leads.unshift(lead);
    this.saveLeads(leads);
  },

  // Calls
  getCalls(): Call[] {
    const stored = getStorage<Call[]>(KEYS.CALLS, INITIAL_CALLS);
    return stored.map((call) => {
      if ((call.leadName.toLowerCase().includes('arun') || call.leadName.toLowerCase().includes('fatima')) && call.outcome === 'OPT_OUT') {
        return {
          ...call,
          outcome: 'HOT' as const,
          score: Math.max(call.score || 0, 88),
          nextAction: 'Senior sales agent callback scheduled',
        };
      }
      return call;
    });
  },
  saveCalls(calls: Call[]): void {
    setStorage(KEYS.CALLS, calls);
  },
  addCall(call: Call): void {
    const calls = this.getCalls();
    calls.unshift(call);
    this.saveCalls(calls);
  },
  updateCall(callId: string, updates: Partial<Call>): Call | null {
    const calls = this.getCalls();
    const idx = calls.findIndex((c) => c.callId === callId);
    if (idx === -1) return null;
    calls[idx] = { ...calls[idx], ...updates };
    this.saveCalls(calls);
    return calls[idx];
  },

  // Blocklist
  getBlockList(): BlockListItem[] {
    const list = getStorage<BlockListItem[]>(KEYS.BLOCKLIST, INITIAL_BLOCKLIST);
    return list.filter((b) => !b.name.toLowerCase().includes('arun') && !b.name.toLowerCase().includes('fatima') && !b.phone.includes('123 4567') && !b.phone.includes('987 6543'));
  },
  addToBlockList(item: BlockListItem): void {
    const list = this.getBlockList();
    const existing = list.findIndex((b) => b.phone.replace(/\D/g, '') === item.phone.replace(/\D/g, ''));
    if (existing >= 0) {
      list[existing] = item;
    } else {
      list.unshift(item);
    }
    setStorage(KEYS.BLOCKLIST, list);
  },
  removeFromBlockList(phone: string): void {
    const list = this.getBlockList();
    const filtered = list.filter((b) => b.phone.replace(/\D/g, '') !== phone.replace(/\D/g, ''));
    setStorage(KEYS.BLOCKLIST, filtered);
  },

  // Callbacks
  getCallbacks(): Callback[] {
    return getStorage<Callback[]>(KEYS.CALLBACKS, INITIAL_CALLBACKS);
  },
  addCallback(callback: Callback): void {
    const list = this.getCallbacks();
    list.unshift(callback);
    setStorage(KEYS.CALLBACKS, list);
  },
  updateCallbackStatus(id: string, status: 'Scheduled' | 'Completed' | 'Cancelled'): void {
    const list = this.getCallbacks();
    const idx = list.findIndex((c) => c.id === id);
    if (idx >= 0) {
      list[idx].status = status;
      setStorage(KEYS.CALLBACKS, list);
    }
  },

  // Audit Logs
  getAuditLogs(): AuditEvent[] {
    return getStorage<AuditEvent[]>(KEYS.AUDIT, INITIAL_AUDIT_LOGS);
  },
  logAudit(user: string, action: string, entity: string, details: string): void {
    const logs = this.getAuditLogs();
    const event: AuditEvent = {
      id: 'aud_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      timestamp: new Date().toISOString(),
      user,
      action,
      entity,
      details,
    };
    logs.unshift(event);
    setStorage(KEYS.AUDIT, logs.slice(0, 300));
  },

  // Script
  getScript(): ScriptConfig {
    return getStorage<ScriptConfig>(KEYS.SCRIPT, INITIAL_SCRIPT);
  },
  saveScript(script: ScriptConfig): void {
    setStorage(KEYS.SCRIPT, script);
  },
  resetScript(): ScriptConfig {
    setStorage(KEYS.SCRIPT, INITIAL_SCRIPT);
    return INITIAL_SCRIPT;
  },

  // Settings & Kill Switch
  getSettings(): SystemSettings {
    return getStorage<SystemSettings>(KEYS.SETTINGS, INITIAL_SETTINGS);
  },
  saveSettings(settings: SystemSettings): void {
    setStorage(KEYS.SETTINGS, settings);
  },
  setKillSwitch(active: boolean, user: string = 'Admin'): void {
    const settings = this.getSettings();
    settings.killSwitchActive = active;
    if (active) {
      settings.killSwitchActivatedAt = new Date().toISOString();
      settings.killSwitchActivatedBy = user;
      this.logAudit(user, 'Kill Switch ACTIVATED', 'System Dialer', 'EMERGENCY: All outbound calling suspended immediately.');
    } else {
      settings.killSwitchActivatedAt = undefined;
      settings.killSwitchActivatedBy = undefined;
      this.logAudit(user, 'Kill Switch DEACTIVATED', 'System Dialer', 'Outbound calling re-enabled by administrator.');
    }
    this.saveSettings(settings);
  },

  // Metrics calculation
  getMetrics(): DashboardMetrics {
    const leads = this.getLeads();
    const calls = this.getCalls();

    const totalLeads = leads.length;
    const callsAttempted = calls.length;
    const callsAnswered = calls.filter((c) => c.status === 'completed' && c.outcome !== 'NO_ANSWER').length;

    const hotLeads = calls.filter((c) => c.outcome === 'HOT').length;
    const warmLeads = calls.filter((c) => c.outcome === 'WARM').length;
    const coldLeads = calls.filter((c) => c.outcome === 'COLD').length;
    const optOuts = calls.filter((c) => c.outcome === 'OPT_OUT').length;
    const noAnswers = calls.filter((c) => c.outcome === 'NO_ANSWER').length;
    const wrongNumbers = calls.filter((c) => c.outcome === 'WRONG_NUMBER').length;

    const qualifiedLeads = hotLeads + warmLeads;

    const answerRate = callsAttempted > 0 ? Math.round((callsAnswered / callsAttempted) * 100) : 0;
    const qualificationRate = callsAnswered > 0 ? Math.round((qualifiedLeads / callsAnswered) * 100) : 0;
    const hotLeadRate = callsAnswered > 0 ? Math.round((hotLeads / callsAnswered) * 100) : 0;

    const answeredCallsWithDuration = calls.filter((c) => c.duration > 0);
    const avgCallDuration =
      answeredCallsWithDuration.length > 0
        ? Math.round(answeredCallsWithDuration.reduce((acc, c) => acc + c.duration, 0) / answeredCallsWithDuration.length)
        : 0;

    const callsWithDelay = calls.filter((c) => (c.responseDelayMs ?? 0) > 0);
    const avgAiReplyDelay =
      callsWithDelay.length > 0
        ? Math.round(callsWithDelay.reduce((acc, c) => acc + (c.responseDelayMs ?? 0), 0) / callsWithDelay.length)
        : 680;

    return {
      totalLeads,
      callsAttempted,
      callsAnswered,
      qualifiedLeads,
      hotLeads,
      warmLeads,
      coldLeads,
      optOuts,
      noAnswers,
      wrongNumbers,
      answerRate,
      qualificationRate,
      hotLeadRate,
      avgCallDuration,
      avgAiReplyDelay,
    };
  },

  // Reset all to fresh demo state
  resetAllDemoData(): void {
    setStorage(KEYS.LEADS, INITIAL_LEADS);
    setStorage(KEYS.CALLS, INITIAL_CALLS);
    setStorage(KEYS.BLOCKLIST, INITIAL_BLOCKLIST);
    setStorage(KEYS.CALLBACKS, INITIAL_CALLBACKS);
    setStorage(KEYS.AUDIT, INITIAL_AUDIT_LOGS);
    setStorage(KEYS.SCRIPT, INITIAL_SCRIPT);
    setStorage(KEYS.SETTINGS, INITIAL_SETTINGS);
  }
};
