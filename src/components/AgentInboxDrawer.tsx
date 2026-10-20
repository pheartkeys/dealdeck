import React, { useState } from 'react';
import { InboundAgentLead } from '../types/deal';
import {
  Bot,
  X,
  Play,
  Copy,
  Check,
  Terminal,
  PhoneCall,
  ArrowUpRight,
  RefreshCw,
  FileJson,
  MessageSquareText,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Trash2,
} from 'lucide-react';

interface AgentInboxDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  leads: InboundAgentLead[];
  unreadCount: number;
  isLoading: boolean;
  onRefreshQueue: () => void;
  onClaimLead: (lead: InboundAgentLead, openCockpit: boolean) => void;
  onDismissLead: (leadId: string) => void;
}

const SAMPLE_STRUCTURED_PAYLOAD = JSON.stringify(
  {
    sourceAgentName: 'LangGraph MLS Creative Scraper',
    sourceAgentType: 'scraper_bot',
    confidenceScore: 95,
    address: '3910 Magnolia Bluff Trl',
    city: 'Broken Arrow',
    state: 'OK',
    zip: '74014',
    askingPrice: 365000,
    estValue: 375000,
    dom: 112,
    isExpired: false,
    underlyingDebt: 45000,
    contactRole: 'Agent',
    contactName: 'brett.holloway@tulsa-realty.example.com',
    contactPhone: '(918) 555-0163',
    listingRemarks:
      'Seller relocating out of state! Owner will carry financing with 10% down and 5-year balloon for qualified buyer.',
    creativeKeywordsFound: ['owner will carry', '5-year balloon'],
    recommendedStructure: 'Seller Carry',
    sellerWhySold: 'Corporate relocation to Kansas City; wants fast closing without repair credits.',
    conditionNotes: '2021 roof, 4 bed / 2.5 bath brick home, move-in ready.',
    transcriptSummary:
      'Scraper matched explicit "Owner will carry" + "5-year balloon" at 112 DOM in Broken Arrow, OK. Public lien records show ~$45k remaining mortgage balance (88% equity).',
    extractedSignals: [
      '88% Equity ($330k spread)',
      '112 DOM in Core OK Market',
      'Explicit 10% Down / 5-Yr Balloon Remarks',
    ],
  },
  null,
  2
);

const SAMPLE_TRANSCRIPT_PAYLOAD = `[Outbound Voice AI Agent - Bland/Vapi]: Hi, am I speaking with Linda Mercer regarding the property at 6148 Cypress Creek Pkwy in Orlando, Florida?
[Seller - Linda Mercer]: Yes, this is Linda.
[Outbound Voice AI Agent]: Hi Linda, I'm calling from the WeThree Acquisitions Desk. I noticed your listing at $410,000 expired after 134 days on market. Did you decide to keep it or are you still open to selling if the terms make sense?
[Seller - Linda Mercer]: We still want to sell. My husband and I already moved to NC. The house is vacant and completely paid off—we own it free and clear.
[Outbound Voice AI Agent]: Owning it free and clear gives us a lot of flexibility. If our fund bought it as-is and paid all closing costs, what down payment would you need at closing, and would you be open to carrying a 5-year note at 4.5% interest?
[Seller - Linda Mercer]: If you can put $40,000 down and pay around $1,500 a month with a 5-year payoff, we would definitely review a written offer. My cell is (407) 555-0138 and email is linda.mercer@example.com.`;

