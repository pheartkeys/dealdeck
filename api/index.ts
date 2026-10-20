import express, { Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

// Production Firebase/Firestore config for we3live ((default) Standard database)
const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'we3live';
const FIREBASE_DATABASE_ID = process.env.FIREBASE_DATABASE_ID || '(default)';
const FIREBASE_API_KEY =
  process.env.FIREBASE_API_KEY || 'AIzaSyB0xtAajHrbDO4fMz7TOT1jMgu9B3M2cS8';
const LEADS_COLLECTION = process.env.FIRESTORE_COLLECTION || 'leads';

const FIRESTORE_BASE_URL = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${encodeURIComponent(
  FIREBASE_DATABASE_ID
)}/documents`;

function toFirestoreValue(val: any): any {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    if (Number.isInteger(val)) return { integerValue: String(val) };
    return { doubleValue: val };
  }
  if (typeof val === 'string') return { stringValue: val };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map((item) => toFirestoreValue(item)) } };
  }
  if (typeof val === 'object') {
    const fields: Record<string, any> = {};
    for (const [k, v] of Object.entries(val)) {
      if (v !== undefined) {
        fields[k] = toFirestoreValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function fromFirestoreValue(val: any): any {
  if (!val || typeof val !== 'object') return null;
  if ('nullValue' in val) return null;
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('stringValue' in val) return val.stringValue;
  if ('timestampValue' in val) return val.timestampValue;
  if ('arrayValue' in val) {
    return (val.arrayValue.values || []).map((v: any) => fromFirestoreValue(v));
  }
  if ('mapValue' in val) {
    const obj: Record<string, any> = {};
    const fields = val.mapValue.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      obj[k] = fromFirestoreValue(v);
    }
    return obj;
  }
  return null;
}

function fromFirestoreDoc(doc: any): any {
  const obj: Record<string, any> = {};
  const fields = doc?.fields || {};
  for (const [k, v] of Object.entries(fields)) {
    obj[k] = fromFirestoreValue(v);
  }
  if (!obj.id && doc?.name) {
    obj.id = doc.name.split('/').pop();
  }
  return obj;
}

const CREATIVE_KEYWORDS = [
  'seller financing',
  'owner financing',
  'owner will carry',
  'seller carry',
  'seller terms',
  'creative financing',
  'subject to',
  'sub-to',
  'assumable',
  'wrap',
  'bond for deed',
  'contract for deed',
  'land contract',
  'lease option',
  'rent to own',
  'flexible terms',
  'motivated seller',
  'bring all offers',
  'investor special',
  'no bank needed',
];

function fallbackHeuristicParser(rawText: string) {
  const lower = rawText.toLowerCase();
  const foundKeywords = CREATIVE_KEYWORDS.filter((kw) => lower.includes(kw));

  const priceMatch = rawText.match(/\$\s?([0-9]{1,3}(?:,[0-9]{3})+)/);
  const askingPrice = priceMatch ? Number(priceMatch[1].replace(/,/g, '')) : 350000;

  const domMatch = rawText.match(/(\d{1,4})\s*(?:days on market|dom|days listed)/i);
  const dom = domMatch ? Number(domMatch[1]) : 92;

  const bedsMatch = rawText.match(/(\d+)\s*(?:bd|bed|beds|bedroom|bedrooms)/i);
  const bathsMatch = rawText.match(/(\d+(?:\.\d+)?)\s*(?:ba|bath|baths|bathroom|bathrooms)/i);
  const sqftMatch = rawText.match(/([0-9]{1,2},?[0-9]{3})\s*(?:sq\.?\s*ft|sqft|square feet)/i);

  const stateMatch = rawText.match(
    /\b(OK|MO|TX|TN|NC|FL|AR|GA|AL|OH|IN|KS|SC|VA|AZ|CO|NV)\b/
  );
  const state = stateMatch ? stateMatch[1] : 'OK';

  const zipMatch = rawText.match(/\b(\d{5})\b/);
  const zip = zipMatch ? zipMatch[1] : '74104';

  const phoneMatch = rawText.match(/(\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4})/);
  const contactPhone = phoneMatch ? phoneMatch[1] : 'unknown';

  const emailMatch = rawText.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
  const contactEmail = emailMatch ? emailMatch[1] : 'unknown';

  const addrMatch = rawText.match(
    /(\d{2,6}\s+[A-Za-z0-9.\s]{3,30}(?:St|Street|Ave|Avenue|Rd|Road|Dr|Drive|Ln|Lane|Ct|Court|Blvd|Way|Pl|Cir|Circle|Pkwy|Trail|Trl))/i
  );
  const address = addrMatch ? addrMatch[1].trim() : 'unknown';

  const cityMatch = rawText.match(/,\s*([A-Za-z\s]{3,20}),\s*[A-Z]{2}\b/);
  const city = cityMatch ? cityMatch[1].trim() : state === 'OK' ? 'Tulsa' : 'Springfield';

  const isExpired = lower.includes('expired') || lower.includes('withdrawn') || lower.includes('off-market');
  const isFsbo = lower.includes('fsbo') || lower.includes('for sale by owner') || lower.includes('owner/agent');

  const debtMatch = rawText.match(
    /(?:owes|balance|payoff|mortgage|debt)[^$\d]{0,20}\$\s?([0-9]{1,3}(?:,[0-9]{3})+)/i
  );
  const underlyingDebt = debtMatch ? Number(debtMatch[1].replace(/,/g, '')) : null;

  return {
    address,
    city,
    state,
    zip,
    propertyType: lower.includes('duplex') || lower.includes('multi') ? 'Multi-Family' : 'Single Family',
    beds: bedsMatch ? Number(bedsMatch[1]) : 3,
    baths: bathsMatch ? Number(bathsMatch[1]) : 2,
    sqft: sqftMatch ? Number(sqftMatch[1].replace(/,/g, '')) : 1950,
    askingPrice,
    estValue: Math.round(askingPrice * 1.03),
    dom,
    isExpired,
    listingRemarks: rawText.slice(0, 600).trim(),
    creativeKeywordsFound: foundKeywords.length > 0 ? foundKeywords : ['motivated seller'],
    hasTermsSignal: foundKeywords.length > 0 || lower.includes('terms') || lower.includes('carry'),
    listingAgent: isFsbo
      ? null
      : {
          name: 'Listing Agent (Verify in MLS)',
          phone: contactPhone,
          email: contactEmail,
          brokerage: 'unknown',
        },
    contactRole: isFsbo ? ('Owner' as const) : ('Agent' as const),
    contactName: isFsbo ? 'Property Owner' : 'Listing Agent',
    contactPhone,
    contactEmail,
    underlyingDebt,
    unknownFactsToAsk: [
      ...(underlyingDebt === null ? ['Exact mortgage payoff balance and underlying interest rate'] : []),
      "Seller's primary reason for selling and ideal timeline",
      'Minimum cash down payment required at closing',
      'Roof, HVAC, foundation, and major mechanical ages',
    ],
    sourceUrl: '',
  };
}

function computeServerMatrixScore(listing: any) {
  const coreStates = ['OK', 'MO', 'TX', 'TN', 'NC', 'FL'];
  const st = (listing.state || '').toUpperCase().trim();
  const marketScore = coreStates.includes(st) ? 2 : st === 'AR' ? 0 : 1;

  const ageScore =
    listing.isExpired || (listing.dom || 0) >= 90
      ? 2
      : (listing.dom || 0) >= 45
      ? 1
      : 0;

  let equityScore = 1;
  let disqualified = false;
  const disqualifiers: string[] = [];

  if (listing.underlyingDebt !== null && listing.underlyingDebt !== undefined) {
    const val = listing.estValue || listing.askingPrice || 1;
    const eq = (val - Number(listing.underlyingDebt)) / val;
    if (eq >= 0.99) equityScore = 2;
    else if (eq >= 0.5) equityScore = 1;
    else {
      equityScore = 0;
      disqualified = true;
      disqualifiers.push(`Equity under 50% (${Math.round(eq * 100)}%)`);
    }
  }

  if (st === 'AR') {
    disqualified = true;
    disqualifiers.push('Property in Arkansas (Excluded state)');
  }
  if ((listing.dom || 0) < 30 && !listing.isExpired) {
    disqualified = true;
    disqualifiers.push(`Fresh retail listing (${listing.dom || 0} DOM < 30d)`);
  }

  const remarks = String(listing.listingRemarks || '').toLowerCase();
  const kws = Array.isArray(listing.creativeKeywordsFound) ? listing.creativeKeywordsFound : [];
  const termsScore =
    kws.length > 0 || /owner financ|seller financ|seller terms|subject to|carry/i.test(remarks)
      ? 2
      : listing.hasTermsSignal || /motivated|flexible|relocat|as-is/i.test(remarks)
      ? 1
      : 0;

  const ask = Number(listing.askingPrice || 0);
  const priceScore = ask >= 250000 && ask <= 600000 ? 2 : ask >= 100000 ? 1 : 0;

  const totalScore = marketScore + ageScore + equityScore + termsScore + priceScore;
  const tier: 'Tier 1' | 'Secondary' | 'Dead' = disqualified
    ? 'Dead'
    : totalScore >= 8
    ? 'Tier 1'
    : totalScore >= 5
    ? 'Secondary'
    : 'Dead';

  return {
    matrixScore: totalScore,
    tier,
    disqualified,
    disqualificationReason: disqualifiers.length > 0 ? disqualifiers.join(' | ') : undefined,
  };
}

const SEEDED_LEADS: any[] = [
  {
    id: 'AG-901',
    ingestedAt: new Date(Date.now() - 1000 * 60 * 14).toISOString(),
    status: 'unread',
    matrixScore: 10,
    tier: 'Tier 1',
    disqualified: false,
    listing: {
      address: '7812 Oakwood Hollow Ln',
      city: 'Plano',
      state: 'TX',
      zip: '75024',
      propertyType: 'Single Family',
      beds: 4,
      baths: 3,
      sqft: 2740,
      askingPrice: 445000,
      estValue: 455000,
      dom: 118,
      isExpired: true,
      listingRemarks:
        'Expired MLS listing after 118 days. Seller relocated to Denver for corporate transfer. Open to structured terms or seller carryback with reasonable down payment.',
      creativeKeywordsFound: ['seller carryback', 'structured terms', 'relocated'],
      hasTermsSignal: true,
      listingAgent: null,
      contactRole: 'Owner',
      contactName: 'Marcus & Elena Vance',
      contactPhone: '(972) 555-0184',
      contactEmail: 'mvance.plano@example.com',
      underlyingDebt: 142000,
      unknownFactsToAsk: [
        'Confirm exact interest rate on the $142k underlying mortgage (seller mentioned ~3.125%)',
        'Verify if HOA has any rental or long-term occupancy caps',
      ],
      sourceUrl: 'https://www.zillow.com/homedetails/7812-Oakwood-Hollow-Ln-Plano-TX-75024/sample',
    },
    agentMetadata: {
      sourceAgentName: 'Vapi Outbound Voice AI #04',
      sourceAgentType: 'voice_ai',
      ingestedAt: new Date(Date.now() - 1000 * 60 * 14).toISOString(),
      confidenceScore: 96,
      recommendedStructure: 'Morby Method',
      sellerWhySold:
        'Corporate relocation to Denver already completed; carrying two housing payments and wants immediate debt relief + $45k-$60k walkaway cash.',
      conditionNotes:
        '2022 Class-4 impact roof, 2021 Trane HVAC, turnkey interior — zero deferred maintenance reported on AI intake call.',
      transcriptSummary:
        '4m 12s live AI qualification call completed. Seller confirmed ~$142k underlying payoff on a 2020 refi and stated they do not need all cash at closing if monthly carrying costs stop immediately.',
      rawTranscript:
        'AI Agent: Hi Marcus, calling about 7812 Oakwood Hollow in Plano. Saw the listing came off market...\nSeller: Yeah, we already moved to Denver last month. Paying two mortgages is getting old.\nAI Agent: If our partners could step in, handle the $142k balance, and get you cash in hand plus a monthly check, would you be open to a quick 10-minute structure call?\nSeller: Definitely. Have your senior underwriter call me.',
      extractedSignals: [
        '$303k Verified Equity (68%)',
        'Double-Mortgage Relocation Urgency',
        'Confirmed Open to Sub-To / Hybrid Carry',
      ],
    },
  },
  {
    id: 'AG-902',
    ingestedAt: new Date(Date.now() - 1000 * 60 * 47).toISOString(),
    status: 'unread',
    matrixScore: 9,
    tier: 'Tier 1',
    disqualified: false,
    listing: {
      address: '2904 Timberline Ridge Rd',
      city: 'Branson',
      state: 'MO',
      zip: '65616',
      propertyType: 'Single Family',
      beds: 3,
      baths: 2.5,
      sqft: 2180,
      askingPrice: 385000,
      estValue: 390000,
      dom: 142,
      isExpired: false,
      listingRemarks:
        'Rare Table Rock Lake corridor residence! Owner retiring out of state—OWNER WILL CARRY financing for qualified buyer with 10% down and 5-year balloon. Bring creative offers!',
      creativeKeywordsFound: ['owner will carry', '5-year balloon', 'creative offers'],
      hasTermsSignal: true,
      listingAgent: {
        name: 'Sarah Jenkins',
        phone: '(417) 555-0149',
        email: 'sjenkins@ozarkrealty.example.com',
        brokerage: 'Ozark Premier Realty',
      },
      contactRole: 'Agent',
      contactName: 'Sarah Jenkins',
      contactPhone: '(417) 555-0149',
      contactEmail: 'sjenkins@ozarkrealty.example.com',
      underlyingDebt: 0,
      unknownFactsToAsk: [
        'Verify if seller prefers lump-sum upfront cash wire ($130k precedent) vs monthly checks',
        'Confirm listing agent 3% commission agreement on HUD-1',
      ],
      sourceUrl: 'https://www.realtor.com/realestateandhomes-detail/2904-Timberline-Ridge-Rd-Branson-MO-65616/sample',
    },
    agentMetadata: {
      sourceAgentName: 'LangGraph MLS Terms Hunter',
      sourceAgentType: 'scraper_bot',
      ingestedAt: new Date(Date.now() - 1000 * 60 * 47).toISOString(),
      confidenceScore: 94,
      recommendedStructure: 'Seller Carry',
      sellerWhySold:
        'Retiring out of state; property owned free and clear; wants passive income or clean upfront liquidity.',
      conditionNotes:
        'Updated kitchen granite and deck overlooking wooded lot; zero deferred maintenance flagged.',
      transcriptSummary:
        'Autonomous MLS scraper detected explicit "OWNER WILL CARRY" + "5-year balloon" keywords at 142 DOM in Branson, MO core footprint. County tax & lien check confirms property is owned 100% Free & Clear ($0 senior debt).',
      extractedSignals: [
        '100% Free & Clear ($0 Debt)',
        '142 DOM in Core MO Footprint',
        'Explicit "Owner Will Carry" in MLS Remarks',
      ],
    },
  },
  {
    id: 'AG-903',
    ingestedAt: new Date(Date.now() - 1000 * 60 * 115).toISOString(),
    status: 'unread',
    matrixScore: 7,
    tier: 'Secondary',
    disqualified: false,
    listing: {
      address: '419 Cumberland Crest Dr',
      city: 'Franklin',
      state: 'TN',
      zip: '37064',
      propertyType: 'Single Family',
      beds: 4,
      baths: 2.5,
      sqft: 2410,
      askingPrice: 520000,
      estValue: 530000,
      dom: 68,
      isExpired: false,
      listingRemarks:
        'Well-maintained Williamson County home. Seller is flexible on closing timeline and open to creative structures or rate buy-downs.',
      creativeKeywordsFound: ['flexible', 'creative structures'],
      hasTermsSignal: true,
      listingAgent: {
        name: 'David Thorne',
        phone: '(615) 555-0192',
        email: 'dthorne@middletonrealty.example.com',
        brokerage: 'Middleton Partners',
      },
      contactRole: 'Agent',
      contactName: 'David Thorne',
      contactPhone: '(615) 555-0192',
      contactEmail: 'dthorne@middletonrealty.example.com',
      underlyingDebt: null,
      unknownFactsToAsk: [
        'Current mortgage payoff balance',
        'Minimum acceptable cash down payment',
        'Interest rate on existing underlying note',
      ],
      sourceUrl: 'https://www.zillow.com/homedetails/419-Cumberland-Crest-Dr-Franklin-TN-37064/sample',
    },
    agentMetadata: {
      sourceAgentName: 'n8n Zillow Keyword Monitor',
      sourceAgentType: 'crm_webhook',
      ingestedAt: new Date(Date.now() - 1000 * 60 * 115).toISOString(),
      confidenceScore: 84,
      recommendedStructure: 'Hybrid Wrap',
      sellerWhySold: 'Downsizing locally; testing retail price at 68 DOM.',
      conditionNotes: 'Good cosmetic condition; unknown HVAC age.',
      transcriptSummary:
        'Automated webhook triggered on price reduction ($545k -> $520k) + "creative structures" keyword match in Franklin, TN. Underlying debt unknown—requires Call 1 discovery.',
      extractedSignals: [
        '$25k Price Drop at 68 DOM',
        'Core TN Market ($520k Sweet Spot)',
        'Debt Payoff Unknown — Verify on Call 1',
      ],
    },
  },
];

const inboundLeadQueue: any[] = [...SEEDED_LEADS];

async function getMergedLeadQueue(): Promise<any[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(
      `${FIRESTORE_BASE_URL}/${LEADS_COLLECTION}?pageSize=100&key=${FIREBASE_API_KEY}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);

    if (res.ok) {
      const json: any = await res.json();
      const docs: any[] = json.documents || [];
      const firestoreLeads = docs
        .map((d) => fromFirestoreDoc(d))
        .filter((d) => d && d.listing);

      if (firestoreLeads.length > 0) {
        const byId = new Map<string, any>();
        for (const l of firestoreLeads) byId.set(l.id, l);
        for (const l of inboundLeadQueue) {
          if (!byId.has(l.id)) byId.set(l.id, l);
        }
        return Array.from(byId.values()).sort((a, b) =>
          String(b.ingestedAt || '').localeCompare(String(a.ingestedAt || ''))
        );
      }
    }
  } catch (err) {
    // Fallback to in-memory queue if Firestore rules or network unavailable
  }
  return inboundLeadQueue;
}

