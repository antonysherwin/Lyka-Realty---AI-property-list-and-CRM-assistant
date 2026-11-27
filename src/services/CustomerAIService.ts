import { CustomerMatchCriteria, PropertyRecommendationResult } from '../types/property';
import { PropertyService } from './PropertyService';
import { PropertyMatchingService } from './PropertyMatchingService';

export interface CustomerAIResponse {
  reply: string;
  criteria: CustomerMatchCriteria;
  recommendations: PropertyRecommendationResult[];
  intent: string;
  isExploratory: boolean;
}

export interface ExtractedCustomerContact {
  name?: string;
  phone?: string;
  location?: string;
}

/**
 * Detects whether the given input text is in Tamil (Unicode script or conversational Tanglish)
 */
export function isTamilInput(text: string): boolean {
  if (!text) return false;
  // 1. Tamil Unicode block (U+0B80 to U+0BFF)
  if (/[\u0B80-\u0BFF]/.test(text)) return true;

  // 2. Common Tanglish real estate & conversational words
  const lower = text.toLowerCase();
  const tanglishPatterns = [
    /\bvanakkam\b/,
    /\benakku\b/,
    /\bvenum\b/,
    /\bvendum\b/,
    /\bveedu\b/,
    /\birukka\b/,
    /\birukku\b/,
    /\bsollunga\b/,
    /\bkedaikkuma\b/,
    /\bepdi\b/,
    /\beppadi\b/,
    /\bevvalavu\b/,
    /\bvilai\b/,
    /\bunga\b/,
    /\bungalukku\b/,
    /\bnandri\b/,
    /\bromba\b/,
    /\baama\b/,
    /\billai\b/,
    /\btheriyala\b/,
    /\bvanganum\b/,
    /\bpannanum\b/,
    /\bpodhum\b/,
    /\bpaakanum\b/,
    /\bdubai la\b/,
    /\bdubaila\b/,
    /\benga\b/,
    /\bkonjam\b/,
    /\bseri\b/,
    /\bkudunga\b/,
  ];
  return tanglishPatterns.some((pat) => pat.test(lower));
}

