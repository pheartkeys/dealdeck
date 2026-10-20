import React, { useState } from 'react';
import {
  PropertyListing,
  InboundAgentLead,
  FullDealSession,
  MarketState,
} from '../types/deal';
import { SAMPLE_BENCHMARK_DEALS } from '../services/sampleDeals';
import {
  Bot,
  Globe,
  FileText,
  Upload,
  Plus,
  Search,
  RefreshCw,
  Copy,
  Check,
  Terminal,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Send,
  AlertCircle,
  UserCheck,
  Layers,
} from 'lucide-react';

interface UnifiedIntakeHubProps {
  deals: FullDealSession[];
  activeDealId: string;
  agentLeads: InboundAgentLead[];
  isQueueLoading: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  sourceFilter: 'all' | 'ai' | 'human';
  onSourceFilterChange: (f: 'all' | 'ai' | 'human') => void;
  tierFilter: 'all' | 'Tier 1' | 'Secondary' | 'Dead';
  onTierFilterChange: (t: 'all' | 'Tier 1' | 'Secondary' | 'Dead') => void;
  onSelectDeal: (dealId: string) => void;
  onIngestHumanListing: (listing: PropertyListing) => void;
  onRefreshAgentQueue: () => void;
  isExpanded: boolean;
  onToggleExpanded: () => void;
}

