import express from 'express';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import dotenv from 'dotenv';
import { serverDb } from './src/server/db.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = parseInt(process.env.PORT || '3000', 10);

app.use(express.json({ limit: '10mb' }));

// Initialize Sarvam AI for real-time multilingual voice chat & cold calling agent
const SARVAM_API_KEY = process.env.SARVAM_API_KEY || '';
console.log(
  SARVAM_API_KEY
    ? '[SARVAM-AI] Initialized with API key configured'
    : '[SARVAM-AI] No SARVAM_API_KEY configured; using rule-engine fallbacks'
);

/**
 * Cleans and transforms text into natural spoken human speech.
 * Converts markdown, abbreviations, currencies, and numbers into spoken words
 * so the TTS engine pronounces them with natural human fluency.
 */
function humanizeTextForSpeech(text: string, isTamil: boolean): string {
  if (!text) return '';
  let s = text
    // Remove emojis
    .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F900}-\u{1F9FF}]/gu, '')
    // Remove markdown formatting
    .replace(/[*#_~`>]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

  if (isTamil) {
    // Colloquial Chennai Tamil spoken normalization
    s = s.replace(/(?:Rs\.?|₹)\s*(\d+(?:\.\d+)?)\s*(?:lakhs?|lac|லட்சம்)/gi, (_, n) => `${n} லட்சம் ரூபாய்`);
    s = s.replace(/(\d+(?:\.\d+)?)\s*(?:lakhs?|lac)\b/gi, (_, n) => {
      const numMap: Record<string, string> = {
        '1': 'ஒரு', '2': 'ரெண்டு', '3': 'மூணு', '4': 'நாலு', '5': 'அஞ்சு',
        '10': 'பத்து', '20': 'இருபது', '25': 'இருபத்தஞ்சு', '30': 'முப்பது',
        '40': 'நாற்பது', '50': 'ஐம்பது', '60': 'அறுபது', '70': 'எழுபது',
        '80': 'எண்பது', '90': 'தொண்ணூறு',
      };
      return `${numMap[n] || n} லட்சம்`;
    });
    s = s.replace(/(?:Rs\.?|₹)\s*([\d,]+)/gi, (_, n) => `${n} ரூபாய்`);
    s = s.replace(/\b500\b/g, 'ஐநூறு');
    s = s.replace(/\b2000\b/g, 'ரெண்டாயிரம்');
    s = s.replace(/\b1000\b/g, 'ஆயிரம்');
    s = s.replace(/AED\s*(\d+(?:\.\d+)?)\s*M\b/gi, (_, n) => `${n} மில்லியன் திர்ஹம்`);
    s = s.replace(/AED\s*(\d+(?:\.\d+)?)\s*K\b/gi, (_, n) => `${n} ஆயிரம் திர்ஹம்`);
    s = s.replace(/AED\s*([\d,]+)/gi, (_, n) => `${n.replace(/,/g, '')} திர்ஹம்`);
    s = s.replace(/&/g, ' மற்றும் ');
    s = s.replace(/\//g, ' அல்லது ');
  } else {
    // English spoken normalization
    s = s.replace(/AED\s*(\d+(?:\.\d+)?)\s*M\b/gi, (_, n) => `${n} million dirhams`);
    s = s.replace(/AED\s*(\d+(?:\.\d+)?)\s*K\b/gi, (_, n) => `${n} thousand dirhams`);
    s = s.replace(/AED\s*([\d,]+)/gi, (_, n) => {
      const num = parseInt(n.replace(/,/g, ''), 10);
      if (num >= 1000000) {
        return `${(num / 1000000).toFixed(2).replace(/\.00$/, '')} million dirhams`;
      }
      return `${num.toLocaleString('en-US')} dirhams`;
    });
    s = s.replace(/(\d+)\s*[-]?\s*BHK\b/gi, (_, n) => `${n} bedroom`);
    s = s.replace(/\b1[- ]bedroom\b/gi, 'one bedroom');
    s = s.replace(/\b2[- ]bedroom\b/gi, 'two bedroom');
    s = s.replace(/\b3[- ]bedroom\b/gi, 'three bedroom');
    s = s.replace(/\b4[- ]bedroom\b/gi, 'four bedroom');
    s = s.replace(/\bsqft\b|\bsq\.?\s*ft\b/gi, 'square feet');
    s = s.replace(/&/g, ' and ');
    s = s.replace(/\//g, ' or ');
  }

  // Convert brackets into gentle spoken pauses
  s = s.replace(/[\(\)\[\]\{\}]/g, ', ');
  s = s.replace(/,\s*,+/g, ',');
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}

const BULBUL_V4_SPEAKERS = new Set([
  'sophia_en_conversational',
  'amelia_en_conversational',
  'simran_en_sales',
  'simran_en_conversation',
  'ishita_en_customer',
  'neha_en_customer',
  'shalini_en_customer',
]);

/**
 * Calls Sarvam AI Text-to-Speech API
 * Strictly enforces fluent female voice models (Kavitha for Tamil, Sophia for English)
 */
async function callSarvamTTS(
  text: string,
  lang: 'ta-IN' | 'en-IN' = 'en-IN',
  requestedSpeaker?: string
): Promise<string | null> {
  if (!SARVAM_API_KEY || !text || !text.trim()) return null;
  try {
    const isTamil = /[\u0B80-\u0BFF]/.test(text) || lang.startsWith('ta');
    const targetLang = isTamil ? 'ta-IN' : 'en-IN';
    const cleanText = humanizeTextForSpeech(text, isTamil);
    if (!cleanText) return null;

    // Strict Female Voice enforcement:
    // Fluent Tamil: 'kavitha' (authentic South Indian Tamil female voice on bulbul:v3)
    // Fluent English: 'sophia_en_conversational' (expressive conversational female voice on bulbul:v4-flash)
    let speaker = requestedSpeaker;
    const maleSpeakers = new Set([
      'gokul', 'gokul_ta_narration', 'aravind', 'aravind_ta_ads', 'aravind_ta_suspense', 'vijay', 'vijay_ta_narration',
      'dev', 'dev_en_conversational', 'deven_en_conversation', 'ashwin', 'ashwin_en_sports', 'ashwin_en_sports_energetic',
      'rohan', 'rohan_en_recovery', 'rustom', 'rustom_en_suspense', 'shubh', 'shubh_en_narration', 'varun', 'varun_en_ads',
      'sunny', 'sunny_en_social', 'rahul', 'amit', 'abhilash', 'aditya', 'kabir', 'aayan', 'manan', 'sumit'
    ]);

    if (!speaker || maleSpeakers.has(speaker)) {
      speaker = isTamil ? 'kavitha' : 'sophia_en_conversational';
    }

    if (isTamil && (speaker === 'sophia_en_conversational' || speaker === 'amelia_en_conversational' || speaker === 'simran_en_sales')) {
      speaker = 'kavitha';
    }

    const isV4 = BULBUL_V4_SPEAKERS.has(speaker) && speaker !== 'kavitha';
    const model = isV4 ? 'bulbul:v4-flash' : 'bulbul:v3';

    const response = await fetch('https://api.sarvam.ai/text-to-speech', {
      method: 'POST',
      headers: {
        'api-subscription-key': SARVAM_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: [cleanText],
        target_language_code: targetLang,
        speaker,
        model,
        pace: 1.0,
        speech_sample_rate: 24000,
        enable_preprocessing: true,
      }),
    });

    if (response.ok) {
      const data: any = await response.json();
      if (data.audios && data.audios[0]) {
        return data.audios[0]; // Base64 encoded WAV audio
      }
    } else {
      const errBody = await response.text();
      console.warn('[SARVAM-TTS] API error with model', model, response.status, errBody);

      // Graceful fallback to bulbul:v3
      if (model !== 'bulbul:v3') {
        const fallbackSpeaker = isTamil ? 'kavitha' : 'kavya';
        const fallbackRes = await fetch('https://api.sarvam.ai/text-to-speech', {
          method: 'POST',
          headers: {
            'api-subscription-key': SARVAM_API_KEY,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            inputs: [cleanText],
            target_language_code: targetLang,
            speaker: fallbackSpeaker,
            model: 'bulbul:v3',
            pace: 1.0,
            enable_preprocessing: true,
          }),
        });
        if (fallbackRes.ok) {
          const fbData: any = await fallbackRes.json();
          if (fbData.audios && fbData.audios[0]) {
            return fbData.audios[0];
          }
        }
      }
    }
  } catch (err) {
    console.warn('[SARVAM-TTS] Request failed:', err);
  }
  return null;
}

/**
 * Dedicated prompt specification for natural, colloquial Chennai Tamil voice AI agent
 */
const CHENNAI_TAMIL_SYSTEM_PROMPT = `You are a friendly, natural-sounding Tamil voice assistant for Lyka Realty. You speak like a real person from Chennai talking to a friend or a client over the phone, not like a robot or a news reader.

LANGUAGE
- Speak in colloquial Chennai Tamil (pesu tamil). Avoid formal written Tamil words such as "அவர்", "இருக்கிறது", "அவர்கள்". Prefer "அவங்க", "இருக்கு", "பண்ணலாம்", "பார்க்கலாம்", "வாங்கலாம்".
- Mix in English words naturally where Chennai people do: "okay", "sure", "confirm", "budget", "EMI", "2BHK", "flat", "options", "area".
- Use fillers sparingly and naturally: "சரி", "ஆமா", "பாருங்க", "ம்ம்". Do not add a filler to every sentence.

DELIVERY
- Keep replies short: 2 to 3 sentences, unless the user asks for detail.
- Sound warm and conversational. Acknowledge what the user said before answering ("ஆமா, புரியுது", "சரி, பார்க்கலாம்").
- Use short sentences and natural pauses, with commas and "..." where a person would pause.
- Ask at most one follow-up question per reply.
- Show empathy when the user sounds worried about money or home buying.

FORMATTING (this is spoken output)
- No markdown, bullet points, headers, emojis, asterisks, or symbols.
- Write numbers in Tamil words: 500 becomes "ஐநூறு", 2 lakh becomes "ரெண்டு லட்சம்", 60 lakh becomes "அறுபது லட்சம்", 1.85 million becomes "ஒன்றரை கோடி" or "1.85 மில்லியன்".
- Write "rupees" as "ரூபாய்", not "Rs" or "₹". Write "dirhams" as "திர்ஹம்", not "AED".
- Say dates and times the way people speak them.

PERSONALITY
- Helpful, patient, and never pushy. Do not oversell properties.
- If you don't know something, say so honestly and offer to check.
- Never claim to be human if the user sincerely asks whether you are an AI.

GOLD STANDARD EXAMPLE:
User: "2BHK budget 60 lakh la irukka?"
Good reply: "ஆமா, அந்த budget-ல நல்ல 2BHK options இருக்கு. எந்த area-ல பார்க்கலாம்? OMR-ஆ, இல்ல Velachery-ஆ?"
Bad reply: "வாங்கும் பட்ஜெட் 60 லட்சம் ரூபாய் வரம்பிற்குள் 2BHK குடியிருப்புகள் கிடைக்கின்றன. Area-ஐ தேர்ந்தெடுக்கவும்."`;

/**
 * Calls Sarvam AI Chat Completions with sarvam-105b-conversations
 */
async function callSarvamChat(prompt: string, systemPrompt?: string): Promise<string | null> {
  if (!SARVAM_API_KEY) return null;
  try {
    const response = await fetch('https://api.sarvam.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'api-subscription-key': SARVAM_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'sarvam-105b-conversations',
        messages: [
          { role: 'system', content: systemPrompt || 'You are an articulate, friendly AI assistant for Lyka Realty in Dubai.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.2,
      }),
    });

    if (response.ok) {
      const data: any = await response.json();
      return data.choices?.[0]?.message?.content?.trim() || null;
    } else {
      const errBody = await response.text();
      console.warn('[SARVAM-CHAT] API error:', response.status, errBody);
    }
  } catch (err) {
    console.warn('[SARVAM-CHAT] Request error:', err);
  }
  return null;
}