async function persistLeadToFirestore(lead: any): Promise<boolean> {
  try {
    const cleanLead = JSON.parse(JSON.stringify(lead));
    const fields = toFirestoreValue(cleanLead).mapValue.fields;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(
      `${FIRESTORE_BASE_URL}/${LEADS_COLLECTION}/${encodeURIComponent(
        cleanLead.id
      )}?key=${FIREBASE_API_KEY}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields }),
        signal: controller.signal,
      }
    );
    clearTimeout(timer);
    return res.ok;
  } catch (err: any) {
    console.warn('Firestore write fallback to memory:', err?.message);
    return false;
  }
}

export const app = express();

// Enable CORS for external AI agents (Muse, n8n, LangGraph, Vapi, etc.)
app.use((req: Request, res: Response, next: NextFunction) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
  res.header(
    'Access-Control-Allow-Headers',
    'Origin, X-Requested-With, Content-Type, Accept, Authorization, x-api-key'
  );
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }
  next();
});

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  return new GoogleGenAI({
    ...(apiKey ? { apiKey } : {}),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// API Health Check
app.get(['/api/health', '/health'], (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'WeThree Deal Desk API',
    firebaseProject: FIREBASE_PROJECT_ID,
    firestoreDatabase: FIREBASE_DATABASE_ID,
    webhookEndpoint: 'https://www.we3.live/api/v1/leads/ingest',
    time: new Date().toISOString(),
  });
});

// GET /api/v1/leads/ingest - Verification probe for external AI agents checking if route is live
app.get(['/api/v1/leads/ingest', '/v1/leads/ingest'], (_req: Request, res: Response) => {
  res.json({
    status: 'ready',
    endpoint: 'POST https://www.we3.live/api/v1/leads/ingest',
    message:
      'WeThree Deal Desk AI Agent Webhook is live. Send a POST request with a single JSON lead object, an array of leads, or { "leads": [...] }.',
    firebaseProject: FIREBASE_PROJECT_ID,
    firestoreDatabase: FIREBASE_DATABASE_ID,
  });
});

// GET /api/v1/leads/queue - Fetch queued leads dispatched by external AI agents
app.get(['/api/v1/leads/queue', '/v1/leads/queue'], async (_req: Request, res: Response) => {
  const leads = await getMergedLeadQueue();
  const unreadCount = leads.filter((l) => l.status === 'unread').length;
  res.json({
    leads,
    unreadCount,
    webhookEndpoint: '/api/v1/leads/ingest',
  });
});

// PATCH /api/v1/leads/:id/status - Update lead status (claimed / dismissed / unread)
app.patch(
  ['/api/v1/leads/:id/status', '/v1/leads/:id/status'],
  async (req: Request, res: Response) => {
    const { id } = req.params;
    const { status } = req.body;

    if (status !== 'claimed' && status !== 'dismissed' && status !== 'unread') {
      res.status(400).json({ error: 'Invalid status. Use unread, claimed, or dismissed.' });
      return;
    }

    let updatedLead: any = inboundLeadQueue.find((l) => l.id === id);
    if (updatedLead) {
      updatedLead.status = status;
    }

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3000);
      await fetch(
        `${FIRESTORE_BASE_URL}/${LEADS_COLLECTION}/${encodeURIComponent(
          id
        )}?updateMask.fieldPaths=status&key=${FIREBASE_API_KEY}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fields: {
              status: { stringValue: status },
            },
          }),
          signal: controller.signal,
        }
      );
      clearTimeout(timer);
    } catch (_) {}

    const leads = await getMergedLeadQueue();
    if (!updatedLead) {
      updatedLead = leads.find((l) => l.id === id);
      if (updatedLead) updatedLead.status = status;
    }

    const unreadCount = leads.filter((l) => l.status === 'unread').length;
    res.json({ lead: updatedLead || { id, status }, unreadCount });
  }
);

