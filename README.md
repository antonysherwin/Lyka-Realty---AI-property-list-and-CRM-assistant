# Lyka Realty - AI Property List and CRM Assistant

An AI-powered Dubai real estate discovery platform, CRM dashboard, and bilingual outbound cold-calling qualification suite for **Lyka Realty**. Built with React, TypeScript, Vite, Tailwind CSS, Express, WebSockets (`ws`), and Sarvam AI (with rule-engine fallbacks and optional Gemini Live integration).

---

## Overview

The application unifies two distinct experiences in a single full-stack platform:

1. **Public Customer Property Portal** — Natural-language property search, transparent 100-point match scoring against verified inventory, price-tier and completion-status filtering, side-by-side property comparison (up to 4 properties), viewing/enquiry booking, and a floating **Bilingual (English & Tamil) AI Property Advisor** supporting both text and voice interaction.
2. **Protected Staff CRM & AI Cold-Calling Suite** — Role-aware staff workspace (`Admin`, `Sales Leader`, `Sales Agent`) featuring CRM analytics, inventory & package management, customer enquiry tracking, RAG knowledge document management, lead CSV import, calling queue automation, a live WebSocket voice dialer with real-time qualification scoring, compliance gating, emergency kill switch, and audit logging.

---

## Key Features

### Customer Property Portal
- **Natural-Language Search & Matching** (`CustomerHero`, `CustomerAIService`, `PropertyMatchingService`): Extracts budget ranges, communities (Dubai Marina, Downtown Dubai, JVC, Palm Jumeirah, Dubai Creek Harbour, Dubai South, Damac Hills 2, Business Bay), bedroom counts, property types, completion status, and purchase purpose (`own_use` / `investment`) in English, Tamil, and conversational Tanglish.
- **Transparent 100-Point Match Scoring**:
  - Budget Fit (30 pts)
  - Location Fit (25 pts)
  - Property Type & Bedroom Fit (20 pts)
  - Completion & Handover Fit (10 pts)
  - Amenities & Lifestyle Fit (10 pts)
  - Payment Plan Fit (5 pts)
- **Price Tier & Status Discovery** (`PriceDiscoveryBar`): Filter across `Affordable` (AED 250K–1M), `Mid-Range` (AED 1M–2M), `Premium` (AED 2M–5M), `Luxury` (AED 5M–15M), and `Ultra-Luxury` (AED 15M+), plus `Ready to Move` and `Off-Plan`.
- **Property Comparison & Enquiries**: Compare up to 4 properties side-by-side (`PropertyComparisonModal`), inspect project/payment-plan details (`PropertyDetailsModal`), and submit viewing/callback requests (`EnquiryModal`).
- **Global AI Property Advisor Drawer** (`CustomerAIAdvisorDrawer`): Floating chat & voice advisor across customer and staff views with multi-layer self-voice echo guarding, bilingual voice synthesis, and automatic CRM lead registration.

### Staff CRM & AI Cold-Calling Agent
- **Executive Dashboard & Analytics** (`DashboardView`, `AnalyticsView`): Real-time KPI cards, call volume area charts, lead outcome distribution donuts, qualification funnels, radial conversion rings, and a live activity feed.
- **Inventory, Packages & Knowledge Base**:
  - `PropertiesManagerView` & `BulkInventoryUploadModal` for managing properties, pricing, and availability.
  - `EnquiriesManagerView` for tracking viewing requests and broker assignments.
  - `KnowledgeDocsView` for managing developer FAQs, payment guides, brochures, floorplan specs, and compliance rules.
- **Lead Management & Compliance Gate** (`LeadsView`, `CsvUploadModal`, `ComplianceView`):
  - Pre-call compliance screening verifying consent, valid lead source, opt-out status, DNC list membership, calling hours, and global **Emergency Kill Switch**.
  - Permanent blocklist management and immutable audit trail (`AuditLogView`).