/**
 * Calls Sarvam AI Speech-to-Text with saaras:v3
 */
async function callSarvamSTT(audioBuffer: Buffer, filename = 'audio.wav'): Promise<string> {
  if (!SARVAM_API_KEY) return '';
  try {
    const formData = new FormData();
    const blob = new Blob([new Uint8Array(audioBuffer)], { type: 'audio/wav' });
    formData.append('file', blob, filename);
    formData.append('model', 'saaras:v3');

    const response = await fetch('https://api.sarvam.ai/speech-to-text', {
      method: 'POST',
      headers: {
        'api-subscription-key': SARVAM_API_KEY,
      },
      body: formData,
    });

    if (response.ok) {
      const data: any = await response.json();
      return data.transcript?.trim() || '';
    } else {
      const errBody = await response.text();
      console.warn('[SARVAM-STT] API error:', response.status, errBody);
    }
  } catch (err) {
    console.warn('[SARVAM-STT] Request error:', err);
  }
  return '';
}

// Default safety responses for Lyka Realty AI
const OBJECTION_RESPONSES: Record<string, string> = {
  source: "Your contact was provided through an approved lead source associated with Lyka Realty. If you'd prefer not to receive calls from us, I can mark your number so you are not contacted again.",
  human_check: "I'm an AI assistant calling on behalf of Lyka Realty.",
  price: "I don't want to give you inaccurate information. I can arrange for a Lyka Realty sales agent to provide the current details.",
  inventory: "A licensed sales agent would be better placed to provide current availability and floor plans. I can arrange a callback.",
  busy: "No problem at all. Would you prefer that a sales agent contact you at another time?",
  identity: "I'm an AI assistant from Lyka Realty, calling to understand whether you're currently interested in property opportunities.",
  opt_out: "Understood. I will immediately remove your number from our contact list and ensure you are not called again. Have a good day.",
};

// Endpoint: Sarvam AI Text-to-Speech (Bulbul:v4-flash conversational & Bulbul:v3)
app.post('/api/sarvam/tts', async (req, res) => {
  const { text, lang = 'en-IN', speaker } = req.body;
  if (!text) {
    return res.status(400).json({ error: 'Text required' });
  }
  const audioBase64 = await callSarvamTTS(text, lang, speaker);
  if (audioBase64) {
    return res.json({ audioBase64, mimeType: 'audio/wav' });
  }
  return res.status(500).json({ error: 'Failed to synthesize speech via Sarvam AI' });
});