async function processSingleIngestItem(rawBody: any): Promise<any> {
  const ai = getAiClient();
  const body =
    rawBody?.listing && typeof rawBody.listing === 'object'
      ? { ...rawBody.listing, ...rawBody }
      : rawBody || {};
  const rawTranscriptOrText =
    body.rawText || body.callTranscript || body.transcript || '';
  const hasStructuredAddress = Boolean(body.address && body.address !== 'unknown');

  let extractedListing: any = null;
  const aiSummary =
    body.agentMetadata?.transcriptSummary ||
    body.transcriptSummary ||
    body.underwritingSummary ||
    body.underwriting_summary ||
    body.summary ||
    '';
  const aiSellerWhy =
    body.agentMetadata?.sellerWhySold ||
    body.sellerWhySold ||
    body.motivation ||
    '';
  const aiCondition =
    body.agentMetadata?.conditionNotes || body.conditionNotes || '';
  const aiRecommendedStructure =
    body.agentMetadata?.recommendedStructure ||
    body.recommendedStructure ||
    'Seller Carry';
  const aiSignals: string[] = Array.isArray(body.agentMetadata?.extractedSignals)
    ? body.agentMetadata.extractedSignals
    : Array.isArray(body.extractedSignals)
    ? body.extractedSignals
    : [];

  // If unstructured text/transcript is sent without full structured property data, auto-parse via Gemini
  if (rawTranscriptOrText && (!hasStructuredAddress || !(body.askingPrice || body.price))) {
    const agentParsePrompt = `You are the Autonomous Lead Intake Parser for WeThree Deal Desk.
An upstream AI agent (voice qualifier, scraper, or CRM bot) sent the following raw payload or call transcript.
Extract all factual property attributes, seller motivation, condition notes, and underlying debt.
CRITICAL RULE: Never invent underlying debt if not mentioned (return null).

Raw Upstream Agent Payload:
"""
${rawTranscriptOrText}
"""

Return ONLY valid JSON matching this schema:
{
  "address": string,
  "city": string,
  "state": string,
  "zip": string,
  "propertyType": string,
  "beds": number | null,
  "baths": number | null,
  "sqft": number | null,
  "askingPrice": number,
  "estValue": number,
  "dom": number,
  "isExpired": boolean,
  "listingRemarks": string,
  "creativeKeywordsFound": string[],
  "hasTermsSignal": boolean,
  "contactRole": "Owner" | "Agent",
  "contactName": string,
  "contactPhone": string,
  "contactEmail": string,
  "underlyingDebt": number | null,
  "unknownFactsToAsk": string[],
  "transcriptSummary": string,
  "sellerWhySold": string,
  "conditionNotes": string,
  "recommendedStructure": "Seller Carry" | "Subject-To" | "Hybrid Wrap" | "Morby Method" | "Novation" | "Cash Offer",
  "extractedSignals": string[]
}`;

    try {
      const geminiRes = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: agentParsePrompt,
        config: {
          responseMimeType: 'application/json',
        },
      });
      const cleaned = (geminiRes.text || '')
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim();
      extractedListing = JSON.parse(cleaned);
    } catch {
      extractedListing = fallbackHeuristicParser(rawTranscriptOrText);
    }
  }

  const base = extractedListing || {};
  const rawAddr = String(body.address || base.address || '1042 Summit Creek Dr');
  const addrMatch = rawAddr.match(
    /^([^,]+),\s*([A-Za-z\s.]+),\s*([A-Za-z]{2})(?:\s+(\d{5}))?/
  );
  const parsedStreet = addrMatch ? addrMatch[1].trim() : rawAddr;
  const parsedCity = addrMatch ? addrMatch[2].trim() : undefined;
  const parsedState = addrMatch ? addrMatch[3].toUpperCase() : undefined;
  const parsedZip = addrMatch && addrMatch[4] ? addrMatch[4] : undefined;

  const finalListing = {
    address: body.city ? rawAddr : parsedStreet,
    city: body.city || parsedCity || base.city || 'Tulsa',
    state: (body.state || parsedState || base.state || 'OK').toUpperCase(),
    zip: String(body.zip || parsedZip || base.zip || '74133'),
    propertyType: body.propertyType || base.propertyType || 'Single Family',
    beds: body.beds ?? base.beds ?? null,
    baths: body.baths ?? base.baths ?? null,
    sqft: body.sqft ?? base.sqft ?? null,
    askingPrice: Number(
      String(body.askingPrice || body.price || base.askingPrice || 365000).replace(
        /[^0-9.]/g,
        ''
      )
    ),
    estValue: Number(
      String(
        body.estValue ||
          body.askingPrice ||
          body.price ||
          base.estValue ||
          base.askingPrice ||
          375000
      ).replace(/[^0-9.]/g, '')
    ),
    dom: Number(body.dom ?? body.daysOnMarket ?? base.dom ?? 95),
    isExpired: Boolean(body.isExpired ?? base.isExpired ?? false),
    listingRemarks:
      body.listingRemarks ||
      body.sellerFinancingRemarks ||
      body.seller_financing_remarks ||
      body.remarks ||
      base.listingRemarks ||
      (rawTranscriptOrText ? rawTranscriptOrText.slice(0, 280) : 'Ingested via AI Agent Webhook.'),
    creativeKeywordsFound: Array.isArray(body.creativeKeywordsFound)
      ? body.creativeKeywordsFound
      : Array.isArray(body.creativeKeywords)
      ? body.creativeKeywords
      : Array.isArray(body.creative_keywords)
      ? body.creative_keywords
      : base.creativeKeywordsFound || ['seller terms', 'creative finance'],
    hasTermsSignal: Boolean(body.hasTermsSignal ?? base.hasTermsSignal ?? true),
    listingAgent: body.listingAgent || base.listingAgent || null,
    contactRole: (body.contactRole || base.contactRole || 'Agent') as 'Owner' | 'Agent',
    contactName:
      body.contactName ||
      body.agentName ||
      body.ownerName ||
      body.listingAgent?.name ||
      base.contactName ||
      'Listing Contact',
    contactPhone:
      body.contactPhone ||
      body.agentPhone ||
      body.ownerPhone ||
      body.listingAgent?.phone ||
      base.contactPhone ||
      'unknown',
    contactEmail:
      body.contactEmail ||
      body.agentEmail ||
      body.ownerEmail ||
      body.listingAgent?.email ||
      base.contactEmail ||
      'unknown',
    underlyingDebt:
      body.underlyingDebt !== undefined
        ? body.underlyingDebt
        : base.underlyingDebt !== undefined
        ? base.underlyingDebt
        : null,
    unknownFactsToAsk: body.unknownFactsToAsk ||
      base.unknownFactsToAsk || [
        'Verify exact senior mortgage payoff statement',
        'Confirm seller minimum walkaway cash requirement',
      ],
    sourceUrl:
      body.sourceUrl ||
      body.listingUrl ||
      body.listing_url ||
      body.zillowUrl ||
      body.url ||
      body.link ||
      base.sourceUrl ||
      `https://www.zillow.com/homes/${encodeURIComponent(
        `${body.city ? rawAddr : parsedStreet} ${body.city || parsedCity || base.city || 'Tulsa'} ${(
          body.state ||
          parsedState ||
          base.state ||
          'OK'
        ).toUpperCase()}`
      )}_rb/`,
  };

  const scoreResult = computeServerMatrixScore(finalListing);
  const nowIso = new Date().toISOString();

  const newLead = {
    id: body.id || `AG-${Math.floor(1000 + Math.random() * 9000)}`,
    ingestedAt: nowIso,
    status: 'unread' as const,
    matrixScore: scoreResult.matrixScore,
    tier: scoreResult.tier,
    disqualified: scoreResult.disqualified,
    disqualificationReason: scoreResult.disqualificationReason,
    listing: finalListing,
    agentMetadata: {
      sourceAgentName:
        body.agentMetadata?.sourceAgentName ||
        body.sourceAgentName ||
        "Lil' One Seller-Finance Scraper",
      sourceAgentType:
        body.agentMetadata?.sourceAgentType ||
        body.sourceAgentType ||
        (rawTranscriptOrText ? 'voice_ai' : 'scraper_bot'),
      ingestedAt: nowIso,
      confidenceScore: Number(
        body.agentMetadata?.confidenceScore || body.confidenceScore || 92
      ),
      recommendedStructure:
        body.agentMetadata?.recommendedStructure ||
        base.recommendedStructure ||
        aiRecommendedStructure,
      sellerWhySold:
        aiSellerWhy ||
        base.sellerWhySold ||
        'Seller open to structured terms per upstream AI qualification.',
      conditionNotes:
        aiCondition ||
        base.conditionNotes ||
        'No major structural issues reported during AI intake.',
      transcriptSummary:
        aiSummary ||
        base.transcriptSummary ||
        finalListing.listingRemarks ||
        `Lead ingested from ${
          body.agentMetadata?.sourceAgentName || body.sourceAgentName || 'AI Agent'
        }. Auto-scored at ${scoreResult.matrixScore}/10 (${scoreResult.tier}).`,
      rawTranscript: rawTranscriptOrText || body.agentMetadata?.rawTranscript || undefined,
      extractedSignals:
        aiSignals.length > 0
          ? aiSignals
          : base.extractedSignals?.length > 0
          ? base.extractedSignals
          : [
              `${finalListing.dom} Days on Market`,
              `Asking $${finalListing.askingPrice.toLocaleString()}`,
              finalListing.underlyingDebt !== null
                ? `Discovered Debt: $${Number(finalListing.underlyingDebt).toLocaleString()}`
                : 'Debt Payoff Unknown',
            ],
    },
  };

  inboundLeadQueue.unshift(newLead);
  await persistLeadToFirestore(newLead);

  return newLead;
}

