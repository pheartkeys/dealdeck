import React, { useState } from 'react';
import { PropertyListing, StackData, ScoreBreakdown, PipelineRecord, DispositionListing } from '../types/deal';
import { ShoppingBag, Copy, Check, ShieldCheck, Share2, Award, ArrowUpRight, DollarSign } from 'lucide-react';

interface Stage11DispositionProps {
  listing: PropertyListing;
  stack: StackData;
  scoring: ScoreBreakdown;
  record: PipelineRecord;
  disposition: DispositionListing;
  onJumpToStage: (stage: number) => void;
}

export const Stage11Disposition: React.FC<Stage11DispositionProps> = ({
  listing,
  stack,
  scoring,
  record,
  disposition,
  onJumpToStage,
}) => {
  const [hasCopied, setHasCopied] = useState(false);

  // Generate anonymous members' marketplace listing markdown
  const marketplaceMarkdown = `# STACKS FOR SALE // WETHREE EXCLUSIVE MEMBERS MARKETPLACE

## ${listing.propertyType.toUpperCase()} — ${listing.city.toUpperCase()}, ${listing.state}
**Negotiated Acquisition Price:** $${stack.purchasePrice.toLocaleString()}  
**Capital Stack in Place:** ${stack.structure}  
**Upfront Capital Required:** $${stack.sellerDownPayment.toLocaleString()} Down Payment  
**Carried Note Balance:** $${stack.carriedPrincipal.toLocaleString()} @ ${stack.interestRate}% Interest  
**Monthly Debt Servicing:** $${stack.monthlyPayment.toLocaleString()}/month  
**Balloon Horizon:** ${Math.round(stack.balloonMonths / 12)} Years (${stack.balloonMonths} Months)

---

### WHY THIS IS A PRIME CREATIVE STACK:
• **Below-Market Debt Terms:** Locked seller note at ${stack.interestRate}% interest delivers immediate positive cash-flow spread without institutional banking red tape.
• **Turnkey Structure:** All initial title work, legal operating agreement, and seller carry agreements have been negotiated and cleared by WeThree.
• **Runway for Liquidity:** The ${Math.round(stack.balloonMonths / 12)}-year balloon provides ample time for long-term DSCR refinancing or portfolio equity harvest upon market appreciation.
• **Zero Prepayment Penalty:** End buyer retains full legal right to prepay or refinance note at any point without penalty.

---

### HOW TO CLAIM THIS DEAL:
1. **Submit LOI:** Authorized WeThree members must execute the standard non-binding assignment Letter of Intent.
2. **Escrow Deposit:** $5,000 earnest money deposit into designated closing escrow within 3 business days of acceptance.
3. **Chronological Backups:** Reservations are recorded in the exact order received; 1 backup position is maintained per property.

*CONFIDENTIALITY & ANONYMITY NOTICE: Specific street numbers, seller personal names, and seller direct contact details are kept strictly confidential by WeThree to protect transaction integrity until assigned.*`;

  const handleCopyMarketplace = () => {
    navigator.clipboard.writeText(marketplaceMarkdown);
    setHasCopied(true);
    setTimeout(() => setHasCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Stage Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-amber-400">
            Stage 11 of 11 · Disposition & Marketplace Syndication
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white mt-1">
            Buyer-Facing Summary: "Stacks For Sale"
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Syndicates the underwritten deal to WeThree's private members' marketplace. Highlights the turnkey capital stack and claim instructions with strict zero-disclosure of seller identity or direct contact details.
          </p>
        </div>

        <button
          onClick={handleCopyMarketplace}
          className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs rounded-lg transition-colors flex items-center gap-2 self-start sm:self-auto shrink-0 shadow-sm"
        >
          {hasCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>{hasCopied ? 'Copied Marketplace Listing' : 'Copy Listing Text'}</span>
        </button>
      </div>

      {/* Strict Anonymity & Compliance Callout */}
      <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Strict Anonymity Rule: No seller names, owner cell phones, or exact street identifiers are ever visible to marketplace buyers.</span>
        </div>
        <span className="text-[11px] font-mono text-emerald-400 shrink-0">Identity Shielded</span>
      </div>

      {/* FINISH: ONE-SCREEN EXECUTIVE DEAL SUMMARY COCKPIT */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-amber-500/30 rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-amber-400" />
            <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
              One-Screen Deal Desk Summary Cockpit
            </h2>
          </div>
          <span className="text-xs font-mono text-emerald-400 font-semibold px-2.5 py-1 rounded bg-emerald-500/10 border border-emerald-500/30">
            Pipeline Complete · Sourced to Disposition
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs font-mono">
          {/* Card 1: Score & Tier */}
          <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1">
            <div className="text-[10px] text-slate-500 uppercase tracking-wider">Score & Tier</div>
            <div className="text-2xl font-bold text-emerald-400">
              {scoring.totalScore}/10 · {scoring.tier}
            </div>
            <div className="text-[11px] text-slate-400 font-sans">
              Market: {listing.state} · DOM: {listing.dom}
            </div>
          </div>

          {/* Card 2: Next Action */}
          <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1">
            <div className="text-[10px] text-slate-500 uppercase tracking-wider">Next Action</div>
            <div className="text-base font-bold text-amber-400 truncate">
              Await TC Settlement / Assign
            </div>
            <div className="text-[11px] text-slate-400 font-sans">
              Stage: LOI signed · Title opened
            </div>
          </div>

          {/* Card 3: Callback Commitment */}
          <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1">
            <div className="text-[10px] text-slate-500 uppercase tracking-wider">Firm Callback</div>
            <div className="text-base font-bold text-white">
              {record.callback || 'Tomorrow 3:20 PM'}
            </div>
            <div className="text-[11px] text-slate-400 font-sans">
              Follow-up logged in CRM & calendar
            </div>
          </div>

          {/* Card 4: Projected Fees ($8,750 Team / $26,250 Capital) */}
          <div className="p-4 bg-slate-950/80 rounded-xl border border-amber-500/30 space-y-1">
            <div className="text-[10px] text-amber-400 uppercase tracking-wider">Projected Fee (25%)</div>
            <div className="text-2xl font-bold text-amber-400">$8,750</div>
            <div className="text-[11px] text-slate-400 font-sans">
              Total Spread: $35,000 (Capital: $26,250)
            </div>
          </div>
        </div>
      </div>

      {/* Marketplace "Stacks For Sale" Card Viewport */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-800/40 border-b border-slate-800 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-amber-400" />
            <span className="font-semibold text-white">
              Members' Marketplace Preview (Stacks For Sale)
            </span>
          </div>
          <span className="text-[11px] font-mono text-emerald-400">Available to WeThree Network</span>
        </div>

        <div className="p-6 space-y-6 text-xs">
          {/* Card Header & Price Pill */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-800 pb-5">
            <div>
              <span className="text-[11px] font-mono text-amber-400 uppercase tracking-wider">
                {disposition.marketLocation} · {listing.propertyType}
              </span>
              <h2 className="text-lg font-bold text-white mt-1">
                {disposition.headline}
              </h2>
            </div>
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 text-right shrink-0">
              <span className="text-[10px] text-slate-500 uppercase font-mono block">Acquisition Price</span>
              <span className="text-xl font-bold text-white font-mono block">
                ${disposition.negotiatedPrice.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Underwritten Capital Stack Highlights */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-500 uppercase block">Structure</span>
              <span className="font-bold text-amber-400 mt-1 block">{stack.structure}</span>
            </div>
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-500 uppercase block">Down Payment</span>
              <span className="font-bold text-white mt-1 block">${disposition.downPaymentInPlace.toLocaleString()}</span>
            </div>
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-500 uppercase block">Carried Principal</span>
              <span className="font-bold text-white mt-1 block">${disposition.sellerCarryAmount.toLocaleString()}</span>
            </div>
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-500 uppercase block">Terms</span>
              <span className="font-bold text-emerald-400 mt-1 block">
                ${disposition.monthlyPayment.toLocaleString()}/mo · {disposition.balloonYears} Yrs
              </span>
            </div>
          </div>

          {/* Why It's a Good Deal */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-white uppercase font-mono tracking-wider">
              Investment Thesis & Stack Highlights
            </h3>
            <ul className="space-y-1.5 text-slate-300 pl-5 list-disc">
              {disposition.dealHighlights.map((hl, i) => (
                <li key={i}>{hl}</li>
              ))}
            </ul>
          </div>

          {/* How to Claim It */}
          <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
            <h3 className="text-xs font-semibold text-amber-400 uppercase font-mono tracking-wider">
              How a Member Claims This Deal
            </h3>
            <p className="text-slate-300 leading-relaxed">
              {disposition.claimInstructions}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