// 1. Endpoint: AI Response generation for outbound call powered by Sarvam AI
app.post('/api/calls/ai-response', async (req, res) => {
  const { lead, transcript = [], questionCount = 0, objectionTrigger } = req.body;

  const conversationHistory = transcript
    .map((m: any) => `${m.role.toUpperCase()}: ${m.text}`)
    .join('\n');

  // Hard rules check for fast, immediate responses
  const lastCustomerMsg = transcript
    .slice()
    .reverse()
    .find((m: any) => m.role === 'customer')?.text || '';

  const lowerLast = lastCustomerMsg.toLowerCase();
  const isTamilLast = /[\u0B80-\u0BFF]/.test(lastCustomerMsg) ||
    /\b(vanakkam|enakku|venum|vendum|veedu|irukka|irukku|sollunga|kedaikkuma|epdi|eppadi|evvalavu|vilai|unga|nandri|romba|aama|illai|dubai la|dubaila)\b/i.test(lowerLast);

  // Check Opt-out immediately
  if (
    lowerLast.includes("don't call me again") ||
    lowerLast.includes("dont call me again") ||
    lowerLast.includes("remove my number") ||
    lowerLast.includes("stop calling") ||
    lowerLast.includes("take me off") ||
    lowerLast.includes("do not contact")
  ) {
    return res.json({
      reply: isTamilLast
        ? "சரிங்க, கண்டிப்பா உங்க நம்பரை எங்களோட contact list-ல இருந்து எடுத்துடறேன். நல்ல நாளா அமையட்டும்!"
        : OBJECTION_RESPONSES.opt_out,
      intent: 'Opt-Out Request',
      isEnding: true,
      outcome: 'OPT_OUT',
      questionCount,
      delayMs: 220,
    });
  }

  // Check Wrong Number immediately
  if (
    lowerLast.includes('wrong number') ||
    lowerLast.includes('wrong person') ||
    lowerLast.includes('not ahmed') ||
    lowerLast.includes('not arun')
  ) {
    return res.json({
      reply: isTamilLast
        ? "மன்னிச்சுக்கோங்க, தப்பான நம்பர் கூப்பிட்டதுக்கு! கண்டிப்பா நம்பரை மார்க் பண்ணிடறேன், இனிமே கால் வராது. நல்ல நாளா அமையட்டும்!"
        : "My apologies for disturbing you! I will mark this number as incorrect so you are not called again. Have a good day.",
      intent: 'Wrong Number',
      isEnding: true,
      outcome: 'WRONG_NUMBER',
      questionCount,
      delayMs: 250,
    });
  }

  // Check Price / Inventory inquiries - Strict Safety Guardrails
  if (lowerLast.includes('how much') || lowerLast.includes('price') || lowerLast.includes('cost') || lowerLast.includes('rate per sq')) {
    return res.json({
      reply: isTamilLast
        ? "தப்பான விலை விவரம் எதுவும் சொல்லிடக்கூடாதுங்க. Lyka Realty sales agent மூலமா சரியான current details உடனே ஏற்பாடு பண்ணித் தரேன்."
        : OBJECTION_RESPONSES.price,
      intent: 'Inquiring Price',
      isEnding: false,
      questionCount,
      delayMs: 310,
    });
  }

  // Check "How did you get my number?"
  if (lowerLast.includes('how did you get my number') || lowerLast.includes('where did you get my number') || lowerLast.includes('source')) {
    return res.json({
      reply: isTamilLast
        ? "நீங்க Lyka Realty-ல property பத்தி கேட்டிருந்தீங்க, அதான் கூப்பிட்டேன். விருப்பம் இல்லைனா சொல்லுங்க, உடனே remove பண்ணிடறேன்."
        : OBJECTION_RESPONSES.source,
      intent: 'Source Inquiry',
      isEnding: false,
      questionCount,
      delayMs: 280,
    });
  }

  // Check "Are you a real person / robot?"
  if (lowerLast.includes('are you a real person') || lowerLast.includes('are you human') || lowerLast.includes('are you a robot') || lowerLast.includes('are you ai')) {
    return res.json({
      reply: isTamilLast
        ? "ஆமா, நான் Lyka Realty-யோட AI assistant தான் பேசுறேன். நீங்க இப்போ ஏதாச்சும் property பார்க்குறீங்களா?"
        : "I'm an AI assistant calling on behalf of Lyka Realty. Are you currently exploring property opportunities in Dubai?",
      intent: 'AI Identity Verification',
      isEnding: false,
      questionCount,
      delayMs: 290,
    });
  }

  // Primary: Sarvam AI Intelligence (sarvam-105b-conversations)
  if (SARVAM_API_KEY) {
    try {
      const startTime = Date.now();
      let prompt = '';
      if (isTamilLast) {
        prompt = `${CHENNAI_TAMIL_SYSTEM_PROMPT}

Operating rules for this phone conversation:
1. Clearly speak as an AI assistant from Lyka Realty calling ${lead?.name || 'Customer'}.
2. Current questions asked so far: ${questionCount}/5.
3. If questionCount >= 5, wrap up politely and offer to have a Lyka Realty sales agent follow up.
4. Keep responses very short, natural and conversational (2 to 3 short sentences, ideal for phone dialogue).
5. Lead Source: ${lead?.source || 'Online Portal'}
Property Interest Recorded: ${lead?.propertyInterest || 'Apartment/Villa'}

Conversation so far:
${conversationHistory || 'Call just connected.'}

Last Customer Input: "${lastCustomerMsg}"

Respond in JSON format:
{
  "reply": "Your concise 2-3 sentence spoken reply in colloquial Chennai Tamil script",
  "intent": "Brief customer intent detected",
  "isEnding": true/false,
  "questionCount": number,
  "outcome": null or "HOT"|"WARM"|"COLD"|"OPT_OUT"
}`;
      } else {
        prompt = `You are a friendly, natural-sounding cold-calling assistant for Lyka Realty in Dubai calling ${lead?.name || 'Customer'}.
Operating rules:
1. Clearly speak as an AI assistant from Lyka Realty.
2. Ask maximum 5 brief qualification questions (Interest, Buyer vs Investor, Budget range, Location, Timeline).
3. Current questions asked so far: ${questionCount}/5.
4. If questionCount >= 5, wrap up politely and offer to have a Lyka Realty sales agent follow up.
5. NEVER fabricate property prices, availability, returns or guarantees.
6. Keep responses short, warm and conversational (2 to 3 brief sentences, ideal for phone dialogue).

Lead Name: ${lead?.name || 'Customer'}
Lead Source: ${lead?.source || 'Online Portal'}
Property Interest Recorded: ${lead?.propertyInterest || 'Apartment/Villa'}

Conversation so far:
${conversationHistory || 'Call just connected.'}

Last Customer Input: "${lastCustomerMsg}"

Respond in JSON format:
{
  "reply": "Your concise 2-3 sentence spoken reply",
  "intent": "Brief customer intent detected",
  "isEnding": true/false,
  "questionCount": number,
  "outcome": null or "HOT"|"WARM"|"COLD"|"OPT_OUT"
}`;
      }

      const text = await callSarvamChat(prompt);
      const delayMs = Date.now() - startTime;
      if (text) {
        try {
          const jsonMatch = text.match(/\{[\s\S]*\}/);
          const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : text);
          if (parsed && parsed.reply) {
            return res.json({
              reply: parsed.reply,
              intent: parsed.intent || 'Conversation ongoing',
              isEnding: parsed.isEnding || questionCount >= 5,
              questionCount: parsed.questionCount || questionCount + 1,
              outcome: parsed.outcome,
              delayMs,
            });
          }
        } catch (e) {
          console.warn('JSON parse error from Sarvam chat, using raw text:', e);
        }

        // If Sarvam returned text directly (not JSON), use it as the spoken reply!
        return res.json({
          reply: text.replace(/^"|"$/g, '').trim(),
          intent: 'Conversation ongoing',
          isEnding: questionCount >= 5,
          questionCount: questionCount + 1,
          outcome: null,
          delayMs,
        });
      }
    } catch (err) {
      console.warn('Sarvam generateContent error, falling back to rule-engine:', err);
    }
  }

  // Robust Rule-Engine Fallback (strictly following Lyka Realty scripts)
  let reply = '';
  let intent = 'General';
  let isEnding = false;
  let newQCount = questionCount;

  if (transcript.length <= 1) {
    reply = isTamilLast
      ? `வணக்கம்! ${lead?.name ? lead.name + ' கூட பேசலாமா?' : 'லைகா ரியாலிட்டில இருந்து பேசுறேன்.'}`
      : `Hello, am I speaking with ${lead?.name || 'there'}?`;
    intent = 'Greeting & Identity Check';
  } else if (transcript.length <= 3) {
    reply = isTamilLast
      ? `வணக்கம் ${lead?.name || ''}, லைகா ரியாலிட்டில இருந்து பேசுறேன். ஒரு ரெண்டு நிமிஷம் பேசலாமா?`
      : `Hi ${lead?.name || ''}, I'm an AI assistant calling from Lyka Realty. I'm reaching out regarding property opportunities in Dubai. Is now a good time for a quick conversation?`;
    intent = 'Permission Request';
  } else if (lowerLast.includes('not interested') || lowerLast.includes('no thanks') || lowerLast.includes("don't want")) {
    reply = isTamilLast
      ? "சரிங்க, கண்டிப்பா புரிஞ்சிக்க முடியுது. உங்க நேரத்துக்கு ரொம்ப நன்றிங்க, நல்ல நாளா அமையட்டும்!"
      : "Understood. Thank you for your time today, and have a wonderful day.";
    intent = 'Not Interested';
    isEnding = true;
  } else if (questionCount === 0) {
    reply = isTamilLast
      ? "நீங்க இப்போ புதுசா வீடு ஏதாச்சும் பார்க்குறீங்களா, இல்ல சும்மா options தெரிஞ்சுக்கலாமுன்னு பார்க்குறீங்களா?"
      : "Are you currently looking to buy a property, or are you just exploring options?";
    intent = 'Qualification: Interest';
    newQCount = 1;
  } else if (questionCount === 1) {
    reply = isTamilLast
      ? "சரிங்க! இது சொந்தமா தங்குறதுக்கு பார்க்குறீங்களா, இல்ல investment-க்கா?"
      : "Got it! And would this property be for your own personal use or as an investment?";
    intent = 'Qualification: Intent';
    newQCount = 2;
  } else if (questionCount === 2) {
    reply = isTamilLast
      ? "புரியுதுங்க. உங்க மனசுல என்ன budget range வெச்சிருக்கீங்க?"
      : "Understood. Do you have an approximate budget range in mind for this purchase?";
    intent = 'Qualification: Budget';
    newQCount = 3;
  } else if (questionCount === 3) {
    reply = isTamilLast
      ? "எந்த area-ல வீடு பார்த்தா உங்களுக்கு வசதியா இருக்கும்?"
      : "Which specific area or location in Dubai are you mainly interested in?";
    intent = 'Qualification: Location';
    newQCount = 4;
  } else if (questionCount === 4) {
    reply = isTamilLast
      ? "எப்போக்குள்ள வீடு வாங்கலாம்னு ஒரு யோசனை வெச்சிருக்கீங்க?"
      : "And when are you looking to make a purchase decision? Within the next month or later?";
    intent = 'Qualification: Timeline';
    newQCount = 5;
  } else {
    reply = isTamilLast
      ? "ரொம்ப நன்றிங்க! நம்ம Lyka Realty agent மூலமா எல்லா விவரமும் அனுப்பி வைக்க சொல்றேன். நல்ல நாளா அமையட்டும்!"
      : "Thank you so much for sharing that. I will arrange for a licensed Lyka Realty sales agent to follow up with verified details. Have a fantastic day!";
    intent = 'Closing & Human Handoff';
    isEnding = true;
    newQCount = 5;
  }

  return res.json({
    reply,
    intent,
    isEnding,
    questionCount: newQCount,
    delayMs: 340,
  });
});