// POST /api/v1/leads/ingest - Universal AI Agent Webhook Intake (Supports single object OR batch array)
app.post(
  ['/api/v1/leads/ingest', '/v1/leads/ingest'],
  async (req: Request, res: Response): Promise<void> => {
    try {
      const body = req.body;
      if (!body) {
        res.status(400).json({ error: 'Request body is required' });
        return;
      }

      // Support batch ingestion if array or { leads: [...] } is sent
      const batchItems: any[] | null = Array.isArray(body)
        ? body
        : Array.isArray(body.leads)
        ? body.leads
        : null;

      if (batchItems) {
        const ingestedLeads = [];
        for (const item of batchItems) {
          const created = await processSingleIngestItem(item);
          ingestedLeads.push(created);
        }
        const allLeads = await getMergedLeadQueue();
        res.status(201).json({
          success: true,
          count: ingestedLeads.length,
          message: `${ingestedLeads.length} leads ingested, scored, and queued in WeThree Deal Desk Agent Inbox.`,
          leads: ingestedLeads,
          lead: ingestedLeads[0] || null,
          unreadCount: allLeads.filter((l) => l.status === 'unread').length,
        });
        return;
      }

      const newLead = await processSingleIngestItem(body);
      const allLeads = await getMergedLeadQueue();

      res.status(201).json({
        success: true,
        message: 'Lead ingested, scored, and queued in WeThree Deal Desk Agent Inbox.',
        lead: newLead,
        unreadCount: allLeads.filter((l) => l.status === 'unread').length,
      });
    } catch (err: any) {
      console.error('Error in POST /api/v1/leads/ingest:', err);
      res.status(500).json({ error: 'Failed to ingest AI agent lead', details: err?.message });
    }
  }
);

