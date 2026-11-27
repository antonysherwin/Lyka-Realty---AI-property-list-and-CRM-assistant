export type CallOutcome =
  | 'HOT'
  | 'WARM'
  | 'COLD'
  | 'OPT_OUT'
  | 'NO_ANSWER'
  | 'WRONG_NUMBER';

export type LeadStatus = 'new' | 'queued' | 'calling' | 'completed' | 'blocked';

export type UserRole = 'Admin' | 'Sales Leader' | 'Sales Agent';

export interface Lead {
  id: string;
  name: string;
  phone: string;
  email?: string;
  source: string;
  consent: boolean;
  consentDate: string;
  optOut: boolean;
  doNotCall: boolean;
  location?: string;
  budget?: string;
  propertyInterest?: string;
  timeline?: string;
  notes?: string;
  status: LeadStatus;
  callOutcome?: CallOutcome;
  score?: number;
  retryCount: number;
  lastAttempt?: string;
  nextAttempt?: string;
  priority: 'high' | 'medium' | 'low';
  createdAt: string;
  chatTranscript?: Array<{
    id?: string;
    role: 'customer' | 'ai';
    text: string;
    timestamp?: string;
    recommendations?: any[];
  }>;
}

export interface ComplianceChecks {
  consent: boolean;
  source: boolean;
  optOut: boolean;
  doNotCall: boolean;
  callingHours: boolean;
  killSwitch: boolean;
}

export interface ComplianceCheckResult {
  eligible: boolean;
  reason?: string;
  checks: ComplianceChecks;
}

export interface QualificationData {
  interestScore: number; // 0-30
  intentScore: number;   // 0-20
  budgetScore: number;   // 0-20
  locationScore: number; // 0-15
  timelineScore: number; // 0-15
  totalScore: number;    // 0-100
  interestDetail?: string;
  intentType?: 'own_use' | 'investment' | 'exploring';
  budgetRange?: string;
  preferredLocation?: string;
  decisionTimeline?: string;
  agentCallbackRequested?: boolean;
  notes?: string;
}

export interface TranscriptMessage {
  id: string;
  role: 'ai' | 'customer' | 'system';
  text: string;
  timestamp: string;
  intent?: string;
  isInterrupted?: boolean;
}

export type AudioState =
  | 'IDLE'
  | 'MIC_PERMISSION_REQUIRED'
  | 'CONNECTING'
  | 'RINGING'
  | 'CONNECTED'
  | 'AI_SPEAKING'
  | 'MIC_GATED'
  | 'AI_FINISHING'
  | 'POST_TTS_COOLDOWN'
  | 'MIC_OPEN'
  | 'LISTENING'
  | 'POSSIBLE_USER_SPEECH'
  | 'SPEECH_VALIDATION'
  | 'USER_SPEAKING'
  | 'AI_INTERRUPTED'
  | 'AI_THINKING'
  | 'PROCESSING'
  | 'ENDING'
  | 'ENDED'
  | 'ERROR';

export type MicGateState = 'MIC_GATED' | 'POST_TTS_COOLDOWN' | 'MIC_OPEN';
export type AudioOutputMode = 'speaker' | 'headphones';
export type MicSensitivity = 'auto' | 'low' | 'medium' | 'high';

export type SpeechLanguage = 'en-US' | 'en-IN' | 'hi-IN' | 'ta-IN';

export type CallStatus =
  | 'preparing'
  | 'compliance_check'
  | 'dialing'
  | 'ringing'
  | 'connected'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'customer_interrupted'
  | 'ending'
  | 'completed'
  | 'failed';

export interface Call {
  callId: string;
  leadId: string;
  leadName: string;
  leadPhone: string;
  startTime: string;
  endTime?: string;
  duration: number; // in seconds
  status: CallStatus;
  outcome?: CallOutcome;
  score: number;
  summary?: string;
  transcript: TranscriptMessage[];
  recordingStatus: 'available' | 'unavailable' | 'simulated';
  nextAction?: string;
  callbackTime?: string;
  questionsAsked: number;
  qualificationData: QualificationData;
  complianceChecks: ComplianceCheckResult;
  retryNumber: number;
  responseDelayMs?: number;
  audioSimulationUrl?: string;
}

export interface Callback {
  id: string;
  leadId: string;
  leadName: string;
  leadPhone: string;
  callbackDate: string;
  callbackTime: string;
  assignedAgent: string;
  status: 'Scheduled' | 'Completed' | 'Cancelled';
  notes?: string;
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  entity: string;
  details: string;
}

export interface BlockListItem {
  id: string;
  phone: string;
  name?: string;
  reason: 'Customer Opt-Out' | 'Do Not Call' | 'Wrong Number' | 'Admin Block';
  dateAdded: string;
  source: string;
  addedBy: string;
  permanent: boolean;
}

export interface ScriptConfig {
  version: string;
  lastUpdated: string;
  publishedBy: string;
  isDraft: boolean;
  openingScript: string;
  permissionRequest: string;
  qualificationQuestions: string[];
  objectionResponses: { trigger: string; response: string }[];
  closingScript: string;
  optOutClosing: string;
  humanHandoffClosing: string;
}

export interface SystemSettings {
  callingHoursStart: string; // e.g. "09:00"
  callingHoursEnd: string;   // e.g. "20:00"
  maxRetries: number;
  simultaneousCalls: number;
  delayBetweenCallsSeconds: number;
  telephonyProvider: 'simulated' | 'twilio' | 'vonage';
  aiReplyDelayTargetMs: number;
  speechLanguage?: SpeechLanguage;
  killSwitchActive: boolean;
  killSwitchActivatedAt?: string;
  killSwitchActivatedBy?: string;
}

export interface DashboardMetrics {
  totalLeads: number;
  callsAttempted: number;
  callsAnswered: number;
  qualifiedLeads: number;
  hotLeads: number;
  warmLeads: number;
  coldLeads: number;
  optOuts: number;
  noAnswers: number;
  wrongNumbers: number;
  answerRate: number;       // percentage
  qualificationRate: number; // percentage
  hotLeadRate: number;      // percentage
  avgCallDuration: number;  // seconds
  avgAiReplyDelay: number;  // ms
}

export interface CustomerPersona {
  id: string;
  name: string;
  title: string;
  description: string;
  targetOutcome: CallOutcome;
  dialogueScript: {
    userResponse: string;
    stageMatch: string;
  }[];
}

export * from './property';