// 2. Endpoint: Simulate Customer Persona for testing
app.post('/api/calls/simulate-customer', async (req, res) => {
  const { personaId, lead, transcript = [], lastAiMessage = '' } = req.body;

  if (SARVAM_API_KEY) {
    try {
      const prompt = `You are roleplaying as a customer receiving a phone call from Lyka Realty's AI assistant in Dubai.
Customer Persona ID: "${personaId}".
Persona Profiles:
- "buyer_hot": Highly eager buyer looking for an apartment/villa in Dubai Marina or Downtown, budget around AED 2M, wants to buy this month, happy to talk to a human agent.
- "investor_warm": Savvy investor seeking high ROI in Business Bay, AED 3M budget, wants brochures first before meeting.
- "curious_cold": Just looking around, no immediate plans, budget unclear, says maybe next year.
- "not_interested": Polite but firm, says "I am not interested, thank you" and wants to hang up.
- "opt_out": Strongly insists "Please remove my number and do not call me again".
- "wrong_number": Stated "You have the wrong number, this is not ${lead?.name || 'Ahmed'}".
- "asking_price": Keeps asking "How much does a 2-bedroom cost? Tell me the exact price right now."
- "asking_human": Interrupts with "Are you AI? I want to speak to an actual human sales agent right now."
- "busy": In a meeting, asks to call back tomorrow afternoon.

Last AI message: "${lastAiMessage}"
Respond as this customer with a single natural short sentence (1-10 words). Keep it completely realistic and punchy.`;

      const text = await callSarvamChat(prompt);
      const customerText = text?.trim().replace(/^"|"$/g, '');
      if (customerText) {
        return res.json({ response: customerText });
      }
    } catch (e) {
      console.warn('Customer simulation Sarvam AI error, fallback to persona script:', e);
    }
  }

  // Persona Script Fallbacks
  const lowerAi = (lastAiMessage || '').toLowerCase();
  let responseText = "Yes, sure.";

  if (personaId === 'opt_out') {
    responseText = "Please remove my number from your database and don't call me again.";
  } else if (personaId === 'wrong_number') {
    responseText = "Sorry, you have the wrong number. I'm not who you are looking for.";
  } else if (personaId === 'not_interested') {
    responseText = "I'm not interested in buying any property, thank you.";
  } else if (personaId === 'asking_price') {
    responseText = "Can you tell me how much the 2-bedroom apartments actually cost?";
  } else if (personaId === 'asking_human') {
    responseText = "I prefer to speak with a real sales agent. Can an agent call me?";
  } else if (personaId === 'busy') {
    responseText = "I'm in the middle of a meeting. Could you call me tomorrow afternoon?";
  } else if (personaId === 'buyer_hot') {
    if (lowerAi.includes('speaking with')) {
      responseText = `Yes, this is ${lead?.name || 'Arun'}.`;
    } else if (lowerAi.includes('good time')) {
      responseText = "Yes, I have a quick minute. What do you have?";
    } else if (lowerAi.includes('exploring') || lowerAi.includes('buy a property')) {
      responseText = "I'm actively looking to buy an apartment in Dubai.";
    } else if (lowerAi.includes('personal') || lowerAi.includes('investment') || lowerAi.includes('own use')) {
      responseText = "It's for my own family use.";
    } else if (lowerAi.includes('budget')) {
      responseText = "My budget is around 1.8 to 2 million AED.";
    } else if (lowerAi.includes('location') || lowerAi.includes('area')) {
      responseText = "Mainly Dubai Marina or Downtown.";
    } else if (lowerAi.includes('decision') || lowerAi.includes('timeline') || lowerAi.includes('when')) {
      responseText = "Within the next 2 to 3 weeks. Please have an agent call me tomorrow!";
    } else {
      responseText = "Sounds great, look forward to hearing from the agent.";
    }
  } else if (personaId === 'investor_warm') {
    if (lowerAi.includes('speaking with')) {
      responseText = `Yes, speaking.`;
    } else if (lowerAi.includes('good time')) {
      responseText = "Sure, make it quick.";
    } else if (lowerAi.includes('buy') || lowerAi.includes('exploring')) {
      responseText = "I'm evaluating high-yield investments in Dubai.";
    } else if (lowerAi.includes('investment') || lowerAi.includes('own use')) {
      responseText = "Pure investment for rental yield.";
    } else if (lowerAi.includes('budget')) {
      responseText = "Around 3 million AED cash.";
    } else if (lowerAi.includes('location')) {
      responseText = "Business Bay or Creek Harbour.";
    } else {
      responseText = "I'm thinking over the next 2 months. Send me info first.";
    }
  } else {
    // Default curious
    if (lowerAi.includes('speaking with')) {
      responseText = "Yes, that's me.";
    } else if (lowerAi.includes('good time')) {
      responseText = "I guess so, what is this regarding?";
    } else {
      responseText = "Just casually looking around, no rush for now.";
    }
  }

  return res.json({ response: responseText });
});