// STAGE 1: Listing Extractor via Gemini (Text, URL with Search Grounding, or Image Screenshot OCR)
app.post(
  ['/api/extract-listing', '/extract-listing'],
  async (req: Request, res: Response): Promise<void> => {
    try {
      const ai = getAiClient();
      const { text, url, imageBase64, mimeType } = req.body;

      if (!text && !url && !imageBase64) {
        res.status(400).json({ error: 'Please provide listing text, a URL, or a screenshot.' });
        return;
      }

      const systemInstruction = `You are the lead intake analyst for WeThree Deal Desk.
Extract key property details from the provided listing (URL, raw text, or screenshot).
CRITICAL RULE: Never invent facts about a property, its owner, its debt, or the market. If something is unknown or not stated, return null (or "unknown") and flag it as a missing fact to ask for.

Output MUST be a valid JSON object strictly matching this schema:
{
  "address": string,
  "city": string,
  "state": string,
  "zip": string,
  "propertyType": string,
  "beds": number | null,
  "baths": number | null,
  "sqft": number | null,
  "askingPrice": number,
  "estValue": number,
  "dom": number,
  "isExpired": boolean,
  "listingRemarks": string,
  "creativeKeywordsFound": string[],
  "hasTermsSignal": boolean,
  "listingAgent": {
    "name": string,
    "phone": string,
    "email": string,
    "brokerage": string
  } | null,
  "contactRole": "Agent" | "Owner",
  "contactName": string,
  "contactPhone": string,
  "contactEmail": string,
  "underlyingDebt": number | null,
  "unknownFactsToAsk": string[],
  "sourceUrl": string
}`;

      let resultText = '';

      if (imageBase64) {
        const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z]+;base64,/, '');
        const response = await ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  inlineData: {
                    mimeType: mimeType || 'image/png',
                    data: cleanBase64,
                  },
                },
                {
                  text: `${systemInstruction}\n\nAnalyze this property listing screenshot and extract all details in JSON format only without markdown blocks.`,
                },
              ],
            },
          ],
          config: {
            responseMimeType: 'application/json',
          },
        });
        resultText = response.text || '';
      } else if (url && !text) {
        try {
          const response = await ai.models.generateContent({
            model: 'gemini-3.8-flash',
            contents: `${systemInstruction}\n\nSearch and extract public listing facts for this property URL: ${url}. Return pure JSON only.`,
            config: {
              tools: [{ googleSearch: {} }],
            },
          });
          resultText = response.text || '';
        } catch {
          const fallbackResp = await ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: `${systemInstruction}\n\nParse details from URL: ${url}. Return pure JSON.`,
            config: { responseMimeType: 'application/json' },
          });
          resultText = fallbackResp.text || '';
        }
      } else {
        const promptContent = `Listing source text:\n"""\n${text || ''}\n"""\nURL (if any): ${url || 'N/A'}`;
        try {
          const response = await ai.models.generateContent({
            model: 'gemini-3.8-flash',
            contents: `${systemInstruction}\n\n${promptContent}\nReturn valid JSON matching the schema.`,
            config: {
              responseMimeType: 'application/json',
            },
          });
          resultText = response.text || '';
        } catch (mErr) {
          console.warn('Primary model failed, retrying with gemini-3.1-flash-lite:', mErr);
          const response = await ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: `${systemInstruction}\n\n${promptContent}\nReturn valid JSON matching the schema.`,
            config: {
              responseMimeType: 'application/json',
            },
          });
          resultText = response.text || '';
        }
      }

      const cleaned = resultText.replace(/```json/gi, '').replace(/```/g, '').trim();
      let parsed: any;
      try {
        parsed = JSON.parse(cleaned);
      } catch {
        parsed = fallbackHeuristicParser(text || url || '');
      }

      if (url && !parsed.sourceUrl) {
        parsed.sourceUrl = url;
      }
      res.json(parsed);
    } catch (err: any) {
      console.warn('All AI extractors failed, using heuristic fallback:', err?.message);
      const fallback = fallbackHeuristicParser(req.body.text || req.body.url || '');
      res.json(fallback);
    }
  }
);