- **Live AI Outbound Calling & Qualification** (`LiveCallScreen`, `CallingQueueView`):
  - Real-time `/api/live-call` WebSocket streaming paired with Web Audio API noise-floor calibration, Voice Activity Detection (VAD), mic gating, and customer barge-in / interruption handling.
  - 5-point structured qualification (Interest, Intent, Budget, Location, Timeline) scored 0–100 into `HOT`, `WARM`, `COLD`, `OPT_OUT`, `NO_ANSWER`, or `WRONG_NUMBER`.
  - Built-in customer persona simulator (`buyer_hot`, `investor_warm`, `curious_cold`, `not_interested`, `opt_out`, `wrong_number`, `asking_price`, `asking_human`, `busy`) and `Run 60s Demo` simulation mode.
  - Script Studio (`ScriptsView`) with draft/publish versioning and safety objection handlers (refuses to fabricate unverified prices or inventory).
- **Bilingual Voice Stack**:
  - **LLM**: Sarvam AI (`sarvam-105b-conversations`) for conversational English & colloquial Chennai Tamil replies, call summarization, and qualification scoring.
  - **Speech-to-Text**: Sarvam AI (`saaras:v3`) + browser Web Speech API (`SpeechRecognitionService`) + `MediaRecorder` fallback (`VoiceRecorderService`).
  - **Text-to-Speech**: Sarvam AI (`bulbul:v4-flash` / `bulbul:v3`) with spoken currency/unit normalization (`humanizeTextForSpeech`) and browser `speechSynthesis` fallback (`TextToSpeechService`).
  - **Optional Direct Live Streaming**: `@google/genai` (`GeminiLiveService`) support when a Gemini Live API key is configured.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, Motion |
| **Backend** | Node.js, Express 4, `ws` (WebSocket server), `tsx`, `dotenv` |
| **AI & Voice** | Sarvam AI (`sarvam-105b-conversations`, `saaras:v3`, `bulbul:v3` / `bulbul:v4-flash`), `@google/genai`, `groq-sdk`, Web Audio API, Web Speech API |
| **Data Persistence** | File-backed JSON store (`data/lyka_db.json`) for properties, projects, packages, payment plans, enquiries, and knowledge docs; browser `localStorage` (`StorageService`) for CRM leads, calls, callbacks, blocklist, scripts, settings, and audit logs |

---

## Project Structure

```text
├── server.ts                          # Express API, Vite dev/prod middleware, Sarvam AI & /api/live-call WebSocket server
├── index.html                         # HTML entry point & typography setup
├── package.json                       # Scripts and dependencies
├── vite.config.ts                     # Vite + Tailwind v4 configuration
├── .env.example                       # Environment variable template
├── data/
│   └── lyka_db.json                   # Seeded projects, properties, packages, payment plans, enquiries & knowledge docs
├── public/
│   └── logo.png                       # Brand logo asset
└── src/
    ├── App.tsx                        # Main router/switcher (Customer Website <-> Staff Portal) & global AI Advisor
    ├── main.tsx                       # React entry point
    ├── server/
    │   └── db.ts                      # JSON database loader & CRUD helpers
    ├── types/
    │   ├── index.ts                   # CRM, Call, Lead, AudioState, Script & Compliance types
    │   └── property.ts                # Property, Project, Package, PaymentPlan, Enquiry & Scoring types
    ├── services/
    │   ├── CustomerAIService.ts       # Bilingual NLU criteria extraction & advisor orchestration
    │   ├── PropertyMatchingService.ts # 100-point property matching & ranking engine
    │   ├── PropertyService.ts         # Inventory caching & API sync
    │   ├── CustomerProfileService.ts  # Customer preference profile persistence
    │   ├── EnquiryService.ts          # Viewing & enquiry management
    │   ├── geminiService.ts           # Outbound AI call response, simulation, summary & transcription client
    │   ├── geminiLiveService.ts       # WebSocket proxy / Gemini Live bidirectional audio client
    │   ├── scoringService.ts          # Transcript analysis & 0-100 lead qualification scoring
    │   ├── complianceService.ts       # Consent, DNC, blocklist, calling-hours & kill-switch checks
    │   ├── storageService.ts          # CRM state, metrics & audit log persistence
    │   ├── demoData.ts                # Baseline leads, call history, scripts & personas
    │   ├── sampleInventory.ts         # Master UAE real estate projects, units, packages & RAG docs
    │   ├── telephony/                 # SimulatedTelephonyAdapter & provider interface
    │   └── voice/                     # AudioAnalyserService (VAD), SpeechRecognitionService, TextToSpeechService, VoiceRecorderService, TelephonyAudioService
    ├── components/
    │   ├── customer/                  # CustomerNavbar, CustomerHero, PriceDiscoveryBar, PropertyCard, Modals, CustomerAIAdvisorDrawer
    │   ├── admin/                     # AdminAuthModal, PropertiesManagerView, EnquiriesManagerView, KnowledgeDocsView, BulkInventoryUploadModal
    │   ├── calls/                     # LiveCallScreen, CallHistoryView, CallDetailModal, HotLeadAlertModal
    │   ├── dashboard/                 # DashboardView
    │   ├── leads/                     # LeadsView, LeadDetailModal, CsvUploadModal
    │   ├── queue/                     # CallingQueueView
    │   ├── analytics/                 # AnalyticsView
    │   ├── scripts/                   # ScriptsView
    │   ├── compliance/                # ComplianceView
    │   ├── callbacks/                 # CallbacksView
    │   ├── audit/                     # AuditLogView
    │   ├── settings/                  # SettingsView
    │   ├── staff-ui/                  # KpiCard, LiveActivityFeed & chart components
    │   ├── voice/                     # RealAudioWaveform, AudioDebugPanel, VoiceWaveform
    │   └── layout/                    # Navbar, Sidebar
    ├── styles/                        # staff-portal.css, liquid-glass.css
    ├── theme/                         # staffTokens.ts
    └── utils/                         # streamText.ts
```

