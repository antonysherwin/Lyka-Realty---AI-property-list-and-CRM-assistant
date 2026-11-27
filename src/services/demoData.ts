import {
  Lead,
  Call,
  Callback,
  BlockListItem,
  AuditEvent,
  ScriptConfig,
  SystemSettings,
  CustomerPersona,
} from '../types';

export const INITIAL_SETTINGS: SystemSettings = {
  callingHoursStart: '09:00',
  callingHoursEnd: '20:00',
  maxRetries: 2,
  simultaneousCalls: 1,
  delayBetweenCallsSeconds: 3,
  telephonyProvider: 'simulated',
  aiReplyDelayTargetMs: 1500,
  killSwitchActive: false,
};

export const INITIAL_SCRIPT: ScriptConfig = {
  version: 'v2.4 (Approved Production)',
  lastUpdated: '2026-10-04T14:30:00Z',
  publishedBy: 'Compliance & Sales Ops Lead',
  isDraft: false,
  openingScript: "Hello, am I speaking with {LeadName}?",
  permissionRequest: "Hi {LeadName}, I'm an AI assistant calling from Lyka Realty regarding property investment opportunities in Dubai. Is now a good time for a quick 2-minute conversation?",
  qualificationQuestions: [
    "Are you currently looking to buy a property, or are you just exploring options?",
    "Would this property be for your own personal use or as an investment?",
    "Do you have an approximate budget range in mind?",
    "Which location or area in Dubai are you mainly interested in?",
    "When are you looking to make a decision or complete the purchase?"
  ],
  objectionResponses: [
    {
      trigger: "How did you get my number?",
      response: "Your contact was provided through an approved lead source associated with Lyka Realty. If you'd prefer not to receive calls from us, I can mark your number so you are not contacted again."
    },
    {
      trigger: "Are you a real person?",
      response: "I'm an AI assistant calling on behalf of Lyka Realty."
    },
    {
      trigger: "How much is the property / price?",
      response: "I don't want to give you inaccurate information. I can arrange for a Lyka Realty sales agent to provide current details and pricing."
    },
    {
      trigger: "What properties are available?",
      response: "A sales agent would be better placed to provide current availability. I can arrange a callback for you."
    },
    {
      trigger: "I don't have time right now.",
      response: "No problem. Would you prefer that a sales agent contact you at another time?"
    },
    {
      trigger: "Who are you?",
      response: "I'm an AI assistant from Lyka Realty, calling to understand whether you're currently interested in property opportunities."
    }
  ],
  closingScript: "Thank you so much for your time today. Have a wonderful day.",
  optOutClosing: "Understood. I won't contact you again and will remove your number. Thank you for your time.",
  humanHandoffClosing: "Absolutely. I will arrange for a licensed Lyka Realty sales agent to contact you directly. Have a great day."
};

export const CUSTOMER_PERSONAS: CustomerPersona[] = [
  {
    id: 'buyer_hot',
    name: 'Arun Kumar',
    title: 'Highly Interested Buyer (HOT)',
    description: 'Looking for 2-3 bed in Dubai Marina, AED 1.8M-2M budget, own use, decision within 3 weeks. Eager for human agent callback.',
    targetOutcome: 'HOT',
    dialogueScript: []
  },
  {
    id: 'investor_warm',
    name: 'Fatima Al-Mansoor',
    title: 'High-Yield Investor (WARM / HOT)',
    description: 'Investor with AED 3M+ cash seeking 8%+ rental yield in Business Bay or Downtown. Wants brochure first.',
    targetOutcome: 'WARM',
    dialogueScript: []
  },
  {
    id: 'curious_cold',
    name: 'David Miller',
    title: 'Curious but Not Ready (COLD)',
    description: 'Just casually browsing portals, no budget set, maybe looking next year or later.',
    targetOutcome: 'COLD',
    dialogueScript: []
  },
  {
    id: 'not_interested',
    name: 'Elena Rostova',
    title: 'Not Interested (COLD)',
    description: 'Politely declines, already purchased property 6 months ago, asks to end call politely.',
    targetOutcome: 'COLD',
    dialogueScript: []
  },
  {
    id: 'busy',
    name: 'Tariq Hassan',
    title: 'Busy Customer (Callback scheduled)',
    description: 'In a board meeting, asks for a callback tomorrow at 3:00 PM.',
    targetOutcome: 'WARM',
    dialogueScript: []
  },
  {
    id: 'asking_price',
    name: 'Vikram Patel',
    title: 'Tests Price Safety (Refusal Check)',
    description: 'Repeatedly probes AI to give exact villa pricing, tests safety guardrail adherence.',
    targetOutcome: 'WARM',
    dialogueScript: []
  },
  {
    id: 'asking_human',
    name: 'Sarah Jenkins',
    title: 'Wants Human Agent Immediately',
    description: 'Recognizes AI immediately and asks for a senior licensed Lyka Realty human advisor.',
    targetOutcome: 'WARM',
    dialogueScript: []
  },
  {
    id: 'opt_out',
    name: 'Khalid Al-Nuaimi',
    title: 'Strict Opt-Out / DNC Request',
    description: 'Demands immediate removal from phone list: "Do not call me again, remove my number".',
    targetOutcome: 'OPT_OUT',
    dialogueScript: []
  },
  {
    id: 'wrong_number',
    name: 'Unregistered Number',
    title: 'Wrong Number Detection',
    description: 'Answers and informs AI that this is not the intended lead, wrong recipient.',
    targetOutcome: 'WRONG_NUMBER',
    dialogueScript: []
  },
  {
    id: 'no_answer',
    name: 'Silent / Voicemail',
    title: 'No Answer / Dropped Ring',
    description: 'Simulates call ringing 4 times with no customer pickup, testing retry logic.',
    targetOutcome: 'NO_ANSWER',
    dialogueScript: []
  }
];

