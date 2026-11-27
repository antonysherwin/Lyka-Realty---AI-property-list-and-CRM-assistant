import { CallOutcome, QualificationData } from '../types';

export function calculateLeadScore(data: Partial<QualificationData>, forcedOutcome?: CallOutcome): {
  data: QualificationData;
  score: number;
  outcome: CallOutcome;
} {
  const interestScore = Math.min(30, Math.max(0, data.interestScore ?? 0));
  const intentScore = Math.min(20, Math.max(0, data.intentScore ?? 0));
  const budgetScore = Math.min(20, Math.max(0, data.budgetScore ?? 0));
  const locationScore = Math.min(15, Math.max(0, data.locationScore ?? 0));
  const timelineScore = Math.min(15, Math.max(0, data.timelineScore ?? 0));

  const totalScore = interestScore + intentScore + budgetScore + locationScore + timelineScore;

  const qualData: QualificationData = {
    interestScore,
    intentScore,
    budgetScore,
    locationScore,
    timelineScore,
    totalScore,
    interestDetail: data.interestDetail || '',
    intentType: data.intentType || 'exploring',
    budgetRange: data.budgetRange || '',
    preferredLocation: data.preferredLocation || '',
    decisionTimeline: data.decisionTimeline || '',
    agentCallbackRequested: data.agentCallbackRequested ?? false,
    notes: data.notes || '',
  };

  if (forcedOutcome) {
    return { data: qualData, score: totalScore, outcome: forcedOutcome };
  }

  // Business logic classification
  let outcome: CallOutcome = 'COLD';

  if (totalScore >= 75 && (qualData.agentCallbackRequested || timelineScore >= 10) && budgetScore >= 10 && interestScore >= 20) {
    outcome = 'HOT';
  } else if (totalScore >= 40) {
    outcome = 'WARM';
  } else {
    outcome = 'COLD';
  }

  return { data: qualData, score: totalScore, outcome };
}

