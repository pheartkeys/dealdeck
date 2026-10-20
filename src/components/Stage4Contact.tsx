import React from 'react';
import { PropertyListing } from '../types/deal';
import { Phone, Mail, User, ShieldCheck, Search, ArrowRight, ExternalLink, HelpCircle, MapPin } from 'lucide-react';

interface Stage4ContactProps {
  listing: PropertyListing;
  onProceedToNext: () => void;
}

export const Stage4Contact: React.FC<Stage4ContactProps> = ({
  listing,
  onProceedToNext,
}) => {
  const isAgent = listing.contactRole === 'Agent';
  const hasPhone = listing.contactPhone && listing.contactPhone !== 'unknown';
  const hasEmail = listing.contactEmail && listing.contactEmail !== 'unknown';

  // County Assessor resource guidance based on state & county
  const countyGuidance = listing.state === 'MO'
    ? 'Taney / Stone County Assessor & Recorder of Deeds (Branson, MO jurisdiction)'
    : listing.state === 'TX'
    ? 'Bexar / Dallas / Harris County Appraisal District (CAD) public records'
    : listing.state === 'OK'
    ? 'Tulsa / Oklahoma County Assessor portal & land records'
    : listing.state === 'TN'
    ? 'Williamson / Knox County Register of Deeds & property assessment'
    : 'Local County Property Assessor & Clerk of Court deed records';

  return (
    <div className="space-y-6">
      {/* Stage Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-amber-400">
            Stage 4 of 11 · Contact Identification & Verified Sourcing
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white mt-1">
            Who to Call & Verified Contact Dossier
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Identifies the designated primary counterparty (Direct Owner or Listing Broker). Outlines confirmed verified facts and lists exact public record lookup sources for any missing contact points without guessing.
          </p>
        </div>

        <button
          onClick={onProceedToNext}
          className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs rounded-lg transition-colors flex items-center gap-2 self-start sm:self-auto shrink-0 shadow-sm"
        >
          <span>Proceed to Stage 5: Call 1 Script</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Primary Target Call Routing Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-slate-500 font-mono">
              Primary Counterparty Designation
            </span>
            <span className={`text-xs font-bold font-mono px-2 py-0.5 rounded ${
              isAgent
                ? 'bg-violet-500/10 text-violet-400 border border-violet-500/30'
                : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
            }`}>
              CALL: {isAgent ? 'LISTING AGENT / BROKER' : 'DIRECT PROPERTY OWNER'}
            </span>
          </div>

          <div className="flex items-start gap-3 pt-1">
            <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center text-slate-300 shrink-0">
              <User className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">{listing.contactName}</h2>
              <div className="text-xs text-slate-400">
                {isAgent ? (
                  <span>Licensed Real Estate Agent {listing.listingAgent?.brokerage ? `· ${listing.listingAgent.brokerage}` : ''}</span>
                ) : (
                  <span>Direct Property Titleholder / Expired Record Owner</span>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-800 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-500" />
                <span>Primary Phone:</span>
              </span>
              <span className={`font-mono font-medium ${hasPhone ? 'text-emerald-400' : 'text-amber-400'}`}>
                {hasPhone ? listing.contactPhone : 'Unknown (Action Required)'}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-500" />
                <span>Direct Email:</span>
              </span>
              <span className={`font-mono ${hasEmail ? 'text-slate-200' : 'text-slate-500'}`}>
                {hasEmail ? listing.contactEmail : 'Unknown (To uncover on call)'}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-400 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-500" />
                <span>Target Asset:</span>
              </span>
              <span className="text-slate-300 text-right truncate max-w-[200px]">
                {listing.address}, {listing.city}
              </span>
            </div>
          </div>
        </div>

        {/* What Is Known vs Missing */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-500 font-mono flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Verified Public Baseline</span>
          </div>

          <div className="space-y-2.5 text-xs text-slate-300">
            <div className="p-2.5 rounded bg-slate-950/60 border border-slate-800/80">
              <span className="font-semibold text-white block">Confirmed Listing Facts:</span>
              <span className="text-slate-400 text-[11px] mt-0.5 block">
                {listing.beds ?? 'Unknown'} beds, {listing.baths ?? 'Unknown'} baths, {listing.sqft?.toLocaleString() || 'Unknown'} sqft · Asking ${listing.askingPrice.toLocaleString()} · Listed {listing.dom} days.
              </span>
            </div>

            <div className="p-2.5 rounded bg-slate-950/60 border border-slate-800/80">
              <span className="font-semibold text-white block">Underlying Debt & Mortgage Payoff:</span>
              <span className="text-slate-400 text-[11px] mt-0.5 block">
                {listing.underlyingDebt !== null
                  ? `Recorded senior payoff is estimated at $${listing.underlyingDebt.toLocaleString()}. Must be confirmed via lender payoff letter.`
                  : 'Underlying mortgage debt is UNKNOWN. Rule: Never invent mortgage balances. Fact-finder must discover this on Call 1.'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Verified Skip-Trace & Public Record Lookup Guide */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-amber-400" />
            <h2 className="text-xs font-semibold text-white">
              Public Record & Skip-Trace Guidance (No Guessing Allowed)
            </h2>
          </div>
          <span className="text-[10px] font-mono text-slate-400">Strict Non-Hallucination Policy</span>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          If the owner's direct phone number or email address is absent, acquisitions specialists do not guess or dial unverified numbers. Check these verified records:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-xs">
          <div className="p-3 bg-slate-950 rounded-lg border border-slate-800/80 space-y-1">
            <span className="font-semibold text-amber-400 block">1. County Assessor & Deeds</span>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              {countyGuidance}. Lookup owner mailing address to verify if absentee or relocated.
            </p>
          </div>

          <div className="p-3 bg-slate-950 rounded-lg border border-slate-800/80 space-y-1">
            <span className="font-semibold text-amber-400 block">2. MLS & Brokerage Listing</span>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              If on-market, contact listing agent directly. Commissions are 100% protected and paid on HUD-1 at closing.
            </p>
          </div>

          <div className="p-3 bg-slate-950 rounded-lg border border-slate-800/80 space-y-1">
            <span className="font-semibold text-amber-400 block">3. NX Leads Expired Archive</span>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              Pull pre-skip-traced owner records with historical mortgage originations and verified mobile landline numbers.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