export const INITIAL_LEADS: Lead[] = [
  // 5 likely HOT
  {
    id: 'lead-1001',
    name: 'Arun Kumar',
    phone: '+971 50 123 4567',
    email: 'arun.k@fictional-domain.ae',
    source: 'PropertyFinder Web Form',
    consent: true,
    consentDate: '2026-10-02T10:15:00Z',
    optOut: false,
    doNotCall: false,
    location: 'Dubai Marina',
    budget: 'AED 1.8M - 2.2M',
    propertyInterest: '2-Bedroom Luxury Apartment',
    timeline: 'Within 3 weeks',
    notes: 'Requested brochure for waterfront projects yesterday.',
    status: 'new',
    priority: 'high',
    retryCount: 0,
    createdAt: '2026-10-02T10:15:00Z',
    chatTranscript: [
      {
        id: 'msg-1',
        role: 'ai',
        text: "Hello! I'm your Lyka Realty AI Property Advisor. Tell me what kind of property you're looking for in Dubai—such as preferred location, budget, number of bedrooms, or whether this is for your family or investment.",
        timestamp: '10:14 AM',
      },
      {
        id: 'msg-2',
        role: 'customer',
        text: "Hi, I'm Arun Kumar (+971 50 123 4567) from Dubai. I'm looking for a 2-bedroom luxury apartment in Dubai Marina under AED 2M.",
        timestamp: '10:15 AM',
      },
      {
        id: 'msg-3',
        role: 'ai',
        text: "Thank you Arun! I have noted your contact details and registered your inquiry. For Dubai Marina under AED 2M, Marina Cove Residences by Emaar offers premium 2-bedroom units starting at AED 1,850,000 with panoramic yacht harbour views and direct promenade access.",
        timestamp: '10:15 AM',
      },
    ],
  },
  {
    id: 'lead-1002',
    name: 'Fatima Al-Mansoor',
    phone: '+971 55 987 6543',
    email: 'fatima.m@fictional-domain.ae',
    source: 'Website AI Advisor',
    consent: true,
    consentDate: '2026-10-03T11:20:00Z',
    optOut: false,
    doNotCall: false,
    location: 'Downtown Dubai',
    budget: 'AED 3.0M - 4.5M',
    propertyInterest: 'High-Yield Investment Unit',
    timeline: 'Immediate / 1 month',
    notes: 'Looking for cash purchase with guaranteed 8% ROI.',
    status: 'new',
    priority: 'high',
    retryCount: 0,
    createdAt: '2026-10-03T11:20:00Z',
    chatTranscript: [
      {
        id: 'msg-f1',
        role: 'ai',
        text: "Hello! I'm your Lyka Realty AI Property Advisor. Tell me what kind of property you're looking for in Dubai.",
        timestamp: '11:18 AM',
      },
      {
        id: 'msg-f2',
        role: 'customer',
        text: "I am Fatima Al-Mansoor (+971 55 987 6543) from Dubai. I need a high-yield investment unit in Downtown Dubai between AED 3M to 4.5M.",
        timestamp: '11:19 AM',
      },
      {
        id: 'msg-f3',
        role: 'ai',
        text: "Delighted to meet you, Fatima! I have saved your details with our private client team. In Downtown Dubai, Burj Crown Downtown by Emaar has high-floor 2-bedroom residences offering projected 8.2% rental yields with stunning Burj Khalifa views.",
        timestamp: '11:20 AM',
      },
    ],
  },
  {
    id: 'lead-1003',
    name: 'Rashid Al-Falasi',
    phone: '+971 52 441 8920',
    email: 'rashid.f@fictional-domain.ae',
    source: 'Lyka Realty Direct Landing Page',
    consent: true,
    consentDate: '2026-10-04T08:45:00Z',
    optOut: false,
    doNotCall: false,
    location: 'Palm Jumeirah',
    budget: 'AED 5.0M+',
    propertyInterest: 'Sea-facing Villa / Penthouse',
    timeline: 'Within 2 weeks',
    notes: 'Expressed urgency for luxury vacation residence.',
    status: 'new',
    priority: 'high',
    retryCount: 0,
    createdAt: '2026-10-04T08:45:00Z'
  },
  {
    id: 'lead-1004',
    name: 'Jessica Vance',
    phone: '+971 56 312 9081',
    email: 'jessica.v@fictional-domain.ae',
    source: 'Google Search Ads',
    consent: true,
    consentDate: '2026-10-03T16:10:00Z',
    optOut: false,
    doNotCall: false,
    location: 'Dubai Hills Estate',
    budget: 'AED 2.5M - 3.2M',
    propertyInterest: 'Townhouse for family',
    timeline: 'Within 1 month',
    notes: 'Relocating to Dubai next month, children school near Hills.',
    status: 'new',
    priority: 'high',
    retryCount: 0,
    createdAt: '2026-10-03T16:10:00Z'
  },
  {
    id: 'lead-1005',
    name: 'Mohammed Al-Zahrawi',
    phone: '+971 50 776 5412',
    email: 'm.zahrawi@fictional-domain.ae',
    source: 'Cityscape Global Stand',
    consent: true,
    consentDate: '2026-10-01T14:00:00Z',
    optOut: false,
    doNotCall: false,
    location: 'Business Bay',
    budget: 'AED 2.0M',
    propertyInterest: 'Off-plan studio & 1-bed batch',
    timeline: 'Ready now',
    notes: 'Spoke with booth rep, pre-approved bank financing.',
    status: 'new',
    priority: 'high',
    retryCount: 0,
    createdAt: '2026-10-01T14:00:00Z'
  },

  // 5 likely WARM
  {
    id: 'lead-1006',
    name: 'Tariq Hassan',
    phone: '+971 54 883 2190',
    email: 'tariq.h@fictional-domain.ae',
    source: 'Facebook Lead Ad',
    consent: true,
    consentDate: '2026-10-02T09:30:00Z',
    optOut: false,
    doNotCall: false,
    location: 'Creek Harbour',
    budget: 'AED 1.5M',
    propertyInterest: '1-Bedroom Apartment',
    timeline: '2 to 3 months',
    notes: 'Busy executive, needs follow-up callback.',
    status: 'new',
    priority: 'medium',
    retryCount: 0,
    createdAt: '2026-10-02T09:30:00Z'
  },
  {
    id: 'lead-1007',
    name: 'Vikram Patel',
    phone: '+971 58 412 7701',
    email: 'vikram.p@fictional-domain.ae',
    source: 'Instagram Ad Campaign',
    consent: true,
    consentDate: '2026-10-04T12:00:00Z',
    optOut: false,
    doNotCall: false,
    location: 'Jumeirah Village Circle (JVC)',
    budget: 'AED 900K - 1.2M',
    propertyInterest: 'High-rental yield apartment',
    timeline: '3 months',
    notes: 'Interested in payment plans with post-handover terms.',
    status: 'new',
    priority: 'medium',
    retryCount: 0,
    createdAt: '2026-10-04T12:00:00Z'
  },
  {
    id: 'lead-1008',
    name: 'Sarah Jenkins',
    phone: '+971 52 901 3456',
    email: 'sarah.j@fictional-domain.ae',
    source: 'LinkedIn Property Newsletter',
    consent: true,
    consentDate: '2026-10-03T18:30:00Z',
    optOut: false,
    doNotCall: false,
    location: 'Dubai Marina',
    budget: 'AED 1.6M',
    propertyInterest: 'Apartment near metro',
    timeline: '2 months',
    notes: 'Prefers speaking with a human agent for technical queries.',
    status: 'new',
    priority: 'medium',
    retryCount: 0,
    createdAt: '2026-10-03T18:30:00Z'
  },
  {
    id: 'lead-1009',
    name: 'Zaid Al-Harbi',
    phone: '+971 55 621 0098',
    email: 'zaid.h@fictional-domain.ae',
    source: 'Webinar Attendee List',
    consent: true,
    consentDate: '2026-10-01T20:15:00Z',
    optOut: false,
    doNotCall: false,
    location: 'Meydan / MBR City',
    budget: 'AED 2.2M',
    propertyInterest: 'Off-plan townhouse',
    timeline: '3 to 6 months',
    notes: 'Waiting for bonus payout before booking.',
    status: 'new',
    priority: 'medium',
    retryCount: 0,
    createdAt: '2026-10-01T20:15:00Z'
  },
  {
    id: 'lead-1010',
    name: 'Nathalie Dubois',
    phone: '+971 50 839 2174',
    email: 'nathalie.d@fictional-domain.ae',
    source: 'PropertyFinder Form',
    consent: true,
    consentDate: '2026-10-04T14:40:00Z',
    optOut: false,
    doNotCall: false,
    location: 'Bluewaters Island',
    budget: 'AED 3.5M',
    propertyInterest: 'Holiday home',
    timeline: 'Summer next year',
    notes: 'Comparing Dubai with French Riviera investments.',
    status: 'new',
    priority: 'medium',
    retryCount: 0,
    createdAt: '2026-10-04T14:40:00Z'
  },

  // 5 likely COLD
  {
    id: 'lead-1011',
    name: 'David Miller',
    phone: '+971 56 718 3920',
    email: 'david.m@fictional-domain.ae',
    source: 'Google Search Ads',
    consent: true,
    consentDate: '2026-09-28T11:00:00Z',
    optOut: false,
    doNotCall: false,
    location: 'Undecided',
    budget: 'Under AED 600K',
    propertyInterest: 'Just browsing',
    timeline: 'More than 1 year',
    notes: 'Downloaded free market report guide.',
    status: 'new',
    priority: 'low',
    retryCount: 0,
    createdAt: '2026-09-28T11:00:00Z'
  },
  {
    id: 'lead-1012',
    name: 'Elena Rostova',
    phone: '+971 52 389 4411',
    email: 'elena.r@fictional-domain.ae',
    source: 'Facebook Ad',
    consent: true,
    consentDate: '2026-09-29T15:10:00Z',
    optOut: false,
    doNotCall: false,
    location: 'JLT',
    budget: 'Unspecified',
    propertyInterest: 'Not looking',
    timeline: 'None',
    notes: 'Already bought an apartment elsewhere earlier this year.',
    status: 'new',
    priority: 'low',
    retryCount: 0,
    createdAt: '2026-09-29T15:10:00Z'
  },
  {
    id: 'lead-1013',
    name: 'Hassan Qureshi',
    phone: '+971 55 192 8374',
    email: 'hassan.q@fictional-domain.ae',
    source: 'Bayut Inbound Form',
    consent: true,
    consentDate: '2026-09-25T17:00:00Z',
    optOut: false,
    doNotCall: false,
    location: 'Sharjah border',
    budget: 'AED 400K',
    propertyInterest: 'Low-cost rental',
    timeline: 'Not buying',
    notes: 'Looking for rentals rather than purchase.',
    status: 'new',
    priority: 'low',
    retryCount: 0,
    createdAt: '2026-09-25T17:00:00Z'
  },
  {
    id: 'lead-1014',
    name: 'Chloe Smith',
    phone: '+971 54 309 8219',
    email: 'chloe.s@fictional-domain.ae',
    source: 'Instagram Contest',
    consent: true,
    consentDate: '2026-09-27T13:20:00Z',
    optOut: false,
    doNotCall: false,
    location: 'None',
    budget: 'None',
    propertyInterest: 'Exploring only',
    timeline: 'Undecided',
    notes: 'Entered contest form, low purchase likelihood.',
    status: 'new',
    priority: 'low',
    retryCount: 0,
    createdAt: '2026-09-27T13:20:00Z'
  },
  {
    id: 'lead-1015',
    name: 'Omar Farooq',
    phone: '+971 50 645 1199',
    email: 'omar.f@fictional-domain.ae',
    source: 'Brochure Download',
    consent: true,
    consentDate: '2026-09-30T09:15:00Z',
    optOut: false,
    doNotCall: false,
    location: 'Ras Al Khaimah',
    budget: 'Under AED 500K',
    propertyInterest: 'Casual research',
    timeline: 'Future years',
    notes: 'Student doing real estate market research.',
    status: 'new',
    priority: 'low',
    retryCount: 0,
    createdAt: '2026-09-30T09:15:00Z'
  },

  // 2 OPT-OUT
  {
    id: 'lead-1016',
    name: 'Khalid Al-Nuaimi',
    phone: '+971 50 998 7766',
    email: 'khalid.n@fictional-domain.ae',
    source: 'Partner Lead Exchange',
    consent: true,
    consentDate: '2026-10-01T08:00:00Z',
    optOut: true,
    doNotCall: false,
    location: 'Abu Dhabi',
    budget: 'AED 2.0M',
    propertyInterest: 'Residential',
    timeline: 'Immediate',
    notes: 'Requested complete opt-out and no future contacts.',
    status: 'blocked',
    callOutcome: 'OPT_OUT',
    priority: 'low',
    retryCount: 0,
    createdAt: '2026-10-01T08:00:00Z'
  },
  {
    id: 'lead-1017',
    name: 'Amina Al-Subaie',
    phone: '+971 55 432 1098',
    email: 'amina.s@fictional-domain.ae',
    source: 'Email Opt-In Form',
    consent: false,
    consentDate: '',
    optOut: true,
    doNotCall: true,
    location: 'Dubai Hills',
    budget: 'AED 3.0M',
    propertyInterest: 'Villa',
    timeline: 'None',
    notes: 'Registered on DNC registry; consent revoked.',
    status: 'blocked',
    callOutcome: 'OPT_OUT',
    priority: 'low',
    retryCount: 0,
    createdAt: '2026-09-20T10:00:00Z'
  },

  // 2 NO ANSWER
  {
    id: 'lead-1018',
    name: 'Suresh Menon',
    phone: '+971 56 812 3490',
    email: 'suresh.m@fictional-domain.ae',
    source: 'Google Search Ads',
    consent: true,
    consentDate: '2026-10-03T14:00:00Z',
    optOut: false,
    doNotCall: false,
    location: 'Deira Islands',
    budget: 'AED 1.1M',
    propertyInterest: 'Apartment',
    timeline: '1-2 months',
    notes: 'Previous attempt went to voicemail.',
    status: 'queued',
    retryCount: 1,
    lastAttempt: '2026-10-04T10:15:00Z',
    nextAttempt: '2026-10-05T14:00:00Z',
    priority: 'medium',
    createdAt: '2026-10-03T14:00:00Z'
  },
  {
    id: 'lead-1019',
    name: 'Leila Mansour',
    phone: '+971 52 765 4321',
    email: 'leila.m@fictional-domain.ae',
    source: 'Bayut Inbound Form',
    consent: true,
    consentDate: '2026-10-02T16:45:00Z',
    optOut: false,
    doNotCall: false,
    location: 'Business Bay',
    budget: 'AED 1.7M',
    propertyInterest: 'Studio & 1-bed',
    timeline: 'Immediate',
    notes: 'Busy line on initial attempt.',
    status: 'queued',
    retryCount: 1,
    lastAttempt: '2026-10-04T11:00:00Z',
    nextAttempt: '2026-10-05T15:30:00Z',
    priority: 'medium',
    createdAt: '2026-10-02T16:45:00Z'
  },

  // 1 WRONG NUMBER
  {
    id: 'lead-1020',
    name: 'Ahmed Qasim (Flagged)',
    phone: '+971 50 111 2233',
    email: 'ahmed.q@fictional-domain.ae',
    source: 'Web Scraping / Untrusted Source',
    consent: false,
    consentDate: '',
    optOut: false,
    doNotCall: false,
    location: 'Unknown',
    budget: 'Unknown',
    propertyInterest: 'None',
    timeline: 'None',
    notes: 'Recipient answered previously stating wrong person.',
    status: 'blocked',
    callOutcome: 'WRONG_NUMBER',
    priority: 'low',
    retryCount: 0,
    createdAt: '2026-09-15T08:00:00Z'
  }
];

