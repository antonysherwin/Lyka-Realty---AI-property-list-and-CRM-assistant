export interface TelephonyCallSession {
  callId: string;
  phoneNumber: string;
  leadId: string;
  state: 'idle' | 'dialing' | 'ringing' | 'connected' | 'ended' | 'failed';
  startedAt?: Date;
  answeredAt?: Date;
  endedAt?: Date;
}

export interface DialOptions {
  leadId: string;
  phoneNumber: string;
  leadName?: string;
  timeoutSeconds?: number;
}

export interface TelephonyAdapter {
  providerName: string;
  dial(options: DialOptions): Promise<TelephonyCallSession>;
  hangup(callId: string): Promise<void>;
  sendAudioStream?(callId: string, audioData: Blob | ArrayBuffer): Promise<void>;
  on(event: 'ringing' | 'connected' | 'audio' | 'interrupted' | 'ended' | 'error', handler: (data: any) => void): void;
  off(event: string, handler: (data: any) => void): void;
}