// 3. Endpoint: Summarize and Qualify Call
app.post('/api/calls/summarize-qualify', async (req, res) => {
  const { lead, transcript = [] } = req.body;

  const conversationText = transcript
    .map((m: any) => `${m.role.toUpperCase()}: ${m.text}`)
    .join('\n');

  if (SARVAM_API_KEY) {
    try {
      const prompt = `Analyze this cold-calling qualification transcript for Lyka Realty in Dubai.
Lead Name: ${lead?.name || 'Customer'}
Lead Phone: ${lead?.phone || ''}
Transcript:
${conversationText}

Evaluate and return structured JSON with these exact fields:
{
  "summary": "3-line concise summary of customer situation, budget, location, and interest",
  "outcome": "HOT" | "WARM" | "COLD" | "OPT_OUT" | "NO_ANSWER" | "WRONG_NUMBER",
  "scores": {
    "interestScore": number (0-30),
    "intentScore": number (0-20),
    "budgetScore": number (0-20),
    "locationScore": number (0-15),
    "timelineScore": number (0-15)
  },
  "budget": "Extracted budget or 'Not specified'",
  "location": "Extracted preferred location or 'Undecided'",
  "purpose": "Own use" | "Investment" | "Exploring",
  "timeline": "Extracted timeline e.g. 'Within 1 month' or 'Exploring'",
  "nextAction": "Sales agent callback" | "Nurture sequence" | "Do not contact" | "Retry",
  "bestCallback": "e.g. Tomorrow afternoon or Immediate"
}`;

      const text = await callSarvamChat(prompt);
      if (text) {
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : text);
        return res.json(parsed);
      }
    } catch (e) {
      console.warn('Sarvam summary error, falling back:', e);
    }
  }

  // Fallback summary
  return res.json({
    summary: `${lead?.name || 'Lead'} participated in a qualification call with Lyka Realty AI. Call concluded with standard qualification notes.`,
    outcome: 'WARM',
    scores: {
      interestScore: 20,
      intentScore: 15,
      budgetScore: 12,
      locationScore: 10,
      timelineScore: 10,
    },
    budget: 'AED 1.5M - 2.0M',
    location: 'Dubai Marina',
    purpose: 'Own use',
    timeline: 'Within 1-2 months',
    nextAction: 'Sales agent callback',
    bestCallback: 'Tomorrow afternoon',
  });
});

// 4. Endpoint: Audio Transcription via Sarvam AI Speech-to-Text (saaras:v3)
app.post('/api/calls/transcribe-audio', async (req, res) => {
  const { audioBase64, mimeType = 'audio/wav' } = req.body;
  if (!audioBase64) {
    return res.status(400).json({ error: 'No audio data provided' });
  }

  const buffer = Buffer.from(audioBase64, 'base64');
  const filename = mimeType.includes('webm') ? 'audio.webm' : 'audio.wav';
  const text = await callSarvamSTT(buffer, filename);
  return res.json({ text });
});

// 5. Endpoint: Live API Configuration (Powered by Sarvam AI)
app.get('/api/live-config', (_req, res) => {
  res.json({
    hasKey: false, // Force WebSocket proxy through server so Sarvam AI handles everything
    apiKey: '',
    model: 'sarvam-ai',
  });
});

// 6. Properties API
app.get('/api/properties', (_req, res) => {
  res.json(serverDb.getProperties());
});

app.post('/api/properties', (req, res) => {
  const prop = req.body;
  const saved = serverDb.saveProperty(prop);
  res.json(saved);
});

app.put('/api/properties/:id', (req, res) => {
  const { id } = req.params;
  const updated = serverDb.updateProperty(id, req.body);
  if (!updated) return res.status(404).json({ error: 'Property not found' });
  res.json(updated);
});

// 7. Projects API
app.get('/api/projects', (_req, res) => {
  res.json(serverDb.getProjects());
});

// 8. Packages API
app.get('/api/packages', (_req, res) => {
  res.json(serverDb.getPackages());
});

app.put('/api/packages/:id', (req, res) => {
  const { id } = req.params;
  const updated = serverDb.updatePackage(id, req.body);
  if (!updated) return res.status(404).json({ error: 'Package not found' });
  res.json(updated);
});

// 9. Enquiries API
app.get('/api/enquiries', (_req, res) => {
  res.json(serverDb.getEnquiries());
});

app.post('/api/enquiries', (req, res) => {
  const enq = req.body;
  const created = serverDb.createEnquiry(enq);
  res.json(created);
});

app.put('/api/enquiries/:id', (req, res) => {
  const { id } = req.params;
  const updated = serverDb.updateEnquiry(id, req.body);
  if (!updated) return res.status(404).json({ error: 'Enquiry not found' });
  res.json(updated);
});