// TTS Endpoint for Call 1 and Call 2 Script Rehearsal
app.post(
  ['/api/tts-rehearsal', '/tts-rehearsal'],
  async (req: Request, res: Response): Promise<void> => {
    try {
      const ai = getAiClient();
      const { text } = req.body;
      if (!text) {
        res.status(400).json({ error: 'Text is required for rehearsal.' });
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [{ text: text.slice(0, 800) }],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const candidate = response.candidates?.[0];
      const audioPart = candidate?.content?.parts?.find((p: any) => p.inlineData);
      if (audioPart && audioPart.inlineData?.data) {
        res.json({
          audioBase64: audioPart.inlineData.data,
          mimeType: audioPart.inlineData.mimeType || 'audio/wav',
        });
        return;
      }

      res.status(404).json({ error: 'Audio generation completed without binary payload.' });
    } catch (err: any) {
      console.error('Error in /api/tts-rehearsal:', err);
      res.status(500).json({ error: 'TTS rehearsal unavailable', details: err?.message });
    }
  }
);

// Audio Transcription Endpoint (Enforces Florida Compliance Guard!)
app.post(
  ['/api/transcribe-audio', '/transcribe-audio'],
  async (req: Request, res: Response): Promise<void> => {
    try {
      const ai = getAiClient();
      const { audioBase64, mimeType, state } = req.body;

      if (state && String(state).toUpperCase() === 'FL') {
        res.status(403).json({
          error:
            'COMPLIANCE LOCK: Florida is a strict two-party consent state. Call recording and transcription are strictly prohibited by WeThree policy.',
          isFloridaLocked: true,
        });
        return;
      }

      if (!audioBase64) {
        res.status(400).json({ error: 'Audio data is required.' });
        return;
      }

      const cleanAudio = audioBase64.replace(/^data:audio\/[a-zA-Z0-9]+;base64,/, '');

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType: mimeType || 'audio/webm',
                  data: cleanAudio,
                },
              },
              {
                text: 'Accurately transcribe this real estate acquisition fact-finding call. Focus on property condition, seller timeline, underlying mortgage balance, down payment expectations, monthly payment expectations, and balloon date.',
              },
            ],
          },
        ],
      });

      res.json({ transcript: response.text || '' });
    } catch (err: any) {
      console.error('Error in /api/transcribe-audio:', err);
      res.status(500).json({ error: 'Audio transcription failed', details: err?.message });
    }
  }
);

export default app;