---

## Backend API Endpoints

### AI & Voice
- `POST /api/customer/ai-advisor` — Conversational property matching & bilingual criteria extraction.
- `POST /api/sarvam/tts` — Synthesizes spoken WAV audio (Base64) via Sarvam Bulbul TTS.
- `POST /api/calls/ai-response` — Generates outbound cold-calling agent turns with compliance & price guardrails.
- `POST /api/calls/simulate-customer` — Simulates customer persona replies for automated call testing.
- `POST /api/calls/summarize-qualify` — Produces structured 5-dimension qualification scores and summary.
- `POST /api/calls/transcribe-audio` — Transcribes audio clips via Sarvam AI `saaras:v3`.
- `GET /api/live-config` — Returns live session configuration for the voice client.
- `WS /api/live-call` — Real-time bidirectional live call WebSocket session.

### Inventory & CRM Data
- `GET /api/properties`, `POST /api/properties`, `PUT /api/properties/:id`
- `GET /api/projects`
- `GET /api/packages`, `PUT /api/packages/:id`
- `GET /api/enquiries`, `POST /api/enquiries`, `PUT /api/enquiries/:id`

---

## Getting Started

### Prerequisites
- **Node.js** (v18+ recommended)
- **npm** (or `bun`)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and add your API key(s):
```bash
cp .env.example .env
```

```env
SARVAM_API_KEY="YOUR_SARVAM_API_KEY"
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
VITE_GEMINI_API_KEY=""
PORT=3000
APP_URL="http://localhost:3000"
```

> **Note:** If `SARVAM_API_KEY` is omitted, the backend gracefully falls back to its built-in deterministic rule engine and browser Web Speech APIs.

### 3. Run the Application

**Development mode** (Express API + WebSocket server + Vite HMR middleware on port `3000`):
```bash
npm run dev
```

**Production build & start**:
```bash
npm run build
NODE_ENV=production npm start
```

Then open [http://localhost:3000](http://localhost:3000) in your browser.

- Click **Settings → Open Staff CRM** (or visit `/?mode=admin`) to enter the Staff Portal.
- Default demo staff passcode in `AdminAuthModal`: `lyka2026` (with 1-click role demo logins available).

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts `server.ts` with `tsx` and Vite dev middleware |
| `npm run build` | Builds the Vite production bundle into `dist/` |
| `npm run preview` | Previews the built Vite frontend |
| `npm start` | Runs `server.ts` via `tsx` |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`) |