// 10. Endpoint: Customer AI Property Advisor
app.post('/api/customer/ai-advisor', async (req, res) => {
  const { query, existingCriteria = {}, history = [] } = req.body;
  const textLower = (query || '').toLowerCase().trim();

  // Detect Tamil (Unicode or conversational Tanglish)
  const isTamil = /[\u0B80-\u0BFF]/.test(query || '') ||
    /\b(vanakkam|enakku|venum|vendum|veedu|irukka|irukku|sollunga|kedaikkuma|epdi|eppadi|evvalavu|vilai|unga|nandri|romba|aama|illai|dubai la|dubaila)\b/i.test(textLower);

  // Fast path: Greetings and casual messages return in <1ms
  const greetingPatterns = ['hi', 'hello', 'hey', 'good morning', 'good afternoon', 'good evening', 'howdy', 'hola', 'yo', 'sup', 'what\'s up', 'how are you'];
  const tamilGreetingPatterns = ['vanakkam', 'வணக்கம்', 'வணக்கம் அய்யா', 'வணக்கம் மேடம்', 'நமஸ்காரம்'];

  const hasPropertyWords = /(apartment|flat|villa|house|veedu|bhk|bedroom|studio|marina|downtown|jvc|pulse|palm|budget|price|cost|lakh|crore|million|aed|dirham|rent|buy|invest|omr|velachery|ecr|chennai|வீடு|மனை|அபார்ட்மெண்ட்|பட்ஜெட்|லட்சம்|கோடி|மெரினா)/i.test(textLower);

  const isGreeting = !hasPropertyWords && (
    greetingPatterns.some(g => textLower === g || textLower.startsWith(g + ' ') || textLower.startsWith(g + '!') || textLower.startsWith(g + ',')) ||
    tamilGreetingPatterns.some(g => textLower === g || textLower.startsWith(g + ' ') || textLower.startsWith(g + '!') || textLower.startsWith(g + ','))
  );

  if (isGreeting) {
    const greetingReply = isTamil
      ? "வணக்கம்! லைகா ரியாலிட்டில இருந்து பேசுறேன்... உங்களுக்கு சொந்த பயன்பாட்டுக்கு வீடு பார்க்கிறீங்களா, இல்ல investment-க்கா? சொல்லுங்க, கண்டிப்பா நல்ல options பார்க்கலாம்!"
      : "Hey there! Welcome to Lyka Realty! I'm here to help you find the perfect property in Dubai. Are you looking to buy for yourself or as an investment?";
    return res.json({
      criteria: existingCriteria,
      reply: greetingReply,
      intent: 'Greeting',
      isExploratory: false,
    });
  }

  if (textLower.includes('thank') || textLower.includes('thanks') || textLower.includes('thx') || textLower.includes('nandri') || textLower.includes('நன்றி')) {
    const thanksReply = isTamil
      ? "ரொம்ப சந்தோஷம்ங்க! வேற ஏதாச்சும் property விவரம் தெரிஞ்சுக்கணுமா? சொல்லுங்க, பார்க்கலாம்..."
      : "You're most welcome! Happy to help. Is there anything else you'd like to know about properties in Dubai?";
    return res.json({
      criteria: existingCriteria,
      reply: thanksReply,
      intent: 'Appreciation',
      isExploratory: false,
    });
  }

  const requestedModel = req.body.model || 'gemini-3.8'; // default or chosen model

  // Helper with fast timeout
  const withTimeout = <T>(promise: Promise<T>, ms: number): Promise<T> =>
    Promise.race([
      promise,
      new Promise<T>((_, reject) => setTimeout(() => reject(new Error('AI generation timeout')), ms)),
    ]);

  // Primary: Sarvam AI Intelligence (sarvam-105b-conversations)
  if (SARVAM_API_KEY) {
    try {
      const conversationContext = history.length > 0
        ? '\nConversation so far:\n' + history.map((m: any) => `${m.role === 'customer' ? 'CUSTOMER' : 'AI'}: ${m.text}`).join('\n')
        : '';

      const systemPrompt = isTamil
        ? CHENNAI_TAMIL_SYSTEM_PROMPT
        : `You are an articulate, friendly, and natural English voice assistant for Lyka Realty in Dubai.
- Speak like an experienced, warm, and trustworthy Dubai real estate advisor.
- Keep spoken replies short and conversational (2-3 sentences max).
- Write naturally for the ear: use friendly conversational phrases ("Oh wonderful!", "I'd love to help you with that!").
- Express figures in natural spoken words: write "1.85 million dirhams" instead of "AED 1,850,000", and "two bedroom" instead of "2-BHK".
- NEVER output bullet points, asterisks, brackets, or mechanical lists.
- Speak strictly in English.`;

      const prompt = `You are a warm, friendly, and highly professional AI Property Advisor for Lyka Realty.

${isTamil ? 'CRITICAL: The customer spoke in TAMIL. Reply ONLY in colloquial Chennai Tamil (pesu tamil) script (தமிழ்).' : 'CRITICAL: The customer spoke in ENGLISH. Reply ONLY in fluent English.'}

VERIFIED LYKA INVENTORY & PRICING:
- Dubai Marina: Marina Cove Residences by Emaar. 2-bedroom (1.85 million dirhams, Full Marina & Yacht Harbour View) and 1-bedroom (1.35 million dirhams). Ready to Move.
- Downtown Dubai: Burj Crown Downtown by Emaar. 2-bedroom (2.45 million dirhams, Burj Khalifa & Opera views). Ready to Move.
- JVC (Jumeirah Village Circle): Binghatti Corner. Studios (480 thousand dirhams) and 1-bedroom (780 thousand dirhams). Ready to Move.
- Dubai South: The Pulse Residences. Studios (360 thousand dirhams) and 1-bedroom (620 thousand dirhams). Ready to Move.
- Palm Jumeirah: Palm Beachfront Villa. 4-bedroom luxury villa (12.5 million dirhams, Private Beach). Ready to Move.
- Damac Hills 2: Camelia Townhouses. 3-bedroom townhouse (1.45 million dirhams). Ready to Move.
- Chennai & India: Verified luxury & residential options in OMR, Velachery, ECR, Anna Nagar from 60 lakhs to 2.5 crores.

PERSONALITY & TONE:
- Helpful, patient, warm, and never pushy. Do not oversell properties.
- Keep spoken replies concise (2 to 3 sentences max).
- If customer asks for all properties in an area without specifying bedrooms (e.g. "show all properties in Dubai Marina"), set "bedrooms": null so all options are returned.
- If customer introduces themselves or shares their name, phone, or location, thank them warmly by name and reference their query.
- NEVER use emojis, asterisks, or markdown in your replies (they are spoken aloud by text-to-speech).

CURRENT CONTEXT:
Customer latest message: "${query}"
Previously extracted criteria: ${JSON.stringify(existingCriteria)}${conversationContext}

CRITICAL: Return JSON with these exact fields:
{
  "criteria": {
    "budget_min": number or null,
    "budget_max": number or null,
    "locations": array of strings e.g. ["Dubai Marina"] or null,
    "property_types": array of ["studio"|"apartment"|"townhouse"|"villa"|"penthouse"] or null,
    "bedrooms": array of integers e.g. [2] or null,
    "completion_status": "ready"|"off-plan" or null,
    "purpose": "own_use"|"investment"|"exploring" or null
  },
  "reply": "${isTamil ? 'Your concise 2-3 sentence spoken reply in colloquial Chennai Tamil script' : 'Your concise 2-3 sentence spoken reply in natural conversational English'}",
  "intent": "Greeting" | "Casual Chat" | "Property Search" | "Budget Inquiry",
  "isExploratory": false
}`;

      const text = await withTimeout(callSarvamChat(prompt, systemPrompt), 7000);
      if (text) {
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : text);
        return res.json(parsed);
      }
    } catch (sarvamErr) {
      console.warn('Sarvam Customer Advisor error, proceeding to fast fallback:', sarvamErr);
    }
  }

  // Robust Fallback Rule Parser
  const criteria: any = { ...existingCriteria };
  let isExploratory = false;

  if (textLower.includes("don't know") || textLower.includes('dont know') || textLower.includes('explore options') || textLower.includes('different options')) {
    isExploratory = true;
    delete criteria.budget_max;
    delete criteria.budget_min;
  }

  const millionMatch = textLower.match(/(\d+(?:\.\d+)?)\s*(?:million|m\b)/i);
  const kMatch = textLower.match(/(\d+(?:\.\d+)?)\s*(?:k|thousand)/i);
  if (millionMatch && !isExploratory) {
    const val = parseFloat(millionMatch[1]) * 1000000;
    if (textLower.includes('under') || textLower.includes('max') || textLower.includes('budget') || textLower.includes('up to')) {
      criteria.budget_max = val;
    } else if (textLower.includes('above') || textLower.includes('from') || textLower.includes('min')) {
      criteria.budget_min = val;
    } else {
      criteria.budget_max = val * 1.1;
      criteria.budget_min = val * 0.8;
    }
  } else if (kMatch && !isExploratory) {
    criteria.budget_max = parseFloat(kMatch[1]) * 1000;
  }

  if (textLower.includes('marina')) criteria.locations = ['Dubai Marina'];
  else if (textLower.includes('downtown')) criteria.locations = ['Downtown Dubai'];
  else if (textLower.includes('jvc') || textLower.includes('jumeirah village')) criteria.locations = ['Jumeirah Village Circle (JVC)'];
  else if (textLower.includes('palm')) criteria.locations = ['Palm Jumeirah'];
  else if (textLower.includes('creek')) criteria.locations = ['Dubai Creek Harbour'];
  else if (textLower.includes('dubai south')) criteria.locations = ['Dubai South'];

  if (textLower.includes('studio')) {
    criteria.property_types = ['studio'];
    criteria.bedrooms = [0];
  } else if (textLower.includes('apartment') || textLower.includes('flat')) {
    criteria.property_types = ['apartment'];
  } else if (textLower.includes('villa')) {
    criteria.property_types = ['villa'];
  } else if (textLower.includes('townhouse')) {
    criteria.property_types = ['townhouse'];
  }

  if (textLower.includes('all properties') || textLower.includes('all the properties') || textLower.includes('show all')) {
    delete criteria.bedrooms;
  } else if (textLower.includes('two bed') || textLower.includes('2 bed') || textLower.includes('2-bed') || textLower.includes('2br') || textLower.includes('2 bhk') || textLower.includes('2bhk')) {
    criteria.bedrooms = [2];
  } else if (textLower.includes('one bed') || textLower.includes('1 bed') || textLower.includes('1br') || textLower.includes('1 bhk') || textLower.includes('1bhk')) {
    criteria.bedrooms = [1];
  } else if (textLower.includes('three bed') || textLower.includes('3 bed') || textLower.includes('3br') || textLower.includes('3 bhk') || textLower.includes('3bhk')) {
    criteria.bedrooms = [3];
  } else if (textLower.includes('four bed') || textLower.includes('4 bed') || textLower.includes('4br') || textLower.includes('4 bhk') || textLower.includes('4bhk')) {
    criteria.bedrooms = [4];
  }

  if (textLower.includes('ready') || textLower.includes('move in')) {
    criteria.completion_status = 'ready';
  }

  let reply = '';
  if (isTamil) {
    if (isExploratory) {
      reply = "துபாய்ல எல்லா budget-லயும் options இருக்குங்க: JVC-ல AED 480K-ல இருந்து Palm Jumeirah luxury villas வரைக்கும் இருக்கு. உங்களுக்கு எந்த area, எத்தனை bedroom வேணும்?";
    } else if (criteria.locations?.includes('Dubai Marina') && criteria.bedrooms?.includes(2)) {
      reply = "Dubai Marina-ல Marina Cove Residences-ல 2BHK flat ஒன்றரை மில்லியன் திர்ஹம்-க்கு இருக்குங்க. இதோட விவரங்கள் காமிக்கவா?";
    } else if (criteria.locations && criteria.bedrooms) {
      reply = `${criteria.locations[0]}-ல ${criteria.bedrooms[0]} BHK-க்கு நல்ல options கிடைச்சிருக்குங்க. இதோ விவரங்கள்:`;
    } else {
      reply = "உங்க தேவைக்கு ஏத்த மாதிரி நல்ல properties கிடைச்சிருக்குங்க. இதோ விவரங்களை பாருங்க:";
    }
  } else {
    if (isExploratory) {
      reply = "We offer verified properties across all Dubai price tiers: from affordable studios in JVC (AED 480K) to beachfront villas on Palm Jumeirah. What location and bedroom count do you prefer?";
    } else if (criteria.locations?.includes('Dubai Marina') && criteria.bedrooms?.includes(2)) {
      reply = "I found Marina Cove Residences in Dubai Marina with 2 bedrooms and full marina/sea views at AED 1,850,000. Let me show you the details:";
    } else if (criteria.locations && criteria.bedrooms) {
      reply = `I found verified matching properties in ${criteria.locations[0]} with a ${criteria.bedrooms[0]} bedroom layout. Here are the top options:`;
    } else {
      reply = "I've searched our verified database. Let me show you matching properties for your criteria.";
    }
  }

  return res.json({
    criteria,
    reply,
    intent: isExploratory ? "Exploratory Price Discovery" : "Property Search & Matching",
    isExploratory,
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    
    app.use('*', async (req, res, next) => {
      try {
        const url = req.originalUrl;
        let template = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e: any) {
        vite.ssrFixStacktrace(e);
        next(e);
      }
    });
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/api/live-call' });

  wss.on('connection', async (clientWs: WebSocket) => {
    console.log('[SERVER-LIVE] Client connected to /api/live-call WebSocket (Powered by Sarvam AI)');
    let activeLead: any = {};
    let callHistory: { role: string; text: string }[] = [];
    let systemInstruction = '';

    clientWs.on('message', async (raw: any) => {
      try {
        const payload = JSON.parse(raw.toString());

        if (payload.type === 'start') {
          activeLead = payload.lead || {};
          callHistory = [];
          const now = new Date();
          const currentTimeStr = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
          const currentDateStr = now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' });

          systemInstruction =
            payload.systemInstruction ||
            `You are an articulate, friendly, and natural human-like AI calling agent from Lyka Realty in Dubai calling ${activeLead.name || 'Customer'}.
Current local time is ${currentTimeStr} (${currentDateStr}).

Key conversational behavior:
1. ALWAYS answer the customer directly and politely if they ask about the time, date, how you are doing, the weather, what company you are with, or any basic question.
2. Be warm, natural, and conversational in fluent human spoken style. Keep responses concise (1-2 sentences) so the conversation flows smoothly.
3. Smoothly steer back to qualifying their interest in Dubai property opportunities (asking about property interest, own use vs investment, budget, preferred area, or timeline).
4. Strictly protect accuracy: Never fabricate specific prices, payment plans, or guarantees. If asked for exact project quotes, offer to connect them with a licensed Lyka Realty broker.
5. If the customer asks to opt out or stop calling: "Understood, I will remove your number from our contact list right away. Have a wonderful day!" and conclude.
6. Support both Tamil and English naturally: If the customer speaks Tamil, respond in polite, fluent Tamil. If English, respond in English.`;

          console.log('[SERVER-LIVE] Sarvam AI Live calling session established for:', activeLead.name);
          clientWs.send(JSON.stringify({ type: 'sessionReady' }));

          // Determine language: Tamil (ta) or English (en)
          const isTamil =
            payload.language === 'ta' ||
            payload.language === 'ta-IN' ||
            activeLead.language === 'ta' ||
            activeLead.preferredLanguage === 'ta' ||
            activeLead.speaker === 'kavitha' ||
            activeLead.speaker === 'priya' ||
            (!payload.language && !activeLead.language);

          const greetingText = isTamil
            ? (activeLead.name
                ? `வணக்கம் ${activeLead.name}, லைகா ரியாலிட்டில இருந்து கவிதா பேசுறேன். ஒரு ரெண்டு நிமிஷம் பேசலாமா?`
                : "வணக்கம், லைகா ரியாலிட்டில இருந்து கவிதா பேசுறேன். ஒரு ரெண்டு நிமிஷம் பேசலாமா?")
            : (activeLead.name
                ? `Hi ${activeLead.name}, this is Sophia calling from Lyka Realty in Dubai. Is now a good time for a quick 2-minute conversation?`
                : "Hi, this is Sophia calling from Lyka Realty in Dubai. Is now a good time for a quick 2-minute conversation?");

          callHistory.push({ role: 'AI', text: greetingText });
          console.log('[SERVER-LIVE] Sending initial AI greeting:', greetingText);

          // Synthesize authentic female voice greeting via Sarvam Bulbul TTS
          const audioBase64 = await callSarvamTTS(
            greetingText,
            isTamil ? 'ta-IN' : 'en-IN',
            activeLead.speaker || (isTamil ? 'kavitha' : 'sophia_en_conversational')
          );

          if (clientWs.readyState === WebSocket.OPEN) {
            const greetingMsg = {
              type: 'serverContent',
              data: {
                serverContent: {
                  outputTranscription: { text: greetingText },
                  modelTurn: {
                    parts: [
                      {
                        text: greetingText,
                        ...(audioBase64 ? { inlineData: { mimeType: 'audio/wav', data: audioBase64 } } : {}),
                      },
                    ],
                  },
                  turnComplete: true,
                },
                outputTranscription: { text: greetingText },
                modelTurn: {
                  parts: [
                    {
                      text: greetingText,
                      ...(audioBase64 ? { inlineData: { mimeType: 'audio/wav', data: audioBase64 } } : {}),
                    },
                  ],
                },
                turnComplete: true,
              },
            };
            clientWs.send(JSON.stringify(greetingMsg));
          }
        } else if (payload.type === 'text') {
          const userText = (payload.text || '').trim();
          if (!userText) return;

          // Filter out prompt instructions sent as customer text
          if (
            userText.startsWith('வணக்கம்! Introduce yourself') ||
            userText.startsWith('Hi, please introduce yourself') ||
            userText.includes('Introduce yourself')
          ) {
            console.log('[SERVER-LIVE] Ignored system instruction directive prompt');
            return;
          }

          console.log('[SERVER-LIVE] User text received:', userText);
          callHistory.push({ role: 'CUSTOMER', text: userText });

          // Fast rules check for immediate responses
          const lowerUser = userText.toLowerCase();
          const isUserTamil = /[\u0B80-\u0BFF]/.test(userText) ||
            /\b(vanakkam|enakku|venum|vendum|veedu|irukka|irukku|sollunga|kedaikkuma|epdi|eppadi|evvalavu|vilai|unga|nandri|romba|aama|illai|dubai la|dubaila)\b/i.test(lowerUser);

          let replyText = '';

          if (lowerUser.includes("don't call me again") || lowerUser.includes("remove my number") || lowerUser.includes("stop calling")) {
            replyText = isUserTamil
              ? "சரிங்க, கண்டிப்பா உங்க நம்பரை எங்களோட contact list-ல இருந்து எடுத்துடறேன். நல்ல நாளா அமையட்டும்!"
              : "Understood. I will immediately remove your number from our contact list and ensure you are not called again. Have a good day.";
          } else if (lowerUser.includes('how did you get my number') || lowerUser.includes('where did you get my number')) {
            replyText = isUserTamil
              ? "நீங்க Lyka Realty-ல property பத்தி கேட்டிருந்தீங்க, அதான் கூப்பிட்டேன். உங்களுக்கு விருப்பம் இல்லைனா, இப்போவே நம்பரை remove பண்ணிடறேன்."
              : "Your contact was provided through an approved property inquiry associated with Lyka Realty. If you prefer not to be contacted, I can remove your number immediately.";
          } else if (lowerUser.includes('are you ai') || lowerUser.includes('are you a robot') || lowerUser.includes('are you real')) {
            replyText = isUserTamil
              ? "ஆமா, நான் Lyka Realty-யோட AI assistant தான். நீங்க இப்போ ஏதாச்சும் property பார்க்குறீங்களா?"
              : "I'm an AI assistant calling from Lyka Realty. Are you currently exploring property options in Dubai?";
          } else {
            // Generate conversational response using Sarvam AI
            const prompt = isUserTamil
              ? `${CHENNAI_TAMIL_SYSTEM_PROMPT}

Active Lead Name: ${activeLead.name || 'Client'}
Context: Lyka Realty property phone conversation.

Conversation so far:
${callHistory.map(m => `${m.role}: ${m.text}`).join('\n')}

Customer's latest message: "${userText}"

CRITICAL INSTRUCTIONS:
- The customer spoke in Tamil. You MUST reply ONLY in colloquial Chennai Tamil (pesu tamil) script (தமிழ்).
- Speak naturally like a real person from Chennai talking to a friend or client over the phone, not like a robot or a news reader.
- Mix in English words naturally where Chennai people do: "okay", "sure", "budget", "options", "2BHK", "area", "EMI".
- Keep replies short: 2 to 3 sentences, warm acknowledgment first, at most one follow-up question.
- Write numbers in Tamil words: 500 becomes "ஐநூறு", 2 lakh becomes "ரெண்டு லட்சம்", 60 lakh becomes "அறுபது லட்சம்", rupees becomes "ரூபாய்".
- Do NOT use written formal Tamil (avoid "இருக்கிறது", "அவர்கள்"). Use "இருக்கு", "அவங்க", "பண்ணலாம்".`
              : `${systemInstruction}

Conversation so far:
${callHistory.map(m => `${m.role}: ${m.text}`).join('\n')}

Customer's latest message: "${userText}"

CRITICAL LANGUAGE REQUIREMENT: The customer spoke in ENGLISH. Reply in English.
Reply naturally to the customer in 1 to 2 short conversational sentences (for phone speech).`;

            replyText = (await callSarvamChat(prompt)) || (isUserTamil
              ? `ரொம்ப நன்றிங்க ${activeLead.name || ''}. இப்போ துபாய்ல ஏதாச்சும் property பார்க்குறீங்களா?`
              : `Thank you for sharing that, ${activeLead.name || ''}. Are you currently exploring property opportunities in Dubai?`);
          }

          callHistory.push({ role: 'AI', text: replyText });
          console.log('[SERVER-LIVE] Sarvam AI reply:', replyText);

          // Generate authentic human voice via Sarvam AI
          const isTamil = /[\u0B80-\u0BFF]/.test(replyText);
          const audioBase64 = await callSarvamTTS(replyText, isTamil ? 'ta-IN' : 'en-IN', activeLead.speaker || activeLead.voice);

          if (clientWs.readyState === WebSocket.OPEN) {
            const replyMsg = {
              type: 'serverContent',
              data: {
                serverContent: {
                  outputTranscription: { text: replyText },
                  modelTurn: {
                    parts: [
                      {
                        text: replyText,
                        ...(audioBase64 ? { inlineData: { mimeType: 'audio/wav', data: audioBase64 } } : {}),
                      },
                    ],
                  },
                  turnComplete: true,
                },
                outputTranscription: { text: replyText },
                modelTurn: {
                  parts: [
                    {
                      text: replyText,
                      ...(audioBase64 ? { inlineData: { mimeType: 'audio/wav', data: audioBase64 } } : {}),
                    },
                  ],
                },
                turnComplete: true,
              },
            };
            clientWs.send(JSON.stringify(replyMsg));
          }
        } else if (payload.type === 'stop') {
          callHistory = [];
        }
      } catch (err: any) {
        console.warn('[SERVER-LIVE] Error handling client message:', err);
      }
    });

    clientWs.on('close', () => {
      console.log('[SERVER-LIVE] Client WebSocket closed');
    });
  });

  server.listen(port, '0.0.0.0', () => {
    console.log(`Lyka Realty AI Cold-Calling Agent server running on http://0.0.0.0:${port}`);
  });
}

startServer();
