import React, { useState, useEffect } from 'react';
import { PropertyListing } from '../types/deal';
import { SAMPLE_BENCHMARK_DEALS } from '../services/sampleDeals';
import { X, Sparkles, Upload, FileText, Globe, Search, AlertCircle } from 'lucide-react';

interface NewDealModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadListing: (listing: PropertyListing) => void;
}

export const NewDealModal: React.FC<NewDealModalProps> = ({
  isOpen,
  onClose,
  onLoadListing,
}) => {
  const [activeTab, setActiveTab] = useState<'benchmarks' | 'url' | 'text' | 'image'>('benchmarks');
  const [inputUrl, setInputUrl] = useState('');
  const [inputText, setInputText] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const sharedUrl = params.get('url');
    const sharedText = params.get('text');
    if (sharedUrl) {
      setInputUrl(sharedUrl);
      setActiveTab('url');
    } else if (sharedText) {
      if (/^https?:\/\//i.test(sharedText.trim())) {
        setInputUrl(sharedText.trim());
        setActiveTab('url');
      } else {
        setInputText(sharedText);
        setActiveTab('text');
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleExtract = async () => {
    setIsLoading(true);
    setErrorMsg(null);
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
        throw new Error(err.error || 'Failed to extract listing');
      }

      const data = await res.json();
      onLoadListing({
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
        sourceUrl: data.sourceUrl || inputUrl || 'Manual Ingestion',
      });
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not extract listing.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-lg font-bold text-white">Load Target Property Into Deal Desk</h2>
            <p className="text-xs text-slate-400">Choose a benchmark deal or ingest a real listing via URL, text, or OCR.</p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Ingestion Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
          <button
            onClick={() => setActiveTab('benchmarks')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              activeTab === 'benchmarks'
                ? 'bg-amber-400/10 text-amber-400 border border-amber-400/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 inline mr-1.5" />
            <span>Benchmark Deals</span>
          </button>
          <button
            onClick={() => setActiveTab('url')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              activeTab === 'url'
                ? 'bg-amber-400/10 text-amber-400 border border-amber-400/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe className="w-3.5 h-3.5 inline mr-1.5" />
            <span>URL</span>
          </button>
          <button
            onClick={() => setActiveTab('text')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              activeTab === 'text'
                ? 'bg-amber-400/10 text-amber-400 border border-amber-400/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5 inline mr-1.5" />
            <span>Pasted Text</span>
          </button>
          <button
            onClick={() => setActiveTab('image')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              activeTab === 'image'
                ? 'bg-amber-400/10 text-amber-400 border border-amber-400/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Upload className="w-3.5 h-3.5 inline mr-1.5" />
            <span>Screenshot</span>
          </button>
        </div>

        {/* Benchmark Deals List */}
        {activeTab === 'benchmarks' && (
          <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
            {SAMPLE_BENCHMARK_DEALS.map((bm) => (
              <div
                key={bm.id}
                onClick={() => {
                  onLoadListing(bm.listing);
                  onClose();
                }}
                className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/60 hover:bg-slate-800/40 hover:border-slate-700 cursor-pointer transition-all flex items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-white truncate">{bm.name}</span>
                    <span className="text-[10px] font-mono text-amber-400 px-1.5 py-0.5 rounded bg-amber-400/10 shrink-0">
                      ${(bm.listing.askingPrice / 1000).toFixed(0)}k
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-1">{bm.description}</p>
                </div>
                <span className="text-xs font-mono text-slate-400 shrink-0">Load →</span>
              </div>
            ))}
          </div>
        )}

        {/* URL Input */}
        {activeTab === 'url' && (
          <div className="space-y-3">
            <input
              type="url"
              value={inputUrl}
              onChange={(e) => setInputUrl(e.target.value)}
              placeholder="https://www.zillow.com/homedetails/..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-violet-500"
            />
            <button
              onClick={handleExtract}
              disabled={isLoading || !inputUrl}
              className="w-full py-2.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-medium text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5"
            >
              <Search className="w-3.5 h-3.5" />
              <span>{isLoading ? 'Extracting via Gemini Search...' : 'Extract Listing Facts'}</span>
            </button>
          </div>
        )}

        {/* Text Input */}
        {activeTab === 'text' && (
          <div className="space-y-3">
            <textarea
              rows={6}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Paste MLS listing export, Zillow remarks, agent phone/email, or FSBO text..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-violet-500"
            />
            <button
              onClick={handleExtract}
              disabled={isLoading || !inputText}
              className="w-full py-2.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-medium text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{isLoading ? 'Extracting...' : 'Parse Listing Text'}</span>
            </button>
          </div>
        )}

        {/* Image Input */}
        {activeTab === 'image' && (
          <div className="space-y-3">
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-slate-200"
            />
            {imagePreview && (
              <div className="w-full h-32 rounded border border-slate-700 overflow-hidden">
                <img src={imagePreview} alt="Preview" className="w-full h-full object-contain bg-black" />
              </div>
            )}
            <button
              onClick={handleExtract}
              disabled={isLoading || !imagePreview}
              className="w-full py-2.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-medium text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isLoading ? 'Scanning OCR with Gemini...' : 'Analyze Screenshot with Vision'}</span>
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 bg-rose-950/20 text-rose-300 text-xs rounded-lg flex items-center gap-2 border border-rose-800/40">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>
    </div>
  );
};