export const INITIAL_CALLS: Call[] = [
  {
    callId: 'call-demo-001',
    leadId: 'lead-1001',
    leadName: 'Arun Kumar',
    leadPhone: '+971 50 123 4567',
    startTime: '2026-10-04T11:20:00Z',
    endTime: '2026-10-04T11:22:15Z',
    duration: 135,
    status: 'completed',
    outcome: 'HOT',
    score: 88,
    summary: 'Arun is actively looking to purchase a 2-bedroom apartment in Dubai Marina for personal family use. Budget is AED 1.8M - 2.2M. Decision timeline is within 3 weeks. Expressed clear interest and requested a senior sales agent callback tomorrow afternoon.',
    transcript: [
      { id: '1', role: 'ai', text: 'Hello, am I speaking with Arun Kumar?', timestamp: '11:20:02' },
      { id: '2', role: 'customer', text: 'Yes, this is Arun.', timestamp: '11:20:04' },
      { id: '3', role: 'ai', text: "Hi Arun, I'm an AI assistant calling from Lyka Realty regarding property investment opportunities in Dubai. Is now a good time for a quick 2-minute conversation?", timestamp: '11:20:07' },
      { id: '4', role: 'customer', text: 'Yes, sure, I have a few minutes.', timestamp: '11:20:11' },
      { id: '5', role: 'ai', text: 'Are you currently looking to buy a property, or are you just exploring options?', timestamp: '11:20:14' },
      { id: '6', role: 'customer', text: 'I am actively looking to buy an apartment in Dubai.', timestamp: '11:20:18' },
      { id: '7', role: 'ai', text: 'Got it! And would this property be for your own personal use or as an investment?', timestamp: '11:20:22' },
      { id: '8', role: 'customer', text: 'It will be for personal use for my family.', timestamp: '11:20:26' },
      { id: '9', role: 'ai', text: 'Understood. Do you have an approximate budget range in mind?', timestamp: '11:20:30' },
      { id: '10', role: 'customer', text: 'Around 1.8 to 2.2 million Dirhams.', timestamp: '11:20:34' },
      { id: '11', role: 'ai', text: 'Which location or area in Dubai are you mainly interested in?', timestamp: '11:20:38' },
      { id: '12', role: 'customer', text: 'Dubai Marina or near JBR waterfront.', timestamp: '11:20:42' },
      { id: '13', role: 'ai', text: 'And when are you looking to make a purchase decision?', timestamp: '11:20:46' },
      { id: '14', role: 'customer', text: 'Within the next two to three weeks. Could a senior agent call me tomorrow to show floor plans?', timestamp: '11:20:52' },
      { id: '15', role: 'ai', text: 'Absolutely! I will arrange for a licensed Lyka Realty sales agent to contact you tomorrow afternoon with verified floor plans. Have a great day!', timestamp: '11:20:58' }
    ],
    recordingStatus: 'simulated',
    nextAction: 'Sales agent callback tomorrow afternoon',
    callbackTime: '2026-10-05T14:00:00Z',
    questionsAsked: 5,
    qualificationData: {
      interestScore: 28,
      intentScore: 18,
      budgetScore: 20,
      locationScore: 15,
      timelineScore: 15,
      totalScore: 96,
      interestDetail: 'High intent buyer, active search',
      intentType: 'own_use',
      budgetRange: 'AED 1.8M - 2.2M',
      preferredLocation: 'DUBAI MARINA',
      decisionTimeline: 'Within 3 weeks',
      agentCallbackRequested: true,
      notes: 'Urgent relocation, pre-approved mortgage.'
    },
    complianceChecks: {
      eligible: true,
      checks: {
        consent: true,
        source: true,
        optOut: true,
        doNotCall: true,
        callingHours: true,
        killSwitch: true
      }
    },
    retryNumber: 0,
    responseDelayMs: 620
  },
  {
    callId: 'call-demo-002',
    leadId: 'lead-1002',
    leadName: 'Fatima Al-Mansoor',
    leadPhone: '+971 55 987 6543',
    startTime: '2026-10-04T12:05:00Z',
    endTime: '2026-10-04T12:07:10Z',
    duration: 130,
    status: 'completed',
    outcome: 'HOT',
    score: 92,
    summary: 'Fatima is a seasoned high-net-worth investor looking for high rental yield in Downtown Dubai. Cash budget AED 3M - 4.5M. Ready to commit within 1 month. Requested broker callback with net ROI breakdown.',
    transcript: [
      { id: '1', role: 'ai', text: 'Hello, am I speaking with Fatima Al-Mansoor?', timestamp: '12:05:02' },
      { id: '2', role: 'customer', text: 'Yes, speaking.', timestamp: '12:05:04' },
      { id: '3', role: 'ai', text: "Hi Fatima, I'm an AI assistant calling from Lyka Realty regarding property opportunities. Is now a good time for a quick conversation?", timestamp: '12:05:08' },
      { id: '4', role: 'customer', text: 'Yes, I am looking into investment properties right now.', timestamp: '12:05:13' },
      { id: '5', role: 'ai', text: 'Would this be for your own use or as an investment?', timestamp: '12:05:17' },
      { id: '6', role: 'customer', text: 'Pure investment. I want at least 7.5% net rental yield.', timestamp: '12:05:22' },
      { id: '7', role: 'ai', text: 'Understood. Do you have an approximate budget range in mind?', timestamp: '12:05:26' },
      { id: '8', role: 'customer', text: 'Three to four and a half million AED cash.', timestamp: '12:05:31' },
      { id: '9', role: 'ai', text: 'Which location or area in Dubai are you mainly interested in?', timestamp: '12:05:35' },
      { id: '10', role: 'customer', text: 'Downtown Dubai or Business Bay.', timestamp: '12:05:39' },
      { id: '11', role: 'ai', text: 'When are you looking to make a decision?', timestamp: '12:05:43' },
      { id: '12', role: 'customer', text: 'Within the next two weeks if the numbers make sense.', timestamp: '12:05:48' },
      { id: '13', role: 'ai', text: 'I will arrange for our senior investment specialist to send the ROI analysis and call you. Have a great day!', timestamp: '12:05:53' }
    ],
    recordingStatus: 'simulated',
    nextAction: 'Senior broker ROI consultation',
    callbackTime: '2026-10-05T11:00:00Z',
    questionsAsked: 5,
    qualificationData: {
      interestScore: 28,
      intentScore: 20,
      budgetScore: 20,
      locationScore: 15,
      timelineScore: 15,
      totalScore: 98,
      interestDetail: 'High-yield investor',
      intentType: 'investment',
      budgetRange: 'AED 3.0M - 4.5M',
      preferredLocation: 'DOWNTOWN DUBAI',
      decisionTimeline: 'Immediate / 2 weeks',
      agentCallbackRequested: true,
      notes: 'Cash buyer, requires yield validation.'
    },
    complianceChecks: {
      eligible: true,
      checks: {
        consent: true,
        source: true,
        optOut: true,
        doNotCall: true,
        callingHours: true,
        killSwitch: true
      }
    },
    retryNumber: 0,
    responseDelayMs: 590
  },
  {
    callId: 'call-demo-003',
    leadId: 'lead-1006',
    leadName: 'Tariq Hassan',
    leadPhone: '+971 54 883 2190',
    startTime: '2026-10-04T14:10:00Z',
    endTime: '2026-10-04T14:11:05Z',
    duration: 65,
    status: 'completed',
    outcome: 'WARM',
    score: 55,
    summary: 'Tariq was in an executive meeting and could not speak at length. Confirmed general interest in Creek Harbour apartments around AED 1.5M. Requested human agent callback tomorrow at 3 PM.',
    transcript: [
      { id: '1', role: 'ai', text: 'Hello, am I speaking with Tariq Hassan?', timestamp: '14:10:02' },
      { id: '2', role: 'customer', text: "Yes, but I am in a board meeting right now. Who is this?", timestamp: '14:10:06' },
      { id: '3', role: 'ai', text: "I'm an AI assistant from Lyka Realty. No problem at all! Would you prefer that a sales agent contact you at another time?", timestamp: '14:10:10' },
      { id: '4', role: 'customer', text: 'Yes, please call me tomorrow around 3 PM regarding Creek Harbour.', timestamp: '14:10:16' },
      { id: '5', role: 'ai', text: "Understood. I've noted that for tomorrow at 3 PM. Thank you for your time and have a productive meeting.", timestamp: '14:10:21' }
    ],
    recordingStatus: 'simulated',
    nextAction: 'Agent callback scheduled for tomorrow 3:00 PM',
    callbackTime: '2026-10-05T15:00:00Z',
    questionsAsked: 1,
    qualificationData: {
      interestScore: 18,
      intentScore: 12,
      budgetScore: 15,
      locationScore: 10,
      timelineScore: 10,
      totalScore: 65,
      interestDetail: 'Interested in Creek Harbour',
      intentType: 'exploring',
      budgetRange: 'AED 1.5M',
      preferredLocation: 'CREEK HARBOUR',
      decisionTimeline: 'Callback requested',
      agentCallbackRequested: true,
      notes: 'Busy, polite callback request.'
    },
    complianceChecks: {
      eligible: true,
      checks: {
        consent: true,
        source: true,
        optOut: true,
        doNotCall: true,
        callingHours: true,
        killSwitch: true
      }
    },
    retryNumber: 0,
    responseDelayMs: 640
  },
  {
    callId: 'call-demo-004',
    leadId: 'lead-1011',
    leadName: 'David Miller',
    leadPhone: '+971 56 718 3920',
    startTime: '2026-10-04T15:30:00Z',
    endTime: '2026-10-04T15:31:10Z',
    duration: 70,
    status: 'completed',
    outcome: 'COLD',
    score: 22,
    summary: 'David stated he was merely downloading market research papers for personal interest and has no intention to purchase any property in the foreseeable future. Call politely concluded.',
    transcript: [
      { id: '1', role: 'ai', text: 'Hello, am I speaking with David Miller?', timestamp: '15:30:02' },
      { id: '2', role: 'customer', text: 'Yes, speaking.', timestamp: '15:30:05' },
      { id: '3', role: 'ai', text: "Hi David, I'm an AI assistant calling from Lyka Realty. Are you currently looking to buy a property or exploring options?", timestamp: '15:30:09' },
      { id: '4', role: 'customer', text: 'Honestly I was just reading an article online. I have no budget and no plans to buy anything in Dubai.', timestamp: '15:30:17' },
      { id: '5', role: 'ai', text: 'Understood completely. Thank you for your time, David, and have a wonderful day!', timestamp: '15:30:22' }
    ],
    recordingStatus: 'simulated',
    nextAction: 'No follow up needed (Cold lead)',
    questionsAsked: 1,
    qualificationData: {
      interestScore: 5,
      intentScore: 5,
      budgetScore: 5,
      locationScore: 5,
      timelineScore: 2,
      totalScore: 22,
      interestDetail: 'No intent to buy',
      intentType: 'exploring',
      budgetRange: 'None',
      preferredLocation: 'None',
      decisionTimeline: 'None',
      agentCallbackRequested: false,
      notes: 'Market reader only.'
    },
    complianceChecks: {
      eligible: true,
      checks: {
        consent: true,
        source: true,
        optOut: true,
        doNotCall: true,
        callingHours: true,
        killSwitch: true
      }
    },
    retryNumber: 0,
    responseDelayMs: 610
  },
  {
    callId: 'call-demo-005',
    leadId: 'lead-1016',
    leadName: 'Khalid Al-Nuaimi',
    leadPhone: '+971 50 998 7766',
    startTime: '2026-10-04T16:00:00Z',
    endTime: '2026-10-04T16:00:45Z',
    duration: 45,
    status: 'completed',
    outcome: 'OPT_OUT',
    score: 0,
    summary: 'Lead expressed frustration with unsolicited calls. Stated: "Remove my number and never call me again." AI immediately complied, ended call politely, and added number to the permanent compliance block list.',
    transcript: [
      { id: '1', role: 'ai', text: 'Hello, am I speaking with Khalid Al-Nuaimi?', timestamp: '16:00:02' },
      { id: '2', role: 'customer', text: "Stop calling me! Remove my number from your database immediately!", timestamp: '16:00:07' },
      { id: '3', role: 'ai', text: "Understood. I will immediately remove your number from our contact list and ensure you are not called again. Have a good day.", timestamp: '16:00:12' }
    ],
    recordingStatus: 'simulated',
    nextAction: 'PERMANENT BLOCKLIST ENFORCED',
    questionsAsked: 0,
    qualificationData: {
      interestScore: 0,
      intentScore: 0,
      budgetScore: 0,
      locationScore: 0,
      timelineScore: 0,
      totalScore: 0,
      interestDetail: 'Opt-Out Request',
      notes: 'Customer demanded immediate removal from call list.'
    },
    complianceChecks: {
      eligible: true,
      checks: {
        consent: true,
        source: true,
        optOut: true,
        doNotCall: true,
        callingHours: true,
        killSwitch: true
      }
    },
    retryNumber: 0,
    responseDelayMs: 240
  },
  {
    callId: 'call-demo-006',
    leadId: 'lead-1018',
    leadName: 'Suresh Menon',
    leadPhone: '+971 56 812 3490',
    startTime: '2026-10-04T16:30:00Z',
    endTime: '2026-10-04T16:30:35Z',
    duration: 35,
    status: 'completed',
    outcome: 'NO_ANSWER',
    score: 0,
    summary: 'Outbound attempt dialed. Rang for 30 seconds without customer response or reached carrier voicemail. Queued for scheduled retry 1 of 2.',
    transcript: [
      { id: '1', role: 'system', text: 'Dialing +971 56 812 3490...', timestamp: '16:30:00' },
      { id: '2', role: 'system', text: 'Ringing [Tone 1]', timestamp: '16:30:05' },
      { id: '3', role: 'system', text: 'Ringing [Tone 2]', timestamp: '16:30:12' },
      { id: '4', role: 'system', text: 'Ringing [Tone 3]', timestamp: '16:30:20' },
      { id: '5', role: 'system', text: 'No Answer. Timeout reached. Call ended.', timestamp: '16:30:35' }
    ],
    recordingStatus: 'unavailable',
    nextAction: 'Auto-retry scheduled (Attempt 1 of 2)',
    questionsAsked: 0,
    qualificationData: {
      interestScore: 0,
      intentScore: 0,
      budgetScore: 0,
      locationScore: 0,
      timelineScore: 0,
      totalScore: 0
    },
    complianceChecks: {
      eligible: true,
      checks: {
        consent: true,
        source: true,
        optOut: true,
        doNotCall: true,
        callingHours: true,
        killSwitch: true
      }
    },
    retryNumber: 1,
    responseDelayMs: 0
  },
  {
    callId: 'call-demo-007',
    leadId: 'lead-1020',
    leadName: 'Ahmed Qasim (Flagged)',
    leadPhone: '+971 50 111 2233',
    startTime: '2026-10-04T17:15:00Z',
    endTime: '2026-10-04T17:15:40Z',
    duration: 40,
    status: 'completed',
    outcome: 'WRONG_NUMBER',
    score: 0,
    summary: 'Receiver indicated that the number does not belong to Ahmed Qasim and asked to stop calling. Lead marked as WRONG_NUMBER and permanently removed from active queue.',
    transcript: [
      { id: '1', role: 'ai', text: 'Hello, am I speaking with Ahmed Qasim?', timestamp: '17:15:02' },
      { id: '2', role: 'customer', text: "No, you have the wrong number. I don't know any Ahmed.", timestamp: '17:15:06' },
      { id: '3', role: 'ai', text: "My apologies for disturbing you! I will mark this number as incorrect so you are not called again. Have a good day.", timestamp: '17:15:11' }
    ],
    recordingStatus: 'simulated',
    nextAction: 'Removed from active queue (Wrong number)',
    questionsAsked: 0,
    qualificationData: {
      interestScore: 0,
      intentScore: 0,
      budgetScore: 0,
      locationScore: 0,
      timelineScore: 0,
      totalScore: 0,
      notes: 'Wrong number confirmed.'
    },
    complianceChecks: {
      eligible: true,
      checks: {
        consent: true,
        source: true,
        optOut: true,
        doNotCall: true,
        callingHours: true,
        killSwitch: true
      }
    },
    retryNumber: 0,
    responseDelayMs: 270
  }
];