export function extractCustomerContactDetails(text: string): ExtractedCustomerContact {
  const result: ExtractedCustomerContact = {};
  if (!text) return result;

  const trimmed = text.trim();

  // 1. Phone number extraction
  const phoneMatch = trimmed.match(/(?:\+?\d{1,4}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,4}|\b05\d{8}\b|\b\+?\d{8,14}\b/);
  if (phoneMatch) {
    const rawNum = phoneMatch[0].trim();
    if (rawNum.replace(/\D/g, '').length >= 7) {
      result.phone = rawNum;
    }
  }

  // 2. Name extraction (English & Tamil)
  const namePatterns = [
    /(?:my name is|i am|i'm|this is|call me|name\s*[:\s]|என் பெயர்|பெயர்\s*[:\s])\s*([A-Za-z\u0B80-\u0BFF\s]{2,30})/i,
    /^(?:mr\.?|mrs\.?|ms\.?|dr\.?)\s+([A-Za-z\u0B80-\u0BFF\s]{2,30})/i,
  ];

  for (const pat of namePatterns) {
    const match = trimmed.match(pat);
    if (match && match[1]) {
      const candidate = match[1].trim().split(/[,.]|\s+(?:and|from|my|phone|mobile|cell|living|in|with|email|looking|ஊர்|இருந்து)\b/i)[0].trim();
      const lower = candidate.toLowerCase();
      if (candidate.length >= 2 && !/^(looking|interested|want|searching|here|hello|hi|hey|good|a|an|the|customer|வணக்கம்)$/i.test(lower)) {
        result.name = candidate;
        break;
      }
    }
  }

  // 3. Location extraction (city, state, or country in English & Tamil)
  const locPatterns = [
    /(?:from|living in|live in|located in|based in|residing in|city\s*[:\s]|country\s*[:\s]|address\s*[:\s]|ஊர்\s*[:\s]|நாடு\s*[:\s]|இருந்து)\s*([A-Za-z\u0B80-\u0BFF\s]{2,30})/i,
  ];

  for (const pat of locPatterns) {
    const match = trimmed.match(pat);
    if (match && match[1]) {
      const candidate = match[1].trim().split(/[,.]|\s+(?:and|with|my|phone|budget|looking|interested|want)\b/i)[0].trim();
      if (candidate.length >= 2) {
        result.location = candidate;
        break;
      }
    }
  }

  if (!result.location) {
    const knownPlaces = [
      'Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Ras Al Khaimah', 'Fujairah', 'Umm Al Quwain',
      'UAE', 'United Arab Emirates', 'Saudi Arabia', 'Riyadh', 'Jeddah', 'Qatar', 'Doha',
      'Kuwait', 'Oman', 'Muscat', 'Bahrain', 'India', 'Mumbai', 'Delhi', 'Bangalore', 'Hyderabad',
      'London', 'UK', 'United Kingdom', 'USA', 'United States', 'New York', 'California', 'Canada',
      'Toronto', 'Vancouver', 'Australia', 'Sydney', 'Melbourne', 'Germany', 'France', 'Paris',
      'Singapore', 'Pakistan', 'Karachi', 'Lahore', 'Russia', 'Moscow', 'China'
    ];
    for (const place of knownPlaces) {
      if (new RegExp(`\\b${place}\\b`, 'i').test(trimmed)) {
        result.location = place;
        break;
      }
    }
  }

  // Handle comma-separated quick inputs e.g. "Arun Kumar, +971501234567, Dubai"
  const commaParts = trimmed.split(/[,;\n]/).map((p) => p.trim()).filter(Boolean);
  if (commaParts.length >= 2) {
    for (const part of commaParts) {
      if (!result.phone && /(?:\+?\d{1,4}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,4}|\b05\d{8}\b|\b\+?\d{8,14}\b/.test(part)) {
        result.phone = part;
      } else if (!result.name && /^[A-Za-z\s]{2,30}$/.test(part) && !/^(dubai|abu dhabi|sharjah|uae|india|uk|usa|apartment|villa|studio)$/i.test(part)) {
        result.name = part;
      } else if (!result.location && /^[A-Za-z\s]{2,30}$/.test(part) && /^(dubai|abu dhabi|sharjah|uae|india|uk|usa|london|qatar|saudi|canada|germany|france|singapore)$/i.test(part)) {
        result.location = part;
      }
    }
  }

  return result;
}

function normalizeCriteria(
  raw: any,
  existing: CustomerMatchCriteria = {},
  queryText: string = ''
): CustomerMatchCriteria {
  const norm: CustomerMatchCriteria = { ...existing };
  const qLower = queryText.toLowerCase();

  // 1. Locations
  let locs: string[] = Array.isArray(raw?.locations) ? [...raw.locations] : (existing.locations ? [...existing.locations] : []);
  if (raw?.location && typeof raw.location === 'string') {
    locs.push(raw.location);
  }
  if (qLower.includes('marina')) locs.push('Dubai Marina');
  if (qLower.includes('downtown')) locs.push('Downtown Dubai');
  if (qLower.includes('jvc') || qLower.includes('jumeirah village')) locs.push('Jumeirah Village Circle (JVC)');
  if (qLower.includes('palm')) locs.push('Palm Jumeirah');
  if (qLower.includes('creek')) locs.push('Dubai Creek Harbour');
  if (qLower.includes('dubai south') || qLower.includes('expo')) locs.push('Dubai South');
  if (qLower.includes('damac hills')) locs.push('Damac Hills 2');

  if (locs.length > 0) {
    norm.locations = Array.from(
      new Set(
        locs.map((l) => {
          const lower = l.toLowerCase();
          if (lower.includes('marina')) return 'Dubai Marina';
          if (lower.includes('downtown')) return 'Downtown Dubai';
          if (lower.includes('jvc') || lower.includes('jumeirah village')) return 'Jumeirah Village Circle (JVC)';
          if (lower.includes('palm')) return 'Palm Jumeirah';
          if (lower.includes('creek')) return 'Dubai Creek Harbour';
          if (lower.includes('south')) return 'Dubai South';
          if (lower.includes('damac')) return 'Damac Hills 2';
          return l;
        })
      )
    );
  }

  // 2. Bedrooms
  const isAskingForAll = qLower.includes('all properties') || qLower.includes('all the properties') || qLower.includes('any bedroom') || qLower.includes('show all');
  
  if (isAskingForAll) {
    delete norm.bedrooms;
  } else {
    let beds: number[] = Array.isArray(raw?.bedrooms) ? [...raw.bedrooms] : (existing.bedrooms ? [...existing.bedrooms] : []);
    if (typeof raw?.bedrooms === 'number') beds.push(raw.bedrooms);
    if (typeof raw?.bedroom === 'number') beds.push(raw.bedroom);
    if (qLower.includes('studio')) beds.push(0);
    if (qLower.includes('1 bed') || qLower.includes('1-bed') || qLower.includes('1br') || qLower.includes('one bed') || qLower.includes('1 bhk')) beds.push(1);
    if (qLower.includes('2 bed') || qLower.includes('2-bed') || qLower.includes('2br') || qLower.includes('two bed') || qLower.includes('2 bhk')) beds.push(2);
    if (qLower.includes('3 bed') || qLower.includes('3-bed') || qLower.includes('3br') || qLower.includes('three bed') || qLower.includes('3 bhk')) beds.push(3);
    if (qLower.includes('4 bed') || qLower.includes('4-bed') || qLower.includes('4br') || qLower.includes('four bed') || qLower.includes('4 bhk')) beds.push(4);

    if (beds.length > 0) {
      norm.bedrooms = Array.from(new Set(beds));
    }
  }

  // 3. Property Types
  let types: any[] = Array.isArray(raw?.property_types) ? [...raw.property_types] : (existing.property_types ? [...existing.property_types] : []);
  if (raw?.property_type && typeof raw.property_type === 'string') types.push(raw.property_type);
  if (raw?.type && typeof raw.type === 'string') types.push(raw.type);
  if (qLower.includes('apartment') || qLower.includes('flat')) types.push('apartment');
  if (qLower.includes('villa')) types.push('villa');
  if (qLower.includes('townhouse')) types.push('townhouse');
  if (qLower.includes('studio')) types.push('studio');
  if (qLower.includes('penthouse')) types.push('penthouse');

  if (types.length > 0) {
    norm.property_types = Array.from(new Set(types));
  }

  // 4. Budget
  const rawMax = raw?.budget_max ?? raw?.budget_max_AED ?? raw?.budget ?? raw?.max_budget;
  if (typeof rawMax === 'number' && rawMax > 50000) {
    norm.budget_max = rawMax;
  }
  const rawMin = raw?.budget_min ?? raw?.budget_min_AED ?? raw?.min_budget;
  if (typeof rawMin === 'number' && rawMin > 50000) {
    norm.budget_min = rawMin;
  }

  const millionMatch = qLower.match(/(\d+(?:\.\d+)?)\s*(?:million|m\b)/i);
  const kMatch = qLower.match(/(\d+(?:\.\d+)?)\s*(?:k|thousand)/i);
  if (millionMatch) {
    const val = parseFloat(millionMatch[1]) * 1000000;
    if (qLower.includes('under') || qLower.includes('max') || qLower.includes('budget') || qLower.includes('up to')) {
      norm.budget_max = val;
    } else if (qLower.includes('above') || qLower.includes('from') || qLower.includes('min')) {
      norm.budget_min = val;
    } else {
      norm.budget_max = val * 1.15;
    }
  } else if (kMatch) {
    norm.budget_max = parseFloat(kMatch[1]) * 1000;
  }

  // 5. Purpose
  if (raw?.purpose) norm.purpose = raw.purpose;
  if (qLower.includes('investment') || qLower.includes('roi') || qLower.includes('yield')) norm.purpose = 'investment';
  if (qLower.includes('own use') || qLower.includes('family') || qLower.includes('live')) norm.purpose = 'own_use';

  return norm;
}

export const CustomerAIService = {
  /**
   * High-precision local criteria extraction engine (sub-millisecond execution)
   */
  extractCriteriaFromText(
    userText: string,
    existingCriteria: CustomerMatchCriteria = {}
  ): { criteria: CustomerMatchCriteria; isExploratory: boolean; hasMeaningfulCriteria: boolean } {
    const textLower = userText.toLowerCase();
    const criteria: CustomerMatchCriteria = { ...existingCriteria };
    let isExploratory = false;

    // 1. Exploratory check
    if (
      textLower.includes("don't know") ||
      textLower.includes('dont know') ||
      textLower.includes('not sure about my budget') ||
      textLower.includes('explore options') ||
      textLower.includes('show me different options') ||
      textLower.includes('what are the options')
    ) {
      isExploratory = true;
      delete criteria.budget_max;
      delete criteria.budget_min;
    }

    // 2. Budget parsing
    const millionMatch = textLower.match(/(\d+(?:\.\d+)?)\s*(?:million|m\b)/i);
    const kMatch = textLower.match(/(\d+(?:\.\d+)?)\s*(?:k|thousand)/i);
    const rawNumberMatch = textLower.match(/aed\s*([\d,]+)/i);

    if (millionMatch && !isExploratory) {
      const val = parseFloat(millionMatch[1]) * 1000000;
      if (textLower.includes('under') || textLower.includes('max') || textLower.includes('budget') || textLower.includes('upto') || textLower.includes('up to')) {
        criteria.budget_max = val;
      } else if (textLower.includes('above') || textLower.includes('from') || textLower.includes('min')) {
        criteria.budget_min = val;
      } else {
        criteria.budget_max = val * 1.15;
        criteria.budget_min = val * 0.8;
      }
    } else if (kMatch && !isExploratory) {
      const val = parseFloat(kMatch[1]) * 1000;
      criteria.budget_max = val;
    } else if (rawNumberMatch && !isExploratory) {
      const val = parseInt(rawNumberMatch[1].replace(/,/g, ''), 10);
      if (val > 100000) {
        criteria.budget_max = val;
      }
    }

    if (textLower.includes('cheap') || textLower.includes('affordable') || textLower.includes('budget-friendly') || textLower.includes('entry-level')) {
      if (!criteria.budget_max) criteria.budget_max = 900000;
    }
    if (textLower.includes('luxury') || textLower.includes('ultra-luxury') || textLower.includes('mansion') || textLower.includes('penthouse')) {
      if (!criteria.budget_min && !criteria.budget_max) criteria.budget_min = 5000000;
    }

    // 3. Locations
    const locations: string[] = criteria.locations ? [...criteria.locations] : [];
    if (textLower.includes('marina') || textLower.includes('மெரினா')) locations.push('Dubai Marina');
    if (textLower.includes('downtown') || textLower.includes('டவுன்டவுன்')) locations.push('Downtown Dubai');
    if (textLower.includes('jvc') || textLower.includes('jumeirah village') || textLower.includes('ஜேவிசி')) locations.push('Jumeirah Village Circle (JVC)');
    if (textLower.includes('palm') || textLower.includes('palm jumeirah') || textLower.includes('பாம்')) locations.push('Palm Jumeirah');
    if (textLower.includes('creek') || textLower.includes('க்ரீக்')) locations.push('Dubai Creek Harbour');
    if (textLower.includes('dubai south') || textLower.includes('expo') || textLower.includes('துபாய் சவுத்')) locations.push('Dubai South');
    if (textLower.includes('damac hills') || textLower.includes('damac') || textLower.includes('டாமக்')) locations.push('Damac Hills 2');
    if (textLower.includes('business bay') || textLower.includes('பிசினஸ் பே')) locations.push('Business Bay');

    if (locations.length > 0) {
      criteria.locations = Array.from(new Set(locations));
    }

    // 4. Property Types
    const pTypes: any[] = criteria.property_types ? [...criteria.property_types] : [];
    if (textLower.includes('studio') || textLower.includes('ஸ்டுடியோ')) {
      pTypes.push('studio');
      criteria.bedrooms = [0];
    }
    if (textLower.includes('apartment') || textLower.includes('flat') || textLower.includes('அபார்ட்மெண்ட்') || textLower.includes('அபார்ட்மென்ட்') || textLower.includes('வீடு')) pTypes.push('apartment');
    if (textLower.includes('townhouse') || textLower.includes('டவுன்ஹவுஸ்')) pTypes.push('townhouse');
    if (textLower.includes('villa') || textLower.includes('வில்லா')) pTypes.push('villa');
    if (textLower.includes('penthouse') || textLower.includes('பென்ட்ஹவுஸ்')) pTypes.push('penthouse');

    if (pTypes.length > 0) {
      criteria.property_types = Array.from(new Set(pTypes));
    }

    // 5. Bedrooms & BHK (English & Tamil)
    const isAskingForAll = textLower.includes('all properties') || textLower.includes('all the properties') || textLower.includes('show all') || textLower.includes('எல்லா வீடுகளும்');
    if (isAskingForAll) {
      delete criteria.bedrooms;
    } else {
      if (textLower.includes('studio') || textLower.includes('ஸ்டுடியோ')) {
        criteria.bedrooms = [0];
      } else if (
        textLower.includes('one bed') ||
        textLower.includes('1 bed') ||
        textLower.includes('1-bed') ||
        textLower.includes('1br') ||
        textLower.includes('1 br') ||
        textLower.includes('1 bhk') ||
        textLower.includes('1bhk') ||
        textLower.includes('oru bhk') ||
        textLower.includes('ஒரு படுக்கை') ||
        textLower.includes('1 படுக்கை')
      ) {
        criteria.bedrooms = [1];
      } else if (
        textLower.includes('two bed') ||
        textLower.includes('2 bed') ||
        textLower.includes('2-bed') ||
        textLower.includes('2br') ||
        textLower.includes('2 br') ||
        textLower.includes('2 bhk') ||
        textLower.includes('2bhk') ||
        textLower.includes('rendu bhk') ||
        textLower.includes('ரெண்டு bhk') ||
        textLower.includes('இரண்டு படுக்கை') ||
        textLower.includes('2 படுக்கை')
      ) {
        criteria.bedrooms = [2];
      } else if (
        textLower.includes('three bed') ||
        textLower.includes('3 bed') ||
        textLower.includes('3-bed') ||
        textLower.includes('3br') ||
        textLower.includes('3 br') ||
        textLower.includes('3 bhk') ||
        textLower.includes('3bhk') ||
        textLower.includes('moonu bhk') ||
        textLower.includes('மூன்று படுக்கை') ||
        textLower.includes('3 படுக்கை')
      ) {
        criteria.bedrooms = [3];
      } else if (
        textLower.includes('four bed') ||
        textLower.includes('4 bed') ||
        textLower.includes('4-bed') ||
        textLower.includes('4br') ||
        textLower.includes('4 br') ||
        textLower.includes('4 bhk') ||
        textLower.includes('4bhk') ||
        textLower.includes('naalu bhk') ||
        textLower.includes('நான்கு படுக்கை') ||
        textLower.includes('4 படுக்கை')
      ) {
        criteria.bedrooms = [4];
      }
    }

    // 6. Completion status
    if (textLower.includes('ready') || textLower.includes('move in') || textLower.includes('immediate') || textLower.includes('ரெடி')) {
      criteria.completion_status = 'ready';
    } else if (textLower.includes('off-plan') || textLower.includes('off plan') || textLower.includes('under construction') || textLower.includes('ஆஃப் பிளான்')) {
      criteria.completion_status = 'off-plan';
    }

    // 7. Purpose
    if (textLower.includes('investment') || textLower.includes('roi') || textLower.includes('yield') || textLower.includes('rental') || textLower.includes('முதலீடு')) {
      criteria.purpose = 'investment';
    } else if (textLower.includes('own use') || textLower.includes('family') || textLower.includes('live in') || textLower.includes('சொந்த பயன்பாடு') || textLower.includes('குடும்ப')) {
      criteria.purpose = 'own_use';
    }

    const hasMeaningfulCriteria = !!(
      criteria.budget_min ||
      criteria.budget_max ||
      (criteria.locations && criteria.locations.length > 0) ||
      (criteria.bedrooms && criteria.bedrooms.length > 0) ||
      (criteria.property_types && criteria.property_types.length > 0) ||
      criteria.completion_status ||
      criteria.purpose
    );

    return { criteria, isExploratory, hasMeaningfulCriteria };
  },

  /**
   * Natural Language Intent & Requirement Extraction Engine with Instant Local Fast-Path.
   * Seamlessly bilingual: Answers in Tamil when spoken/written in Tamil, and English when spoken/written in English.
   */
  async processCustomerQuery(
    userText: string,
    existingCriteria: CustomerMatchCriteria = {},
    conversationHistory: Array<{ role: 'customer' | 'ai'; text: string }> = [],
    model: 'gemini-3.8' | 'groq' = 'gemini-3.8'
  ): Promise<CustomerAIResponse> {
    const textLower = userText.toLowerCase().trim();
    const isTamil = isTamilInput(userText);

    // 1. Instant local extraction (0ms)
    const local = this.extractCriteriaFromText(userText, existingCriteria);
    const { criteria, isExploratory, hasMeaningfulCriteria } = local;

    // Check for pure greeting (English & Tamil)
    const englishGreetingWords = ['hi', 'hello', 'hey', 'good morning', 'good afternoon', 'good evening', 'howdy', 'greetings'];
    const tamilGreetingWords = ['vanakkam', 'வணக்கம்', 'வணக்கம் அய்யா', 'வணக்கம் மேடம்', 'நமஸ்காரம்'];
    const isPureGreeting =
      englishGreetingWords.some((g) => textLower === g || textLower.startsWith(g + '!') || textLower.startsWith(g + ',')) ||
      tamilGreetingWords.some((g) => textLower === g || textLower.startsWith(g + ' ') || textLower.startsWith(g + '!') || textLower.startsWith(g + ','));

    if (isPureGreeting && !hasMeaningfulCriteria) {
      const greetingReply = isTamil
        ? "வணக்கம்! லைகா ரியாலிட்டிக்கு தங்களை அன்புடன் வரவேற்கிறோம். துபாயில் உங்களுக்கு பொருத்தமான வீட்டை தேர்வு செய்ய நான் உதவுகிறேன். தங்கள் சொந்த பயன்பாட்டிற்கா அல்லது முதலீட்டிற்கா வீடு பார்க்கிறீர்கள்?"
        : "Hello! Welcome to Lyka Realty. I'm your AI Property Advisor in Dubai. Are you looking for a luxury family residence or a high-yield investment property?";
      return {
        reply: greetingReply,
        criteria: existingCriteria,
        recommendations: [],
        intent: 'Greeting',
        isExploratory: false,
      };
    }

    // Fast-path: If user specifies clear property criteria (e.g. "2 BHK apartment in Dubai", "Dubai Marina"),
    // match inventory instantly in memory (<5ms)
    let localMatches: PropertyRecommendationResult[] = [];
    if (hasMeaningfulCriteria || isExploratory) {
      localMatches = await PropertyService.match(criteria);
    }

    // If we have an exact property match from clear user criteria, return immediately for instant response!
    const isDirectPropertySearch = Boolean(
      criteria.bedrooms?.length ||
      criteria.property_types?.length ||
      criteria.locations?.length ||
      criteria.budget_max
    );

    if (isDirectPropertySearch && localMatches.length > 0) {
      const summaryReply = PropertyMatchingService.generateRecommendationSummary(localMatches, criteria, isTamil ? 'ta' : 'en');
      return {
        reply: summaryReply,
        criteria,
        recommendations: localMatches,
        intent: 'Property Search & Matching',
        isExploratory,
      };
    }

    // 2. For open-ended or conversational queries, attempt backend with an aggressive 1000ms timeout guard
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1000);

    try {
      const res = await fetch('/api/customer/ai-advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          query: userText,
          existingCriteria: criteria,
          history: conversationHistory,
          model,
          language: isTamil ? 'ta' : 'en',
        }),
      });

      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (data.criteria && data.reply) {
          const normalizedCriteria = normalizeCriteria(data.criteria, criteria, userText);

          let matches: PropertyRecommendationResult[] = [];
          if (hasMeaningfulCriteria || data.isExploratory || (normalizedCriteria.bedrooms && normalizedCriteria.bedrooms.length > 0)) {
            matches = await PropertyService.match(normalizedCriteria);
          } else if (localMatches.length > 0) {
            matches = localMatches;
          }

          return {
            reply: data.reply,
            criteria: normalizedCriteria,
            recommendations: matches,
            intent: data.intent || 'Property Discovery',
            isExploratory: !!data.isExploratory,
          };
        }
      }
    } catch {
      clearTimeout(timeoutId);
      // Backend timed out or failed, fall through to instant local response
    }

    // 3. Ultra-fast local fallback reply (Bilingual: Tamil or English)
    let reply = '';
    if (isTamil) {
      if (isExploratory) {
        reply = `துபாயில் அனைத்து பட்ஜெட்டுகளிலும் சிறந்த வீடுகள் உள்ளன: மலிவு விலை (AED 360K முதல் JVC & துபாய் சவுத்), நடுத்தர விலை (AED 1.2M - 2M துபாய் மெரினா & டவுன்டவுன்), மற்றும் சொகுசு கடற்கரை வில்லாக்கள் (பாம் ஜுமேரா). உங்களுக்கு எந்த பகுதி அல்லது பட்ஜெட் விருப்பம்?`;
      } else if (!hasMeaningfulCriteria) {
        reply = "துபாயில் உங்களுக்கு விருப்பமான வீட்டை தேர்வு செய்ய நான் உதவுகிறேன்! நீங்கள் விரும்பும் பகுதி, பட்ஜெட் அல்லது படுக்கையறைகள் எத்தனை என்று கூற முடியுமா?";
      } else if (localMatches.length === 0) {
        const loc = criteria.locations?.[0] || 'நீங்கள் குறிப்பிட்ட பகுதி';
        reply = `தற்போது ${loc}ல் இந்த பட்ஜெட்டில் சரிபார்க்கப்பட்ட வீடுகள் இல்லை. அருகிலுள்ள பிற பகுதிகளை அல்லது மாற்று விருப்பங்களை பார்க்கலாமா?`;
      } else {
        reply = PropertyMatchingService.generateRecommendationSummary(localMatches, criteria, 'ta');
      }
    } else {
      if (isExploratory) {
        reply = `We have verified properties across all major Dubai price segments: Affordable (from AED 360K in JVC & Dubai South), Mid-range (AED 1.2M - 2M in Dubai Marina and Downtown), and Luxury beachfront villas on Palm Jumeirah. Which location or budget range would you like to explore?`;
      } else if (!hasMeaningfulCriteria) {
        reply = "I'd love to help you find the perfect property in Dubai! Could you share what you're looking for — such as your preferred area, budget, or number of bedrooms?";
      } else if (localMatches.length === 0) {
        const loc = criteria.locations?.[0] || 'your selected area';
        const bMax = criteria.budget_max ? `under AED ${(criteria.budget_max / 1000000).toFixed(1)}M` : '';
        reply = `We currently do not have an active verified property in ${loc} ${bMax}. Would you like to explore nearby communities like JVC or Downtown Dubai?`;
      } else {
        reply = PropertyMatchingService.generateRecommendationSummary(localMatches, criteria, 'en');
      }
    }

    return {
      reply,
      criteria,
      recommendations: localMatches,
      intent: isExploratory ? 'Exploratory Price Discovery' : (hasMeaningfulCriteria ? 'Property Search & Matching' : 'Conversational'),
      isExploratory,
    };
  },
};