export function analyzeTranscriptForQualification(
  transcript: { role: string; text: string }[]
): {
  qualification: QualificationData;
  detectedIntent: string;
  suggestedOutcome?: CallOutcome;
} {
  const customerMessages = transcript.filter((t) => t.role === 'customer');
  const customerText = customerMessages.map((t) => t.text).join('\n').toLowerCase();
  const fullText = transcript
    .map((t) => `${t.role}: ${t.text}`)
    .join('\n')
    .toLowerCase();

  const isCustomerBuying =
    customerText.includes('will buy') ||
    customerText.includes('want to buy') ||
    customerText.includes('looking to buy') ||
    customerText.includes('ready to buy') ||
    customerText.includes('actively looking') ||
    customerText.includes('buy a property') ||
    customerText.includes('buy an apartment') ||
    customerText.includes('buy a villa') ||
    customerText.includes('purchase') ||
    customerText.includes('looking for');

  // Check critical opt-out triggers ONLY on customer text (not AI statements), and only if not buying
  const optOutTriggers = [
    'don\'t call me again',
    'dont call me again',
    'do not call',
    'remove my number',
    'stop calling',
    'not interested, don\'t contact me',
    'take me off',
    'unsubscribe',
    'never call again'
  ];
  if (!isCustomerBuying && optOutTriggers.some((t) => customerText.includes(t))) {
    return {
      qualification: {
        interestScore: 0,
        intentScore: 0,
        budgetScore: 0,
        locationScore: 0,
        timelineScore: 0,
        totalScore: 0,
        notes: 'Customer explicitly requested opt-out and removal from contact list.'
      },
      detectedIntent: 'Opt-Out Request',
      suggestedOutcome: 'OPT_OUT'
    };
  }

  // Check wrong number triggers ONLY on customer text
  const wrongNumberTriggers = [
    'wrong number',
    'not ahmed',
    'not arun',
    'you have the wrong person',
    'wrong person'
  ];
  if (!isCustomerBuying && wrongNumberTriggers.some((t) => customerText.includes(t))) {
    return {
      qualification: {
        interestScore: 0,
        intentScore: 0,
        budgetScore: 0,
        locationScore: 0,
        timelineScore: 0,
        totalScore: 0,
        notes: 'Receiver stated this is a wrong number.'
      },
      detectedIntent: 'Wrong Number',
      suggestedOutcome: 'WRONG_NUMBER'
    };
  }

  // Evaluate interest
  let interestScore = 0;
  let interestDetail = '';
  if (fullText.includes('actively looking') || fullText.includes('very interested') || fullText.includes('yes definitely') || fullText.includes('ready to buy')) {
    interestScore = 28;
    interestDetail = 'High interest, actively seeking properties';
  } else if (fullText.includes('interested') || fullText.includes('looking to buy') || fullText.includes('exploring options') || fullText.includes('yes, sure') || fullText.includes('yes i am')) {
    interestScore = 20;
    interestDetail = 'General interest in real estate opportunities';
  } else if (fullText.includes('not really') || fullText.includes('not interested') || fullText.includes('no thanks') || fullText.includes('not looking')) {
    interestScore = 0;
    interestDetail = 'No current interest';
  } else {
    interestScore = 10;
    interestDetail = 'Preliminary exploration';
  }

  // Evaluate intent
  let intentScore = 0;
  let intentType: 'own_use' | 'investment' | 'exploring' = 'exploring';
  if (fullText.includes('own use') || fullText.includes('myself') || fullText.includes('personal') || fullText.includes('live in') || fullText.includes('family')) {
    intentScore = 18;
    intentType = 'own_use';
  } else if (fullText.includes('invest') || fullText.includes('roi') || fullText.includes('rental yield') || fullText.includes('capital appreciation')) {
    intentScore = 20;
    intentType = 'investment';
  } else {
    intentScore = 10;
    intentType = 'exploring';
  }

  // Evaluate budget
  let budgetScore = 0;
  let budgetRange = '';
  if (fullText.includes('million') || fullText.includes('m') || fullText.includes('aed') || fullText.includes('k') || /\d+/.test(fullText)) {
    if (fullText.includes('3m') || fullText.includes('3 million') || fullText.includes('5m') || fullText.includes('luxury') || fullText.includes('2m') || fullText.includes('1.5m')) {
      budgetScore = 20;
      budgetRange = 'AED 1.5M - AED 3.5M+ (Prime)';
    } else if (fullText.includes('1m') || fullText.includes('800') || fullText.includes('500k')) {
      budgetScore = 15;
      budgetRange = 'AED 800K - AED 1.2M';
    } else {
      budgetScore = 12;
      budgetRange = 'Flexible / Moderate budget';
    }
  } else {
    budgetScore = 5;
    budgetRange = 'Not specified / Undecided';
  }

  // Evaluate location
  let locationScore = 0;
  let preferredLocation = '';
  const locations = ['dubai marina', 'downtown', 'business bay', 'palm jumeirah', 'creek', 'hills', 'jlt', 'abu dhabi', 'ras al khaimah'];
  for (const loc of locations) {
    if (fullText.includes(loc)) {
      locationScore = 15;
      preferredLocation = loc.toUpperCase();
      break;
    }
  }
  if (!preferredLocation) {
    if (fullText.includes('anywhere') || fullText.includes('near metro') || fullText.includes('sea view') || fullText.includes('central')) {
      locationScore = 10;
      preferredLocation = 'Central Dubai / Prime Areas';
    } else {
      locationScore = 5;
      preferredLocation = 'Undecided';
    }
  }

  // Evaluate timeline
  let timelineScore = 0;
  let decisionTimeline = '';
  let agentCallbackRequested = false;
  if (fullText.includes('this week') || fullText.includes('immediate') || fullText.includes('next month') || fullText.includes('soon') || fullText.includes('ready to decide') || fullText.includes('speak with agent') || fullText.includes('call me tomorrow') || fullText.includes('yes callback')) {
    timelineScore = 15;
    decisionTimeline = 'Immediate / Within 1 month';
    agentCallbackRequested = true;
  } else if (fullText.includes('3 months') || fullText.includes('few months') || fullText.includes('this quarter')) {
    timelineScore = 10;
    decisionTimeline = '1-3 months';
  } else {
    timelineScore = 5;
    decisionTimeline = 'Exploring / 6+ months';
  }

  const { data: qualification, score, outcome } = calculateLeadScore({
    interestScore,
    intentScore,
    budgetScore,
    locationScore,
    timelineScore,
    interestDetail,
    intentType,
    budgetRange,
    preferredLocation,
    decisionTimeline,
    agentCallbackRequested,
  });

  return {
    qualification,
    detectedIntent: outcome === 'HOT' ? 'High Purchase Intent' : outcome === 'WARM' ? 'Nurture / Follow-up' : 'Not Interested / Cold',
    suggestedOutcome: outcome,
  };
}