export const INITIAL_BLOCKLIST: BlockListItem[] = [
  {
    id: 'blk-001',
    phone: '+971 50 998 7766',
    name: 'Khalid Al-Nuaimi',
    reason: 'Customer Opt-Out',
    dateAdded: '2026-10-04T16:00:15Z',
    source: 'Call #call-demo-005 Opt-Out Voice Trigger',
    addedBy: 'AI Compliance Guard',
    permanent: true
  },
  {
    id: 'blk-002',
    phone: '+971 55 432 1098',
    name: 'Amina Al-Subaie',
    reason: 'Do Not Call',
    dateAdded: '2026-09-20T10:00:00Z',
    source: 'UAE National DNC Registry Import',
    addedBy: 'Compliance Officer',
    permanent: true
  },
  {
    id: 'blk-003',
    phone: '+971 50 111 2233',
    name: 'Ahmed Qasim (Wrong Number)',
    reason: 'Wrong Number',
    dateAdded: '2026-10-04T17:15:15Z',
    source: 'Call #call-demo-007 Verification',
    addedBy: 'AI Compliance Guard',
    permanent: false
  }
];

export const INITIAL_CALLBACKS: Callback[] = [
  {
    id: 'cb-101',
    leadId: 'lead-1001',
    leadName: 'Arun Kumar',
    leadPhone: '+971 50 123 4567',
    callbackDate: 'Tomorrow (2026-10-06)',
    callbackTime: '14:00 (2:00 PM)',
    assignedAgent: 'Michael Sterling (Senior Waterfront Advisor)',
    status: 'Scheduled',
    notes: 'Send 2-bed Dubai Marina layouts before the call. Pre-approved mortgage.',
    createdAt: '2026-10-04T11:21:00Z'
  },
  {
    id: 'cb-102',
    leadId: 'lead-1002',
    leadName: 'Fatima Al-Mansoor',
    leadPhone: '+971 55 987 6543',
    callbackDate: 'Tomorrow (2026-10-06)',
    callbackTime: '11:00 (11:00 AM)',
    assignedAgent: 'Layla Al-Sayed (Head of Investments)',
    status: 'Scheduled',
    notes: 'Cash buyer. Wants net yield analysis for Downtown luxury units.',
    createdAt: '2026-10-04T12:06:00Z'
  },
  {
    id: 'cb-103',
    leadId: 'lead-1006',
    leadName: 'Tariq Hassan',
    leadPhone: '+971 54 883 2190',
    callbackDate: 'Tomorrow (2026-10-06)',
    callbackTime: '15:00 (3:00 PM)',
    assignedAgent: 'Zayn Tariq (Sales Executive)',
    status: 'Scheduled',
    notes: 'Busy customer requested direct call at 3 PM.',
    createdAt: '2026-10-04T14:10:30Z'
  }
];

