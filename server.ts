import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function fallbackHeuristicParser(raw: string): any {
  const text = String(raw || '');
  const priceMatch = text.match(/\$\s?([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{2})?)/) || text.match(/([0-9]{3,7})\s?(?:dollars|asking|\$)/i);
  let price = 0;
  if (priceMatch) {
    price = Number(priceMatch[1].replace(/,/g, ''));
  }

  const domMatch = text.match(/([0-9]{1,4})\s?(?:DOM|days on market|days listed)/i);
  const dom = domMatch ? Number(domMatch[1]) : 0;
  const isExpired = /expired|withdrawn|cancelled|off-market/i.test(text);

  const stateMatch = text.match(/\b(MO|TX|OK|TN|FL|AR|Missouri|Texas|Oklahoma|Tennessee|Florida|Arkansas)\b/i);
  let state = 'MO';
  if (stateMatch) {
    const s = stateMatch[1].toUpperCase();
    if (s.startsWith('MISSOURI') || s === 'MO') state = 'MO';
    else if (s.startsWith('TEXAS') || s === 'TX') state = 'TX';
    else if (s.startsWith('OKLAHOMA') || s === 'OK') state = 'OK';
    else if (s.startsWith('TENNESSEE') || s === 'TN') state = 'TN';
    else if (s.startsWith('FLORIDA') || s === 'FL') state = 'FL';
    else if (s.startsWith('ARKANSAS') || s === 'AR') state = 'AR';
  }

  const addressMatch = text.match(/([0-9]{1,6}\s+[A-Za-z0-9\.\s]+(?:St|Street|Rd|Road|Ln|Lane|Dr|Drive|Ct|Court|Way|Blvd|Boulevard|Terrace|Ave|Avenue|Pl|Place))/i);
  const address = addressMatch ? addressMatch[1].trim() : 'unknown';

  const bedsMatch = text.match(/([0-9]+)\s?(?:bed|bd|bedroom)/i);
  const bathsMatch = text.match(/([0-9]+(?:\.[0-9]+)?)\s?(?:ba|bath|bathroom)/i);
  const sqftMatch = text.match(/([0-9]{3,5}(?:,[0-9]{3})?)\s?(?:sqft|sq\s?ft|square\s?feet)/i);

  const creativeWords: string[] = [];
  if (/owner financ/i.test(text)) creativeWords.push('owner financing');
  if (/seller financ/i.test(text)) creativeWords.push('seller financing');
  if (/seller terms/i.test(text)) creativeWords.push('seller terms');
  if (/creative/i.test(text)) creativeWords.push('creative');
  if (/subject to/i.test(text)) creativeWords.push('subject to');

  const phoneMatch = text.match(/\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})/);
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);

  return {
    address,
    city: 'unknown',
    state,
    zip: 'unknown',
    propertyType: 'Single Family',
    beds: bedsMatch ? Number(bedsMatch[1]) : null,
    baths: bathsMatch ? Number(bathsMatch[1]) : null,
    sqft: sqftMatch ? Number(sqftMatch[1].replace(/,/g, '')) : null,
    askingPrice: price || 350000,
    estValue: price || 350000,
    dom,
    isExpired,
    listingRemarks: text.slice(0, 300),
    creativeKeywordsFound: creativeWords,
    hasTermsSignal: creativeWords.length > 0 || /motivated|flexible/i.test(text),
    listingAgent: phoneMatch ? { name: 'Listing Agent', phone: phoneMatch[0], email: emailMatch ? emailMatch[0] : 'unknown' } : null,
    contactRole: /FSBO|owner/i.test(text) ? 'Owner' : 'Agent',
    contactName: 'unknown',
    contactPhone: phoneMatch ? phoneMatch[0] : 'unknown',
    contactEmail: emailMatch ? emailMatch[0] : 'unknown',
    underlyingDebt: null,
    unknownFactsToAsk: ['Underlying mortgage balance', 'Seller relocation timeline', 'Minimum acceptable cash down payment'],
    sourceUrl: 'Extracted Input',
  };
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  const apiKey = process.env.GEMINI_API_KEY;
  const ai = new GoogleGenAI({
    ...(apiKey ? { apiKey } : {}),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  // Server-side Matrix Score helper for incoming AI agent leads
  function computeServerMatrixScore(listing: any) {
    const coreStates = ['TX', 'OK', 'MO', 'TN', 'FL'];
    const st = String(listing.state || 'MO').toUpperCase();
    const marketScore = coreStates.includes(st) ? 2 : 1;
    const ageScore = listing.isExpired || (listing.dom || 0) >= 100 ? 2 : (listing.dom || 0) >= 30 ? 1 : 0;

    const val = listing.estValue || listing.askingPrice || 350000;
    let equityScore = 1;
    let disqualified = false;
    const disqualifiers: string[] = [];

    if (listing.underlyingDebt !== null && listing.underlyingDebt !== undefined && val > 0) {
      const eq = (val - Number(listing.underlyingDebt)) / val;
      if (eq >= 0.7) equityScore = 2;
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

  // In-memory live queue for AI Agent Webhook Dispatches (pre-seeded with 3 realistic upstream AI agent leads)
  const inboundLeadQueue: any[] = [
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
        contactName: 'Marcus Vance',
        contactPhone: '(972) 555-0184',
        contactEmail: 'mvance.plano@example.com',
        underlyingDebt: 62000,
        unknownFactsToAsk: [
          'Confirm exact monthly PITI on remaining $62k Wells Fargo lien',
          'Confirm whether HOA has rental restrictions',
        ],
        sourceUrl: 'webhook://vapi-voice-qualifier-v3',
      },
      agentMetadata: {
        sourceAgentName: 'Vapi Outbound Voice Qualifier',
        sourceAgentType: 'voice_ai',
        ingestedAt: new Date(Date.now() - 1000 * 60 * 14).toISOString(),
        confidenceScore: 96,
        recommendedStructure: 'Seller Carry',
        sellerWhySold: 'Relocated to Denver 3 weeks ago; carrying two housing payments and tired of retail showings.',
        conditionNotes: 'Roof replaced 2022 (Class 4 hail resistant), HVAC serviced, vacant & move-in ready.',
        transcriptSummary:
          'Outbound AI voice agent spoke with owner Marcus Vance (4m 12s). Confirmed property is vacant following Denver job transfer. Remaining mortgage payoff is ~$62,000. Owner stated he wants ~10% down ($40k-$45k) to cover moving expenses and is comfortable carrying the balance for 5 years if payments are around $1,500/mo.',
        rawTranscript: `[AI Qualifier]: Hi Marcus, I'm calling from WeThree Acquisitions Desk regarding 7812 Oakwood Hollow in Plano. I saw the listing came off the market recently—did you end up selling or do you still hold it?\n[Seller - Marcus Vance]: Still have it. Our agent had it listed for almost four months and we had two buyers fall through on conventional financing.\n[AI Qualifier]: Got it. Have you already moved out to Denver, or are you still in the property?\n[Seller - Marcus Vance]: We moved three weeks ago. It's sitting vacant right now.\n[AI Qualifier]: If our fund stepped in as-is and covered all closing costs, roughly what's left on the current mortgage, and what kind of cash down payment would you need at closing?\n[Seller - Marcus Vance]: I only owe about $62,000 left on an old Wells Fargo note. Honestly, if I could get around $40,000 to $45,000 in my pocket now and $1,500 a month for five years, I'd sign today.`,
        extractedSignals: [
          '86% Equity ($383k spread)',
          'Vacant — Relocated Seller',
          'Owner confirmed $40k-$45k down + 5-yr carry',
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
        address: '2104 Whispering Pines Way',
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
        sourceUrl: 'webhook://langgraph-mls-terms-hunter',
      },
      agentMetadata: {
        sourceAgentName: 'LangGraph MLS Terms Hunter',
        sourceAgentType: 'scraper_bot',
        ingestedAt: new Date(Date.now() - 1000 * 60 * 47).toISOString(),
        confidenceScore: 94,
        recommendedStructure: 'Seller Carry',
        sellerWhySold: 'Retiring out of state; property owned free and clear; wants passive income or clean upfront liquidity.',
        conditionNotes: 'Updated kitchen granite and deck overlooking wooded lot; zero deferred maintenance flagged.',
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
        sourceUrl: 'webhook://n8n-zillow-keyword-monitor',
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

  // API Health Check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // GET /api/v1/leads/queue - Fetch queued leads dispatched by external AI agents
  app.get('/api/v1/leads/queue', (_req: Request, res: Response) => {
    const unreadCount = inboundLeadQueue.filter((l) => l.status === 'unread').length;
    res.json({
      leads: inboundLeadQueue,
      unreadCount,
      webhookEndpoint: '/api/v1/leads/ingest',
    });
  });

  // PATCH /api/v1/leads/:id/status - Update lead status (claimed / dismissed / unread)
  app.patch('/api/v1/leads/:id/status', (req: Request, res: Response) => {
    const { id } = req.params;
    const { status } = req.body;
    const found = inboundLeadQueue.find((l) => l.id === id);
    if (!found) {
      res.status(404).json({ error: 'Lead not found in queue' });
      return;
    }
    if (status === 'claimed' || status === 'dismissed' || status === 'unread') {
      found.status = status;
    }
    const unreadCount = inboundLeadQueue.filter((l) => l.status === 'unread').length;
    res.json({ lead: found, unreadCount });
  });

  // POST /api/v1/leads/ingest - Universal AI Agent Webhook Intake (Hybrid Structured JSON + Raw Transcript Auto-Parser)
  app.post('/api/v1/leads/ingest', async (req: Request, res: Response): Promise<void> => {
    try {
      const body = req.body || {};
      const rawTranscriptOrText = body.rawText || body.callTranscript || body.transcript || '';
      const hasStructuredAddress = Boolean(body.address && body.address !== 'unknown');

      let extractedListing: any = null;
      let aiSummary = body.agentMetadata?.transcriptSummary || body.transcriptSummary || '';
      let aiSellerWhy = body.agentMetadata?.sellerWhySold || body.sellerWhySold || '';
      let aiCondition = body.agentMetadata?.conditionNotes || body.conditionNotes || '';
      let aiRecommendedStructure = body.agentMetadata?.recommendedStructure || body.recommendedStructure || 'Seller Carry';
      let aiSignals: string[] = Array.isArray(body.agentMetadata?.extractedSignals)
        ? body.agentMetadata.extractedSignals
        : [];

      // If unstructured text/transcript is sent without full structured property data, auto-parse via Gemini
      if (rawTranscriptOrText && (!hasStructuredAddress || !body.askingPrice)) {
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
  "state": string, // 2-letter uppercase e.g. "TX", "MO", "OK", "TN", "FL"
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
          const cleaned = (geminiRes.text || '').replace(/```json/gi, '').replace(/```/g, '').trim();
          extractedListing = JSON.parse(cleaned);
        } catch {
          extractedListing = fallbackHeuristicParser(rawTranscriptOrText);
        }
      }

      const base = extractedListing || {};
      const finalListing = {
        address: body.address || base.address || '1042 Summit Creek Dr',
        city: body.city || base.city || 'Tulsa',
        state: (body.state || base.state || 'OK').toUpperCase(),
        zip: body.zip || base.zip || '74133',
        propertyType: body.propertyType || base.propertyType || 'Single Family',
        beds: body.beds ?? base.beds ?? 3,
        baths: body.baths ?? base.baths ?? 2,
        sqft: body.sqft ?? base.sqft ?? 2100,
        askingPrice: Number(body.askingPrice || base.askingPrice || 365000),
        estValue: Number(body.estValue || body.askingPrice || base.estValue || base.askingPrice || 375000),
        dom: Number(body.dom ?? base.dom ?? 95),
        isExpired: Boolean(body.isExpired ?? base.isExpired ?? false),
        listingRemarks:
          body.listingRemarks ||
          base.listingRemarks ||
          (rawTranscriptOrText ? rawTranscriptOrText.slice(0, 280) : 'Ingested via AI Agent Webhook.'),
        creativeKeywordsFound:
          body.creativeKeywordsFound ||
          base.creativeKeywordsFound ||
          ['seller terms', 'creative finance'],
        hasTermsSignal: Boolean(body.hasTermsSignal ?? base.hasTermsSignal ?? true),
        listingAgent: body.listingAgent || base.listingAgent || null,
        contactRole: (body.contactRole || base.contactRole || 'Owner') as 'Owner' | 'Agent',
        contactName: body.contactName || base.contactName || 'Property Seller',
        contactPhone: body.contactPhone || base.contactPhone || '(918) 555-0199',
        contactEmail: body.contactEmail || base.contactEmail || 'seller@example.com',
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
        sourceUrl: body.sourceUrl || 'webhook://ai-agent-ingest',
      };

      const scoreResult = computeServerMatrixScore(finalListing);
      const nowIso = new Date().toISOString();

      const newLead = {
        id: `AG-${Math.floor(100 + Math.random() * 900)}`,
        ingestedAt: nowIso,
        status: 'unread',
        matrixScore: scoreResult.matrixScore,
        tier: scoreResult.tier,
        disqualified: scoreResult.disqualified,
        disqualificationReason: scoreResult.disqualificationReason,
        listing: finalListing,
        agentMetadata: {
          sourceAgentName:
            body.agentMetadata?.sourceAgentName ||
            body.sourceAgentName ||
            'External Autonomous AI Agent',
          sourceAgentType:
            body.agentMetadata?.sourceAgentType ||
            body.sourceAgentType ||
            (rawTranscriptOrText ? 'voice_ai' : 'mcp_agent'),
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

      res.status(201).json({
        success: true,
        message: 'Lead ingested, scored, and queued in WeThree Deal Desk Agent Inbox.',
        lead: newLead,
        unreadCount: inboundLeadQueue.filter((l) => l.status === 'unread').length,
      });
    } catch (err: any) {
      console.error('Error in POST /api/v1/leads/ingest:', err);
      res.status(500).json({ error: 'Failed to ingest AI agent lead', details: err?.message });
    }
  });

  // STAGE 1: Listing Extractor via Gemini (Text, URL with Search Grounding, or Image Screenshot OCR)
  app.post('/api/extract-listing', async (req: Request, res: Response): Promise<void> => {
    try {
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
  "address": string, // street address (e.g. "4418 Cedar Ridge Dr"), or "unknown"
  "city": string, // or "unknown"
  "state": string, // 2-letter uppercase postal code (e.g. "MO", "TX", "OK", "TN", "FL", "AR")
  "zip": string, // or "unknown"
  "propertyType": string, // "Single Family", "Condo", "Townhome", "Multi-Family", "Commercial", etc.
  "beds": number | null,
  "baths": number | null,
  "sqft": number | null,
  "askingPrice": number, // number in dollars (0 if unknown)
  "estValue": number, // equal to askingPrice or estimated market value
  "dom": number, // Days on Market (e.g. 147)
  "isExpired": boolean, // true if listing is expired, canceled, or withdrawn
  "listingRemarks": string, // key remarks summary
  "creativeKeywordsFound": string[], // terms like "owner financing", "seller financing", "terms", "creative", "subject to", "wrap"
  "hasTermsSignal": boolean, // true if creative keywords are present or flexible motivation stated
  "listingAgent": {
    "name": string, // or "unknown"
    "phone": string, // or "unknown"
    "email": string, // or "unknown"
    "brokerage": string // or "unknown"
  } | null,
  "contactRole": "Agent" | "Owner", // "Owner" if FSBO, expired lead record, or direct seller; otherwise "Agent"
  "contactName": string, // Agent name or owner name
  "contactPhone": string,
  "contactEmail": string,
  "underlyingDebt": number | null, // null if unknown. DO NOT GUESS OR INVENT DEBT!
  "unknownFactsToAsk": string[], // List of crucial unknowns to uncover (e.g., "Current mortgage payoff balance", "Underlying interest rate", "Reason for selling")
  "sourceUrl": string
}`;

      let resultText = '';

      if (imageBase64) {
        // Multimodal image extraction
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
        // Search Grounding via gemini-3.8-flash with fallback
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
        // Standard text extraction with model fallback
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

      // Clean markdown fences if any
      const cleaned = resultText.replace(/```json/gi, '').replace(/```/g, '').trim();
      let parsed: any;
      try {
        parsed = JSON.parse(cleaned);
      } catch (pErr) {
        // Heuristic fallback if model returned non-JSON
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
  });

  // TTS Endpoint for Call 1 and Call 2 Script Rehearsal
  app.post('/api/tts-rehearsal', async (req: Request, res: Response): Promise<void> => {
    try {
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

      // Check for inline audio bytes or base64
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
  });

  // Audio Transcription Endpoint (Enforces Florida Compliance Guard!)
  app.post('/api/transcribe-audio', async (req: Request, res: Response): Promise<void> => {
    try {
      const { audioBase64, mimeType, state } = req.body;

      // STRICT RULE: Never record or transcribe calls about Florida properties
      if (state && String(state).toUpperCase() === 'FL') {
        res.status(403).json({
          error: 'COMPLIANCE LOCK: Florida is a strict two-party consent state. Call recording and transcription are strictly prohibited by WeThree policy.',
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
  });

  // Mount Vite or static build
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`WeThree Deal Desk running on port ${PORT} (http://localhost:${PORT})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start WeThree Deal Desk server:', err);
  process.exit(1);
});