export const UnifiedIntakeHub: React.FC<UnifiedIntakeHubProps> = ({
  deals,
  activeDealId,
  agentLeads,
  isQueueLoading,
  searchQuery,
  onSearchChange,
  sourceFilter,
  onSourceFilterChange,
  tierFilter,
  onTierFilterChange,
  onSelectDeal,
  onIngestHumanListing,
  onRefreshAgentQueue,
  isExpanded,
  onToggleExpanded,
}) => {
  const [activeMode, setActiveMode] = useState<
    'omnibox' | 'manual' | 'ocr' | 'ai_webhook' | 'benchmarks'
  >('omnibox');

  // Omnibox (URL or Raw Text auto-detected)
  const [omniInput, setOmniInput] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);

  // Screenshot OCR state
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // Manual Entry state
  const [manualAddress, setManualAddress] = useState('');
  const [manualCity, setManualCity] = useState('Tulsa');
  const [manualState, setManualState] = useState<MarketState>('OK');
  const [manualZip, setManualZip] = useState('74133');
  const [manualPrice, setManualPrice] = useState<number>(385000);
  const [manualDebt, setManualDebt] = useState<string>('140000');
  const [manualDom, setManualDom] = useState<number>(105);
  const [manualContactName, setManualContactName] = useState('');
  const [manualContactPhone, setManualContactPhone] = useState('');
  const [manualContactRole, setManualContactRole] = useState<'Owner' | 'Agent'>('Owner');
  const [manualRemarks, setManualRemarks] = useState(
    'Seller open to creative terms / seller carryback with reasonable down payment.'
  );

  // AI Agent Webhook Simulator state
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [isDispatchingAi, setIsDispatchingAi] = useState(false);
  const [customAiPayload, setCustomAiPayload] = useState(
    JSON.stringify(
      {
        sourceAgentName: "Lil' One Seller-Finance Scraper",
        sourceAgentType: 'scraper_bot',
        address: '1428 Ozark Ridge Pkwy',
        city: 'Branson',
        state: 'MO',
        zip: '65616',
        askingPrice: 369000,
        dom: 112,
        underlyingDebt: 0,
        contactRole: 'Agent',
        contactName: 'caleb@table-rock-realty.com',
        contactPhone: '(417) 555-0194',
        listingRemarks:
          'Seller retiring—OWNER WILL CARRY with 10% down, 4.5% interest, 5-year balloon.',
        creativeKeywordsFound: ['owner will carry', '10% down', '5-year balloon'],
        underwritingSummary:
          'Free-and-clear Branson SFR at 112 DOM with explicit owner carry terms in MLS remarks.',
      },
      null,
      2
    )
  );

  const webhookUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/v1/leads/ingest`
      : 'https://www.we3.live/api/v1/leads/ingest';

  const handleCopyWebhook = () => {
    navigator.clipboard.writeText(webhookUrl);
    setCopiedWebhook(true);
    setTimeout(() => setCopiedWebhook(false), 2000);
  };

  const handleOmniboxSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = omniInput.trim();
    if (!trimmed) return;

    setIsExtracting(true);
    setExtractError(null);
    try {
      const isUrl = /^https?:\/\//i.test(trimmed) && !trimmed.includes('\n');
      const payload = isUrl ? { url: trimmed } : { text: trimmed };

      const res = await fetch('/api/extract-listing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Could not extract listing details.');
      }

      const data = await res.json();
      onIngestHumanListing({
        address: data.address && data.address !== 'unknown' ? data.address : 'Sourced Property',
        city: data.city && data.city !== 'unknown' ? data.city : 'Tulsa',
        state: (data.state || 'OK').toUpperCase(),
        zip: data.zip || '74104',
        propertyType: data.propertyType || 'Single Family',
        beds: data.beds ?? 3,
        baths: data.baths ?? 2,
        sqft: data.sqft ?? 2100,
        askingPrice: Number(data.askingPrice || 365000),
        estValue: Number(data.estValue || data.askingPrice || 375000),
        dom: Number(data.dom ?? 90),
        isExpired: Boolean(data.isExpired),
        listingRemarks: data.listingRemarks || trimmed.slice(0, 300),
        creativeKeywordsFound: Array.isArray(data.creativeKeywordsFound)
          ? data.creativeKeywordsFound
          : ['creative terms'],
        hasTermsSignal: Boolean(data.hasTermsSignal ?? true),
        listingAgent: data.listingAgent || null,
        contactRole: data.contactRole || 'Agent',
        contactName: data.contactName || data.listingAgent?.name || 'Listing Contact',
        contactPhone: data.contactPhone || data.listingAgent?.phone || 'unknown',
        contactEmail: data.contactEmail || data.listingAgent?.email || 'unknown',
        underlyingDebt: data.underlyingDebt ?? null,
        unknownFactsToAsk: data.unknownFactsToAsk || [
          'Verify exact senior mortgage payoff statement',
          'Confirm seller minimum walkaway cash requirement',
        ],
        sourceUrl: data.sourceUrl || (isUrl ? trimmed : 'Human Omnibox Intake'),
      });
      setOmniInput('');
    } catch (err: any) {
      setExtractError(err?.message || 'Extraction failed. Try manual fields.');
    } finally {
      setIsExtracting(false);
    }
  };

  const handleOcrExtract = async () => {
    if (!imagePreview) return;
    setIsExtracting(true);
    setExtractError(null);
    try {
      const res = await fetch('/api/extract-listing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: imagePreview,
          mimeType: imageFile?.type || 'image/png',
        }),
      });
      if (!res.ok) throw new Error('Screenshot OCR extraction failed.');
      const data = await res.json();
      onIngestHumanListing({
        address: data.address || 'OCR Extracted Listing',
        city: data.city || 'Tulsa',
        state: (data.state || 'OK').toUpperCase(),
        zip: data.zip || '74104',
        propertyType: data.propertyType || 'Single Family',
        beds: data.beds ?? 3,
        baths: data.baths ?? 2,
        sqft: data.sqft ?? 2000,
        askingPrice: Number(data.askingPrice || 350000),
        estValue: Number(data.estValue || data.askingPrice || 360000),
        dom: Number(data.dom ?? 95),
        isExpired: Boolean(data.isExpired),
        listingRemarks: data.listingRemarks || 'Extracted from listing screenshot via Vision OCR.',
        creativeKeywordsFound: data.creativeKeywordsFound || ['creative terms'],
        hasTermsSignal: Boolean(data.hasTermsSignal ?? true),
        listingAgent: data.listingAgent || null,
        contactRole: data.contactRole || 'Agent',
        contactName: data.contactName || 'Listing Contact',
        contactPhone: data.contactPhone || 'unknown',
        contactEmail: data.contactEmail || 'unknown',
        underlyingDebt: data.underlyingDebt ?? null,
        unknownFactsToAsk: data.unknownFactsToAsk || [],
        sourceUrl: 'Screenshot Vision OCR',
      });
      setImagePreview(null);
      setImageFile(null);
    } catch (err: any) {
      setExtractError(err?.message || 'Screenshot OCR failed.');
    } finally {
      setIsExtracting(false);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualAddress.trim()) return;
    const parsedDebt =
      manualDebt.trim() === '' || manualDebt.trim().toLowerCase() === 'unknown'
        ? null
        : Number(manualDebt.replace(/[^0-9.]/g, ''));

    onIngestHumanListing({
      address: manualAddress.trim(),
      city: manualCity.trim() || 'Tulsa',
      state: (manualState || 'OK').toUpperCase(),
      zip: manualZip.trim() || '74133',
      propertyType: 'Single Family',
      beds: 3,
      baths: 2,
      sqft: 2150,
      askingPrice: Number(manualPrice) || 350000,
      estValue: Math.round((Number(manualPrice) || 350000) * 1.03),
      dom: Number(manualDom) || 90,
      isExpired: false,
      listingRemarks: manualRemarks,
      creativeKeywordsFound: ['seller carryback', 'creative terms'],
      hasTermsSignal: true,
      listingAgent: null,
      contactRole: manualContactRole,
      contactName: manualContactName.trim() || 'Property Contact',
      contactPhone: manualContactPhone.trim() || 'unknown',
      contactEmail: 'unknown',
      underlyingDebt: parsedDebt,
      unknownFactsToAsk:
        parsedDebt === null ? ['Verify underlying mortgage payoff balance'] : [],
      sourceUrl: 'Manual Rep Entry',
    });
    setManualAddress('');
  };

  const handleDispatchAiLead = async () => {
    setIsDispatchingAi(true);
    setExtractError(null);
    try {
      let bodyObj: any;
      try {
        bodyObj = JSON.parse(customAiPayload);
      } catch {
        bodyObj = {
          sourceAgentName: 'Upstream AI Qualifier',
          rawText: customAiPayload,
        };
      }
      const res = await fetch('/api/v1/leads/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyObj),
      });
      if (!res.ok) throw new Error('Failed to post to /api/v1/leads/ingest');
      onRefreshAgentQueue();
    } catch (err: any) {
      setExtractError(err?.message || 'Webhook dispatch failed.');
    } finally {
      setIsDispatchingAi(false);
    }
  };

  const aiCount = deals.filter((d) => Boolean(d.agentMetadata)).length;
  const humanCount = deals.length - aiCount;

  return (
    <section
      aria-label="Unified Human and AI Lead Intake Hub"
      className="bg-[#11151d] border border-slate-800/90 rounded-xl shadow-lg overflow-hidden transition-all"
    >
      {/* Top Primary Row: Quick Omnibox + Search/Filter + Deal Switcher + Expand Toggle */}
      <div className="p-3 sm:px-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {/* Left: Quick Omnibox (URL / Text / AI Paste) */}
        <form
          onSubmit={handleOmniboxSubmit}
          className="flex-1 flex items-center gap-2 min-w-0"
        >
          <div className="relative flex-1 min-w-0">
            <Globe className="w-3.5 h-3.5 text-amber-400/90 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={omniInput}
              onChange={(e) => setOmniInput(e.target.value)}
              placeholder="Unified Intake: Paste Zillow/MLS URL or listing text to drop card onto board..."
              className="w-full bg-[#0b0d11] border border-slate-800 focus:border-amber-400/80 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={isExtracting || !omniInput.trim()}
            className="px-3 py-1.5 rounded-lg bg-[#e5a93c] hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-semibold text-xs transition-all active:scale-[0.98] flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isExtracting ? 'Scoring...' : 'Add Card'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleExpanded}
            title="Open Full Unified Intake Studio (Human URL/Text/OCR/Manual + AI Agent Webhook + Benchmarks)"
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer ${
              isExpanded
                ? 'bg-amber-400/15 border-amber-400/50 text-amber-300'
                : 'bg-[#0b0d11] border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Intake Studio</span>
            {isExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </form>

        {/* Right: Board Search, Source Filter (All / AI / Human), Tier Filter & Quick Deal Jump */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Board Search */}
          <div className="relative flex-1 sm:flex-initial sm:w-44">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter cards..."
              className="w-full bg-[#0b0d11] border border-slate-800 focus:border-slate-600 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none"
            />
          </div>

          {/* Unified Source Filter Pills (All / AI Agents / Human) */}
          <div className="inline-flex items-center bg-[#0b0d11] p-0.5 rounded-lg border border-slate-800 text-[11px] font-mono">
            <button
              type="button"
              onClick={() => onSourceFilterChange('all')}
              className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
                sourceFilter === 'all'
                  ? 'bg-slate-800 text-white font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All ({deals.length})
            </button>
            <button
              type="button"
              onClick={() => onSourceFilterChange('ai')}
              className={`px-2 py-1 rounded-md transition-colors flex items-center gap-1 cursor-pointer ${
                sourceFilter === 'ai'
                  ? 'bg-amber-400/20 text-amber-300 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Bot className="w-3 h-3 text-amber-400" />
              <span>AI ({aiCount})</span>
            </button>
            <button
              type="button"
              onClick={() => onSourceFilterChange('human')}
              className={`px-2 py-1 rounded-md transition-colors flex items-center gap-1 cursor-pointer ${
                sourceFilter === 'human'
                  ? 'bg-emerald-500/20 text-emerald-300 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <UserCheck className="w-3 h-3 text-emerald-400" />
              <span>Rep ({humanCount})</span>
            </button>
          </div>

          {/* Tier Filter */}
          <select
            value={tierFilter}
            onChange={(e) => onTierFilterChange(e.target.value as any)}
            title="Filter Kanban Cards by Matrix Tier"
            className="bg-[#0b0d11] border border-slate-800 rounded-lg px-2 py-1.5 text-xs font-mono text-slate-300 focus:outline-none focus:border-amber-400 cursor-pointer"
          >
            <option value="all">All Tiers</option>
            <option value="Tier 1">Tier 1 Only</option>
            <option value="Secondary">Secondary</option>
            <option value="Dead">Dead / Halted</option>
          </select>

          {/* Consolidated Active Deal Selector Dropdown */}
          <select
            value={activeDealId}
            onChange={(e) => onSelectDeal(e.target.value)}
            title="Jump to Deal Card"
            className="bg-[#0b0d11] border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-200 max-w-[200px] truncate focus:outline-none focus:border-amber-400 cursor-pointer"
          >
            {deals.map((d) => (
              <option key={d.id} value={d.id}>
                [{d.agentMetadata ? 'AI' : 'REP'}] {d.listing.address} ({d.listing.state}) — Stg {d.currentStage}
              </option>
            ))}
          </select>

          {/* Sync AI Queue Button */}
          <button
            type="button"
            onClick={onRefreshAgentQueue}
            disabled={isQueueLoading}
            title={`Sync incoming AI Agent leads from Firestore (${agentLeads.length} in queue)`}
            className="p-1.5 rounded-lg bg-[#0b0d11] hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition-colors flex items-center gap-1 text-xs font-mono cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${isQueueLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Expanded Unified Intake Studio (Human URL/Text/OCR/Manual + AI Agent Webhook + Benchmarks) */}
      {isExpanded && (
        <div className="border-t border-slate-800/90 bg-[#0b0d11]/90 p-4 space-y-4">
          {/* Unified Mode Selector Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveMode('omnibox')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                  activeMode === 'omnibox'
                    ? 'bg-amber-400/15 text-amber-300 border border-amber-400/40'
                    : 'text-slate-400 hover:text-slate-200 bg-slate-900/60 border border-transparent'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Paste URL or MLS Text</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveMode('manual')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                  activeMode === 'manual'
                    ? 'bg-amber-400/15 text-amber-300 border border-amber-400/40'
                    : 'text-slate-400 hover:text-slate-200 bg-slate-900/60 border border-transparent'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Manual Deal Entry</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveMode('ocr')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                  activeMode === 'ocr'
                    ? 'bg-amber-400/15 text-amber-300 border border-amber-400/40'
                    : 'text-slate-400 hover:text-slate-200 bg-slate-900/60 border border-transparent'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Screenshot Vision OCR</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveMode('ai_webhook')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                  activeMode === 'ai_webhook'
                    ? 'bg-amber-400/15 text-amber-300 border border-amber-400/40'
                    : 'text-slate-400 hover:text-slate-200 bg-slate-900/60 border border-transparent'
                }`}
              >
                <Bot className="w-3.5 h-3.5 text-amber-400" />
                <span>AI Agent Webhook (`POST /api/v1/leads/ingest`)</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveMode('benchmarks')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                  activeMode === 'benchmarks'
                    ? 'bg-amber-400/15 text-amber-300 border border-amber-400/40'
                    : 'text-slate-400 hover:text-slate-200 bg-slate-900/60 border border-transparent'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Benchmark Deals ({SAMPLE_BENCHMARK_DEALS.length})</span>
              </button>
            </div>

            <div className="text-[11px] font-mono text-slate-400">
              All leads land directly in <span className="text-amber-300">Column 1: Inbound & Triage</span>
            </div>
          </div>

          {/* Tab 1: Paste URL or Full MLS / FSBO Text */}
          {activeMode === 'omnibox' && (
            <div className="space-y-3">
              <textarea
                rows={3}
                value={omniInput}
                onChange={(e) => setOmniInput(e.target.value)}
                placeholder="Paste a Zillow/Redfin URL, raw MLS remarks, FSBO description, or seller discovery transcript..."
                className="w-full bg-[#11151d] border border-slate-800 rounded-lg p-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => handleOmniboxSubmit()}
                  disabled={isExtracting || !omniInput.trim()}
                  className="px-4 py-2 rounded-lg bg-[#e5a93c] hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isExtracting ? 'Extracting & Scoring via Gemini...' : 'Extract & Add Card to Board'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Tab 2: Quick Manual Deal Card Entry */}
          {activeMode === 'manual' && (
            <form onSubmit={handleManualSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                  Street address *
                </label>
                <input
                  type="text"
                  required
                  value={manualAddress}
                  onChange={(e) => setManualAddress(e.target.value)}
                  placeholder="1204 Oak Ridge Dr"
                  className="w-full bg-[#11151d] border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <div className="col-span-1">
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={manualCity}
                    onChange={(e) => setManualCity(e.target.value)}
                    className="w-full bg-[#11151d] border border-slate-800 rounded-lg px-2 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                    State
                  </label>
                  <input
                    type="text"
                    maxLength={2}
                    value={manualState}
                    onChange={(e) => setManualState(e.target.value.toUpperCase())}
                    className="w-full bg-[#11151d] border border-slate-800 rounded-lg px-2 py-1.5 text-xs font-mono text-white uppercase"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                    DOM
                  </label>
                  <input
                    type="number"
                    value={manualDom}
                    onChange={(e) => setManualDom(Number(e.target.value))}
                    className="w-full bg-[#11151d] border border-slate-800 rounded-lg px-2 py-1.5 text-xs font-mono text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                    Asking price ($)
                  </label>
                  <input
                    type="number"
                    value={manualPrice}
                    onChange={(e) => setManualPrice(Number(e.target.value))}
                    className="w-full bg-[#11151d] border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                    Est. debt ($)
                  </label>
                  <input
                    type="text"
                    value={manualDebt}
                    onChange={(e) => setManualDebt(e.target.value)}
                    placeholder="0 or unknown"
                    className="w-full bg-[#11151d] border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                    Contact name
                  </label>
                  <input
                    type="text"
                    value={manualContactName}
                    onChange={(e) => setManualContactName(e.target.value)}
                    placeholder="Owner / Agent"
                    className="w-full bg-[#11151d] border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                    Phone
                  </label>
                  <input
                    type="text"
                    value={manualContactPhone}
                    onChange={(e) => setManualContactPhone(e.target.value)}
                    placeholder="(918) 555-0100"
                    className="w-full bg-[#11151d] border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
                  />
                </div>
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <input
                  type="text"
                  value={manualRemarks}
                  onChange={(e) => setManualRemarks(e.target.value)}
                  placeholder="Listing remarks / creative finance terms notes..."
                  className="w-full bg-[#11151d] border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div className="flex items-center justify-end">
                <button
                  type="submit"
                  className="w-full py-1.5 px-3 rounded-lg bg-[#e5a93c] hover:bg-amber-300 text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
                >
                  Create Deal Card
                </button>
              </div>
            </form>
          )}

          {/* Tab 3: Screenshot Vision OCR */}
          {activeMode === 'ocr' && (
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setImageFile(file);
                    const reader = new FileReader();
                    reader.onload = () => setImagePreview(reader.result as string);
                    reader.readAsDataURL(file);
                  }
                }}
                className="text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-slate-200 cursor-pointer"
              />
              {imagePreview && (
                <img
                  src={imagePreview}
                  alt="Listing screenshot preview"
                  className="h-16 w-28 object-cover rounded border border-slate-700"
                />
              )}
              <button
                type="button"
                onClick={handleOcrExtract}
                disabled={isExtracting || !imagePreview}
                className="px-4 py-2 rounded-lg bg-[#e5a93c] hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
              >
                {isExtracting ? 'Scanning Screenshot OCR...' : 'Extract Screenshot to Board'}
              </button>
            </div>
          )}

          {/* Tab 4: AI Agent Webhook Endpoint & Live Payload Simulator */}
          {activeMode === 'ai_webhook' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-2.5 bg-[#11151d] p-3.5 rounded-lg border border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5 text-amber-400" />
                    <span>Production AI Agent Webhook Endpoint</span>
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    Firestore `we3live` Connected
                  </span>
                </div>
                <div className="flex items-center gap-2 bg-[#0b0d11] p-2 rounded border border-slate-800 font-mono text-xs text-amber-300">
                  <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[10px] font-bold">
                    POST
                  </span>
                  <span className="truncate flex-1">{webhookUrl}</span>
                  <button
                    type="button"
                    onClick={handleCopyWebhook}
                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    {copiedWebhook ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedWebhook ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  External AI agents (Muse / <code className="text-slate-200">Lil' One Seller-Finance Scraper</code>, Vapi, LangGraph, n8n) can POST a single JSON lead, a raw transcript, or a batch array (<code className="text-slate-200">[...]</code>). Every lead is auto-scored and placed directly onto the Kanban board.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono text-slate-400">
                    Test / Dispatch AI Agent Lead Payload to Board:
                  </span>
                  <button
                    type="button"
                    onClick={handleDispatchAiLead}
                    disabled={isDispatchingAi}
                    className="px-3 py-1 rounded-lg bg-[#e5a93c] hover:bg-amber-300 text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3 h-3" />
                    <span>{isDispatchingAi ? 'Posting...' : 'Push AI Lead to Board'}</span>
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={customAiPayload}
                  onChange={(e) => setCustomAiPayload(e.target.value)}
                  className="w-full bg-[#11151d] border border-slate-800 rounded-lg p-2.5 text-[11px] font-mono text-slate-200 focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>
          )}

          {/* Tab 5: Benchmark Calibration Deals */}
          {activeMode === 'benchmarks' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {SAMPLE_BENCHMARK_DEALS.map((bm) => (
                <button
                  key={bm.id}
                  type="button"
                  onClick={() => onIngestHumanListing(bm.listing)}
                  className="text-left p-3 rounded-lg bg-[#11151d] hover:bg-slate-800/80 border border-slate-800 hover:border-amber-400/50 transition-all space-y-1 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white truncate">{bm.name}</span>
                    <span className="text-[10px] font-mono text-amber-400 shrink-0">
                      ${(bm.listing.askingPrice / 1000).toFixed(0)}k
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2">{bm.description}</p>
                </button>
              ))}
            </div>
          )}

          {extractError && (
            <div className="p-2.5 rounded-lg bg-rose-950/40 border border-rose-800/50 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{extractError}</span>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