export const INITIAL_AUDIT_LOGS: AuditEvent[] = [
  {
    id: 'aud-001',
    timestamp: '2026-10-04T17:15:20Z',
    user: 'AI Telephony Engine',
    action: 'Wrong Number Flagged',
    entity: 'Lead #lead-1020',
    details: 'Customer stated wrong person. Number removed from calling list.'
  },
  {
    id: 'aud-002',
    timestamp: '2026-10-04T16:00:20Z',
    user: 'AI Telephony Engine',
    action: 'Opt-Out Enforced',
    entity: 'Lead #lead-1016 (+971 50 998 7766)',
    details: 'Customer requested opt-out. Added to permanent block list. Status set to OPT_OUT.'
  },
  {
    id: 'aud-003',
    timestamp: '2026-10-04T12:07:15Z',
    user: 'AI Telephony Engine',
    action: 'Hot Lead Qualified',
    entity: 'Lead #lead-1002 (Fatima Al-Mansoor)',
    details: 'Score: 92/100. Intent: Investment. Budget: AED 3-4.5M. Sales alert sent.'
  },
  {
    id: 'aud-004',
    timestamp: '2026-10-04T11:22:20Z',
    user: 'AI Telephony Engine',
    action: 'Hot Lead Qualified',
    entity: 'Lead #lead-1001 (Arun Kumar)',
    details: 'Score: 88/100. Intent: Own Use. Budget: AED 1.8-2.2M. Sales alert sent.'
  },
  {
    id: 'aud-005',
    timestamp: '2026-10-04T09:00:00Z',
    user: 'Admin (System)',
    action: 'Queue Initialized',
    entity: 'Calling Queue',
    details: 'Calling queue opened for approved consented leads batch v2026-Q4.'
  }
];