export const AgentInboxDrawer: React.FC<AgentInboxDrawerProps> = ({
  isOpen,
  onClose,
  leads,
  unreadCount,
  isLoading,
  onRefreshQueue,
  onClaimLead,
  onDismissLead,
}) => {
  const [activeTab, setActiveTab] = useState<'queue' | 'simulator' | 'spec'>('queue');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unread' | 'claimed'>('all');
  const [expandedTranscriptId, setExpandedTranscriptId] = useState<string | null>(null);

  // Simulator state
  const [simMode, setSimMode] = useState<'transcript' | 'json'>('transcript');
  const [jsonInput, setJsonInput] = useState(SAMPLE_STRUCTURED_PAYLOAD);
  const [transcriptInput, setTranscriptInput] = useState(SAMPLE_TRANSCRIPT_PAYLOAD);
  const [simAgentName, setSimAgentName] = useState('Vapi Outbound Voice Qualifier');
  const [isSimulating, setIsSimulating] = useState(false);
  const [simResult, setSimResult] = useState<{ success: boolean; message: string } | null>(null);

  // Copy feedback
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const originUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const webhookUrl = `${originUrl}/api/v1/leads/ingest`;

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleRunSimulator = async () => {
    setIsSimulating(true);
    setSimResult(null);
    try {
      let payload: any;
      if (simMode === 'json') {
        payload = JSON.parse(jsonInput);
      } else {
        payload = {
          sourceAgentName: simAgentName,
          sourceAgentType: 'voice_ai',
          confidenceScore: 94,
          rawText: transcriptInput,
        };
      }

      const res = await fetch('/api/v1/leads/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Webhook ingestion failed');
      }

      setSimResult({
        success: true,
        message: `Ingested ${data.lead.listing.address} (${data.lead.listing.city}, ${data.lead.listing.state}) · Matrix Score: ${data.lead.matrixScore}/10 (${data.lead.tier})`,
      });
      onRefreshQueue();
      setTimeout(() => {
        setActiveTab('queue');
      }, 900);
    } catch (err: any) {
      setSimResult({
        success: false,
        message: err?.message || 'Failed to parse or dispatch webhook payload',
      });
    } finally {
      setIsSimulating(false);
    }
  };

  const visibleLeads = leads.filter((l) => {
    if (l.status === 'dismissed') return false;
    if (statusFilter === 'unread') return l.status === 'unread';
    if (statusFilter === 'claimed') return l.status === 'claimed';
    return true;
  });

  const curlStructuredExample = `curl -X POST "${webhookUrl}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "sourceAgentName": "LangGraph MLS Scraper",
    "sourceAgentType": "scraper_bot",
    "address": "7812 Oakwood Hollow Ln",
    "city": "Plano",
    "state": "TX",
    "askingPrice": 445000,
    "dom": 118,
    "underlyingDebt": 62000,
    "contactRole": "Owner",
    "contactName": "Marcus Vance",
    "contactPhone": "(972) 555-0184",
    "listingRemarks": "Owner will carry with 10% down and 5-year balloon."
  }'`;

  const curlTranscriptExample = `curl -X POST "${webhookUrl}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "sourceAgentName": "Vapi Outbound Voice Agent",
    "sourceAgentType": "voice_ai",
    "callTranscript": "Seller Linda Mercer at 6148 Cypress Creek Pkwy, Orlando FL ($410k asking, 134 DOM). Confirmed property is vacant and owned free and clear ($0 debt). Willing to accept $40k down and $1,500/mo on a 5-year balloon."
  }'`;

  const mcpToolDefinition = JSON.stringify(
    {
      name: 'dispatch_lead_to_wethree_deal_desk',
      description:
        'Dispatches a qualified real estate acquisition lead (structured JSON or raw call transcript) to the WeThree Deal Desk queue for immediate underwriting and LOI execution.',
      input_schema: {
        type: 'object',
        properties: {
          sourceAgentName: {
            type: 'string',
            description: 'Identifier of the upstream AI agent (e.g. Vapi Voice Qualifier, n8n Zillow Bot)',
          },
          rawText: {
            type: 'string',
            description: 'Unstructured call transcript or scraped listing text to be auto-parsed by Gemini',
          },
          address: { type: 'string' },
          city: { type: 'string' },
          state: { type: 'string', description: '2-letter state code (TX, MO, OK, TN, FL)' },
          askingPrice: { type: 'number' },
          underlyingDebt: {
            type: ['number', 'null'],
            description: 'Remaining mortgage payoff in dollars, or null if unknown',
          },
          dom: { type: 'number', description: 'Days on market' },
          contactName: { type: 'string' },
          contactPhone: { type: 'string' },
        },
        required: ['sourceAgentName'],
      },
    },
    null,
    2
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/75 backdrop-blur-sm">
      <div className="w-full max-w-2xl bg-slate-950 border-l border-slate-800 h-full flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-400/10 border border-amber-400/30 flex items-center justify-center text-amber-400">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white tracking-tight">
                  AI Agent Lead Intake & Webhook Queue
                </h2>
                <span className="text-xs font-mono text-amber-400">
                  {unreadCount} Unread
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Receive pre-qualified leads from voice AI dialers, MLS scrapers, or MCP workflows
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onRefreshQueue}
              title="Refresh Queue"
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-amber-400' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 pt-3 pb-2 border-b border-slate-800 bg-slate-950 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800">
            <button
              onClick={() => setActiveTab('queue')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'queue'
                  ? 'bg-amber-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Inbound Queue ({visibleLeads.length})
            </button>
            <button
              onClick={() => setActiveTab('simulator')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'simulator'
                  ? 'bg-amber-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Payload Simulator
            </button>
            <button
              onClick={() => setActiveTab('spec')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'spec'
                  ? 'bg-amber-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Webhook & MCP Spec
            </button>
          </div>

          {activeTab === 'queue' && (
            <div className="flex items-center gap-1 text-xs font-mono">
              {(['all', 'unread', 'claimed'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-2 py-1 rounded capitalize transition-colors ${
                    statusFilter === st
                      ? 'bg-slate-800 text-white font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* TAB 1: INBOUND AGENT QUEUE */}
          {activeTab === 'queue' && (
            <>
              {visibleLeads.length === 0 ? (
                <div className="p-8 text-center border border-slate-800 rounded-xl bg-slate-900/40 space-y-3">
                  <Bot className="w-8 h-8 text-slate-500 mx-auto" />
                  <div className="text-sm font-semibold text-white">No AI Agent Leads in Selected View</div>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Use the Payload Simulator tab to test dispatching a live structured JSON or voice transcript lead into the queue.
                  </p>
                  <button
                    onClick={() => setActiveTab('simulator')}
                    className="px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs rounded-lg transition-colors"
                  >
                    Simulate Incoming Agent Lead
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleLeads.map((lead) => {
                    const isTranscriptOpen = expandedTranscriptId === lead.id;
                    const debtLabel =
                      lead.listing.underlyingDebt === null
                        ? 'Unknown Debt'
                        : lead.listing.underlyingDebt === 0
                        ? '$0 (Free & Clear)'
                        : `$${lead.listing.underlyingDebt.toLocaleString()} Debt`;

                    return (
                      <div
                        key={lead.id}
                        className={`p-4 rounded-xl border transition-colors space-y-3 ${
                          lead.status === 'unread'
                            ? 'bg-slate-900/90 border-slate-700'
                            : 'bg-slate-900/40 border-slate-800/80'
                        }`}
                      >
                        {/* Top Metadata Row (Unboxed zero-pill discipline) */}
                        <div className="flex items-center justify-between gap-2 text-xs font-mono">
                          <div className="flex items-center gap-2 text-slate-400 truncate">
                            <span className="text-amber-400 font-semibold">
                              {lead.agentMetadata.sourceAgentName}
                            </span>
                            <span>·</span>
                            <span>{lead.agentMetadata.confidenceScore}% conf</span>
                            <span>·</span>
                            <span
                              className={`font-semibold ${
                                lead.tier === 'Tier 1'
                                  ? 'text-emerald-400'
                                  : lead.tier === 'Secondary'
                                  ? 'text-amber-300'
                                  : 'text-rose-400'
                              }`}
                            >
                              Score {lead.matrixScore}/10 ({lead.tier})
                            </span>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {lead.status === 'claimed' && (
                              <span className="text-emerald-400 flex items-center gap-1 text-[11px]">
                                <CheckCircle2 className="w-3 h-3" />
                                Claimed
                              </span>
                            )}
                            <button
                              onClick={() => onDismissLead(lead.id)}
                              title="Dismiss lead from queue"
                              className="text-slate-500 hover:text-rose-400 p-1 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Property Title & Financial Bar */}
                        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                          <div>
                            <h3 className="text-base font-bold text-white">
                              {lead.listing.address}, {lead.listing.city}, {lead.listing.state}
                            </h3>
                            <div className="text-xs text-slate-400 font-mono mt-0.5">
                              {lead.listing.contactRole}: {lead.listing.contactName} · {lead.listing.contactPhone}
                            </div>
                          </div>

                          <div className="text-xs font-mono tabular-nums text-right shrink-0">
                            <span className="text-white font-bold text-sm">
                              ${lead.listing.askingPrice.toLocaleString()}
                            </span>
                            <span className="text-slate-500"> · </span>
                            <span className="text-slate-300">{debtLabel}</span>
                            <span className="text-slate-500"> · </span>
                            <span className="text-amber-300">{lead.listing.dom}d DOM</span>
                          </div>
                        </div>

                        {/* AI Agent Summary */}
                        <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/70 p-3 rounded-lg border border-slate-800/80">
                          {lead.agentMetadata.transcriptSummary}
                        </p>

                        {/* Extracted Signals */}
                        {lead.agentMetadata.extractedSignals?.length > 0 && (
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-slate-400">
                            <span className="text-slate-500">Signals:</span>
                            {lead.agentMetadata.extractedSignals.map((sig, i) => (
                              <React.Fragment key={i}>
                                <span className="text-slate-200">{sig}</span>
                                {i < lead.agentMetadata.extractedSignals.length - 1 && (
                                  <span className="text-slate-600">·</span>
                                )}
                              </React.Fragment>
                            ))}
                          </div>
                        )}

                        {/* Expandable Raw Transcript (if available) */}
                        {lead.agentMetadata.rawTranscript && (
                          <div>
                            <button
                              onClick={() =>
                                setExpandedTranscriptId(isTranscriptOpen ? null : lead.id)
                              }
                              className="text-xs font-mono text-amber-400 hover:text-amber-300 flex items-center gap-1"
                            >
                              {isTranscriptOpen ? (
                                <>
                                  <ChevronUp className="w-3.5 h-3.5" />
                                  <span>Hide Upstream AI Call Transcript</span>
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="w-3.5 h-3.5" />
                                  <span>Read Upstream AI Call Transcript</span>
                                </>
                              )}
                            </button>

                            {isTranscriptOpen && (
                              <pre className="mt-2 p-3 bg-slate-950 border border-slate-800 rounded-lg text-[11px] font-mono text-slate-300 whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto">
                                {lead.agentMetadata.rawTranscript}
                              </pre>
                            )}
                          </div>
                        )}

                        {/* Action Buttons */}
                        <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-mono text-slate-400">
                            Recommended: <strong className="text-white">{lead.agentMetadata.recommendedStructure || 'Seller Carry'}</strong>
                          </span>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => onClaimLead(lead, false)}
                              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg border border-slate-700 transition-colors flex items-center gap-1.5 whitespace-nowrap"
                            >
                              <span>Load into Stage 1–11</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => onClaimLead(lead, true)}
                              className="px-3.5 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shadow-sm"
                            >
                              <PhoneCall className="w-3.5 h-3.5" />
                              <span>Claim & Launch Call Cockpit</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* TAB 2: LIVE AGENT PAYLOAD SIMULATOR */}
          {activeTab === 'simulator' && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      Test Live Multi-Agent Handoff (`POST /api/v1/leads/ingest`)
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Simulate an external AI voice agent or scraper pushing a lead to the Deal Desk.
                    </p>
                  </div>
                </div>

                {/* Mode Selector */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => setSimMode('transcript')}
                    className={`flex-1 py-2 px-3 rounded-lg border text-xs font-medium flex items-center justify-center gap-2 transition-colors ${
                      simMode === 'transcript'
                        ? 'bg-amber-400/15 border-amber-400 text-amber-300 font-semibold'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <MessageSquareText className="w-3.5 h-3.5" />
                    <span>Raw AI Voice Call Transcript (Gemini Auto-Parse)</span>
                  </button>

                  <button
                    onClick={() => setSimMode('json')}
                    className={`flex-1 py-2 px-3 rounded-lg border text-xs font-medium flex items-center justify-center gap-2 transition-colors ${
                      simMode === 'json'
                        ? 'bg-amber-400/15 border-amber-400 text-amber-300 font-semibold'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <FileJson className="w-3.5 h-3.5" />
                    <span>Structured JSON Webhook Payload</span>
                  </button>
                </div>

                {simMode === 'transcript' ? (
                  <div className="space-y-3 pt-2">
                    <div>
                      <label className="text-xs text-slate-400 block mb-1 font-mono">
                        Upstream AI Agent Identifier
                      </label>
                      <input
                        type="text"
                        value={simAgentName}
                        onChange={(e) => setSimAgentName(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 block mb-1 font-mono">
                        Raw Call Transcript or Unstructured Agent Notes
                      </label>
                      <textarea
                        rows={9}
                        value={transcriptInput}
                        onChange={(e) => setTranscriptInput(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-200 font-mono leading-relaxed focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 pt-2">
                    <label className="text-xs text-slate-400 block font-mono">
                      JSON Webhook Body
                    </label>
                    <textarea
                      rows={12}
                      value={jsonInput}
                      onChange={(e) => setJsonInput(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-emerald-300 font-mono leading-relaxed focus:outline-none focus:border-amber-400"
                    />
                  </div>
                )}

                {simResult && (
                  <div
                    className={`p-3 rounded-lg border text-xs font-mono ${
                      simResult.success
                        ? 'bg-emerald-950/40 border-emerald-500/60 text-emerald-300'
                        : 'bg-rose-950/40 border-rose-500/60 text-rose-300'
                    }`}
                  >
                    {simResult.message}
                  </div>
                )}

                <div className="flex items-center justify-end pt-2">
                  <button
                    onClick={handleRunSimulator}
                    disabled={isSimulating}
                    className="px-4 py-2 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-semibold text-xs rounded-lg transition-colors flex items-center gap-2 shadow-sm"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>
                      {isSimulating
                        ? 'Parsing & Scoring via Gemini...'
                        : 'Dispatch Webhook to /api/v1/leads/ingest'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: WEBHOOK & MCP INTEGRATION SPEC */}
          {activeTab === 'spec' && (
            <div className="space-y-4 text-xs">
              <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-2">
                <div className="text-slate-400 font-mono">Live Webhook Endpoint (POST)</div>
                <div className="flex items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 font-mono text-amber-300">
                  <span className="truncate">{webhookUrl}</span>
                  <button
                    onClick={() => handleCopy(webhookUrl, 'url')}
                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] flex items-center gap-1 shrink-0"
                  >
                    {copiedId === 'url' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedId === 'url' ? 'Copied' : 'Copy URL'}</span>
                  </button>
                </div>
              </div>

              {/* cURL Raw Transcript Example */}
              <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5 text-amber-400" />
                    <span>Option A: Send Raw Voice AI Transcript (Auto-Parsed by Gemini)</span>
                  </span>
                  <button
                    onClick={() => handleCopy(curlTranscriptExample, 'curl-raw')}
                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] font-mono flex items-center gap-1"
                  >
                    {copiedId === 'curl-raw' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedId === 'curl-raw' ? 'Copied' : 'Copy cURL'}</span>
                  </button>
                </div>
                <pre className="p-3 bg-slate-950 border border-slate-800 rounded-lg font-mono text-[11px] text-slate-300 overflow-x-auto leading-relaxed">
                  {curlTranscriptExample}
                </pre>
              </div>

              {/* cURL Structured JSON Example */}
              <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white flex items-center gap-1.5">
                    <FileJson className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Option B: Send Structured Property JSON</span>
                  </span>
                  <button
                    onClick={() => handleCopy(curlStructuredExample, 'curl-json')}
                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] font-mono flex items-center gap-1"
                  >
                    {copiedId === 'curl-json' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedId === 'curl-json' ? 'Copied' : 'Copy cURL'}</span>
                  </button>
                </div>
                <pre className="p-3 bg-slate-950 border border-slate-800 rounded-lg font-mono text-[11px] text-slate-300 overflow-x-auto leading-relaxed">
                  {curlStructuredExample}
                </pre>
              </div>

              {/* MCP / Function Calling Tool Schema */}
              <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">
                    MCP Tool / OpenAI & Gemini Function Declaration Schema
                  </span>
                  <button
                    onClick={() => handleCopy(mcpToolDefinition, 'mcp-schema')}
                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] font-mono flex items-center gap-1"
                  >
                    {copiedId === 'mcp-schema' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedId === 'mcp-schema' ? 'Copied' : 'Copy Schema'}</span>
                  </button>
                </div>
                <pre className="p-3 bg-slate-950 border border-slate-800 rounded-lg font-mono text-[11px] text-slate-300 overflow-x-auto leading-relaxed max-h-56">
                  {mcpToolDefinition}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
