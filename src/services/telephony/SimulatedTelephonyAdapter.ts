import { TelephonyAdapter, TelephonyCallSession, DialOptions } from './types';

export class SimulatedTelephonyAdapter implements TelephonyAdapter {
  public providerName = 'SimulatedTelephony (Lyka Testbed)';
  private listeners: Map<string, Set<(data: any) => void>> = new Map();
  private activeSession: TelephonyCallSession | null = null;
  private ringTimer: NodeJS.Timeout | null = null;

  public async dial(options: DialOptions): Promise<TelephonyCallSession> {
    const callId = 'sim_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
    this.activeSession = {
      callId,
      phoneNumber: options.phoneNumber,
      leadId: options.leadId,
      state: 'dialing',
      startedAt: new Date(),
    };

    // Emit dialing
    setTimeout(() => {
      if (this.activeSession && this.activeSession.callId === callId) {
        this.activeSession.state = 'ringing';
        this.emit('ringing', { callId, phoneNumber: options.phoneNumber });
      }
    }, 400);

    return this.activeSession;
  }

  public simulateAnswer(callId: string) {
    if (this.activeSession && this.activeSession.callId === callId) {
      this.activeSession.state = 'connected';
      this.activeSession.answeredAt = new Date();
      this.emit('connected', { callId, answeredAt: this.activeSession.answeredAt });
    }
  }

  public async hangup(callId: string): Promise<void> {
    if (this.ringTimer) {
      clearTimeout(this.ringTimer);
      this.ringTimer = null;
    }
    if (this.activeSession && this.activeSession.callId === callId) {
      this.activeSession.state = 'ended';
      this.activeSession.endedAt = new Date();
      this.emit('ended', { callId, endedAt: this.activeSession.endedAt });
      this.activeSession = null;
    }
  }

  public on(event: string, handler: (data: any) => void): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(handler);
  }

  public off(event: string, handler: (data: any) => void): void {
    if (this.listeners.has(event)) {
      this.listeners.get(event)!.delete(handler);
    }
  }

  private emit(event: string, data: any): void {
    const handlers = this.listeners.get(event);
    if (handlers) {
      handlers.forEach((h) => {
        try {
          h(data);
        } catch (err) {
          console.error(`Error in telephony event handler [${event}]:`, err);
        }
      });
    }
  }
}

export const telephonyService = new SimulatedTelephonyAdapter();
