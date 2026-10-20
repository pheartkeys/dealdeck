import React, { useState } from 'react';
import { PropertyListing } from '../types/deal';
import { SAMPLE_BENCHMARK_DEALS } from '../services/sampleDeals';
import { Search, Upload, FileText, Globe, ArrowRight, Sparkles, AlertCircle, HelpCircle } from 'lucide-react';

interface Stage1SourceProps {
  listing: PropertyListing;
  onUpdateListing: (listing: PropertyListing) => void;
  onProceedToNext: () => void;
}

export const Stage1Source: React.FC<Stage1SourceProps> = ({
  listing,
  onUpdateListing,
  onProceedToNext,
}) => {
  const [activeTab, setActiveTab] = useState<'url' | 'text' | 'image' | 'benchmarks'>('benchmarks');
  const [inputUrl, setInputUrl] = useState('');
  const [inputText, setInputText] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRunExtraction = async () => {
    setIsLoading(true);
    setExtractError(null);
    try {
      const payload: any = {};
      if (activeTab === 'url') payload.url = inputUrl;
      if (activeTab === 'text') payload.text = inputText;
      if (activeTab === 'image' && imagePreview) {
        payload.imageBase64 = imagePreview;
        payload.mimeType = imageFile?.type || 'image/png';
      }

      const res = await fetch('/api/extract-listing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Extraction failed');
      }

      const data = await res.json();
      onUpdateListing({
        ...listing,
        address: data.address || 'unknown',
        city: data.city || 'unknown',
        state: (data.state || 'MO').toUpperCase(),
        zip: data.zip || 'unknown',
        propertyType: data.propertyType || 'Single Family',
        beds: data.beds,
        baths: data.baths,
        sqft: data.sqft,
        askingPrice: data.askingPrice || 0,
        estValue: data.estValue || data.askingPrice || 0,
        dom: data.dom ?? 0,
        isExpired: Boolean(data.isExpired),
        listingRemarks: data.listingRemarks || '',
        creativeKeywordsFound: data.creativeKeywordsFound || [],
        hasTermsSignal: Boolean(data.hasTermsSignal),
        listingAgent: data.listingAgent || null,
        contactRole: data.contactRole || (data.listingAgent ? 'Agent' : 'Owner'),
        contactName: data.contactName || data.listingAgent?.name || 'unknown',
        contactPhone: data.contactPhone || data.listingAgent?.phone || 'unknown',
        contactEmail: data.contactEmail || data.listingAgent?.email || 'unknown',
        underlyingDebt: data.underlyingDebt ?? null,
        unknownFactsToAsk: data.unknownFactsToAsk || [],
        sourceUrl: data.sourceUrl || inputUrl || 'Pasted Input',
      });
    } catch (err: any) {
      console.error(err);
      setExtractError(err?.message || 'Failed to extract listing facts.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Stage Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-amber-400">
            Stage 1 of 11 · Sourcing & Listing Extraction
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white mt-1">
            Source & Public Listing Intake
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Ingest the listing via URL, raw text, or screenshot. The engine extracts all factual attributes without inventing data. Any unknown field is preserved as "unknown" to uncover during fact-finding.
          </p>
        </div>
        <button
          onClick={onProceedToNext}
          className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs rounded-lg transition-colors flex items-center gap-2 self-start sm:self-auto shrink-0 shadow-sm"
        >
          <span>Proceed to Score Matrix</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Input Ingestion Tabs */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3 overflow-x-auto">
          <button
            onClick={() => setActiveTab('benchmarks')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'benchmarks'
                ? 'bg-amber-400/10 text-amber-400 border border-amber-400/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Pre-loaded Benchmark Deals</span>
          </button>
          <button
            onClick={() => setActiveTab('url')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'url'
                ? 'bg-amber-400/10 text-amber-400 border border-amber-400/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Listing URL + Search</span>
          </button>
          <button
            onClick={() => setActiveTab('text')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'text'
                ? 'bg-amber-400/10 text-amber-400 border border-amber-400/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Paste Listing Text</span>
          </button>
          <button
            onClick={() => setActiveTab('image')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'image'
                ? 'bg-amber-400/10 text-amber-400 border border-amber-400/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Screenshot OCR</span>
          </button>
        </div>

        {/* Tab 1: Pre-loaded benchmark deals */}
        {activeTab === 'benchmarks' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
            {SAMPLE_BENCHMARK_DEALS.map((bm) => {
              const isSelected = listing.address === bm.listing.address;
              return (
                <div
                  key={bm.id}
                  onClick={() => onUpdateListing(bm.listing)}
                  className={`p-3.5 rounded-lg border text-left cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-amber-950/20 border-amber-500/50 shadow-sm'
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white truncate">{bm.name}</span>
                    <span className="text-[10px] font-mono text-amber-400 px-1.5 py-0.5 rounded bg-amber-400/10 shrink-0">
                      ${(bm.listing.askingPrice / 1000).toFixed(0)}k
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">{bm.description}</p>
                  <div className="mt-2.5 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                    <span>{bm.listing.city}, {bm.listing.state}</span>
                    <span className="text-slate-400">{bm.badge}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab 2: URL with Google Search Grounding */}
        {activeTab === 'url' && (
          <div className="space-y-3 pt-2">
            <label className="block text-xs font-medium text-slate-300">
              Listing URL (Zillow, Realtor.com, MLS, FSBO)
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={inputUrl}
                onChange={(e) => setInputUrl(e.target.value)}
                placeholder="https://www.zillow.com/homedetails/..."
                className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-violet-500"
              />
              <button
                onClick={handleRunExtraction}
                disabled={isLoading || !inputUrl}
                className="px-4 py-2 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-medium text-xs rounded-lg transition-colors flex items-center gap-1.5 shrink-0"
              >
                <Search className="w-3.5 h-3.5" />
                <span>{isLoading ? 'Extracting...' : 'Extract Listing Facts'}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Uses Gemini 3.5 Flash with live Google Search Grounding to pull public details directly from the listing.
            </p>
          </div>
        )}

        {/* Tab 3: Paste listing text */}
        {activeTab === 'text' && (
          <div className="space-y-3 pt-2">
            <label className="block text-xs font-medium text-slate-300">
              Pasted Listing Remarks & MLS Export Details
            </label>
            <textarea
              rows={4}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Paste MLS remarks, listing specs, agent contact info, or expired sheet text here..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-violet-500"
            />
            <button
              onClick={handleRunExtraction}
              disabled={isLoading || !inputText}
              className="px-4 py-2 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-medium text-xs rounded-lg transition-colors flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isLoading ? 'Parsing Text...' : 'Parse Listing Text'}</span>
            </button>
          </div>
        )}

        {/* Tab 4: Screenshot OCR */}
        {activeTab === 'image' && (
          <div className="space-y-3 pt-2">
            <label className="block text-xs font-medium text-slate-300">
              Upload Listing Screenshot or Mobile Crop
            </label>
            <div className="flex flex-col sm:flex-row gap-4 items-start">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-slate-200 hover:file:bg-slate-700"
              />
              {imagePreview && (
                <div className="w-32 h-20 rounded border border-slate-700 overflow-hidden shrink-0">
                  <img src={imagePreview} alt="Screenshot preview" className="w-full h-full object-cover" />
                </div>
              )}
            </div>
            <button
              onClick={handleRunExtraction}
              disabled={isLoading || !imagePreview}
              className="px-4 py-2 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-medium text-xs rounded-lg transition-colors flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isLoading ? 'Scanning Image with Gemini...' : 'Analyze Screenshot with Vision'}</span>
            </button>
          </div>
        )}

        {extractError && (
          <div className="p-3 rounded-lg bg-rose-950/30 border border-rose-800/60 text-xs text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{extractError}</span>
          </div>
        )}
      </div>

      {/* Extracted Property Facts Ledger */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-800/40 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-white">Extracted Property Dossier</span>
            <span className="text-[11px] text-slate-400 font-mono">
              ({listing.address}, {listing.city}, {listing.state})
            </span>
          </div>
          <span className="text-xs font-mono text-amber-400">
            Asking: ${listing.askingPrice.toLocaleString()}
          </span>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-500 font-mono">Location</div>
            <div className="text-slate-200 font-medium mt-0.5">{listing.address}</div>
            <div className="text-slate-400">{listing.city}, {listing.state} {listing.zip}</div>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-500 font-mono">Specs</div>
            <div className="text-slate-200 font-medium mt-0.5">
              {listing.propertyType}
            </div>
            <div className="text-slate-400">
              {listing.beds ?? 'unknown'} beds · {listing.baths ?? 'unknown'} baths · {listing.sqft ? `${listing.sqft.toLocaleString()} sqft` : 'unknown sqft'}
            </div>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-500 font-mono">Listing Staleness</div>
            <div className="text-slate-200 font-medium mt-0.5">
              {listing.isExpired ? (
                <span className="text-amber-400 font-semibold">Expired Listing Off-Market</span>
              ) : (
                <span>On-Market MLS</span>
              )}
            </div>
            <div className="text-slate-400 font-mono">
              {listing.dom} Days on Market (DOM)
            </div>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-500 font-mono">Contact Role</div>
            <div className="text-slate-200 font-medium mt-0.5">
              {listing.contactRole}: {listing.contactName}
            </div>
            <div className="text-slate-400 font-mono">
              {listing.contactPhone || 'Phone unknown'}
            </div>
          </div>
        </div>

        {/* Remarks & Creative Keywords */}
        <div className="px-5 py-4 border-t border-slate-800/80 bg-slate-950/40 space-y-3">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-500 font-mono flex items-center justify-between">
              <span>Listing Remarks</span>
              {listing.creativeKeywordsFound.length > 0 && (
                <span className="text-emerald-400 text-[10px] lowercase font-normal">
                  Found keywords: {listing.creativeKeywordsFound.join(', ')}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed italic">
              "{listing.listingRemarks || 'No remarks available on listing.'}"
            </p>
          </div>

          {/* Strict "Unknown Facts" Section */}
          <div className="p-3 bg-amber-500/5 border border-amber-500/20 rounded-lg">
            <div className="flex items-center gap-2 text-xs font-medium text-amber-400">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Strict Rule: Unknown Facts to Verify (Never Invented)</span>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-2 text-[11px] text-slate-300">
              <span className="text-slate-400">Underlying Debt Payoff:</span>
              <span className="font-mono text-amber-300 font-semibold">
                {listing.underlyingDebt !== null ? `$${listing.underlyingDebt.toLocaleString()}` : 'unknown (Must ask on Call 1)'}
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-400">Seller Down Baseline:</span>
              <span className="font-mono text-slate-300">unknown (To uncover on Call 1)</span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-400">Balloon Term:</span>
              <span className="font-mono text-slate-300">unknown (To uncover on Call 1)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
