import React from 'react';
import { FullDealSession } from '../types/deal';
import { Printer, X, Download, ShieldCheck, Building2, CheckCircle2, Calculator } from 'lucide-react';

interface PrintableDealSummaryProps {
  session: FullDealSession;
  isOpen: boolean;
  onClose: () => void;
}

export const PrintableDealSummary: React.FC<PrintableDealSummaryProps> = ({
  session,
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  const { listing, scoring, stack, call1, pipelineRecord, tcHandoff } = session;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      {/* Container */}
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-4xl max-h-[95vh] overflow-y-auto shadow-2xl flex flex-col">
        {/* Action Header (Hidden in Print) */}
        <div className="p-4 sm:px-6 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-4 sticky top-0 z-10 print:hidden">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono uppercase tracking-wider text-amber-400 font-bold">
              Printable Deal Dossier & Executive Summary
            </span>
            <span className="text-xs text-slate-400">· Offline Review</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold rounded-lg transition-colors flex items-center gap-2 shadow-sm"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save as PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Paper Canvas */}
        <div className="p-8 sm:p-12 text-slate-900 bg-white min-h-[1056px] space-y-6 font-sans print:m-0 print:p-8 print:shadow-none print:w-full">
          {/* Header Bar */}
          <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-black tracking-tight text-slate-900 font-sans">
                  WETHREE
                </span>
                <span className="text-xs font-mono px-2 py-0.5 bg-slate-100 rounded text-slate-600 border border-slate-200">
                  DEAL DESK
                </span>
              </div>
              <p className="text-xs text-slate-600 font-mono mt-0.5">
                Creative Real Estate Acquisition Underwriting Dossier · WeThree LLC
              </p>
            </div>

            <div className="text-right font-mono text-xs text-slate-600 space-y-0.5">
              <div>Lead ID: <strong className="text-slate-900">{pipelineRecord.leadId}</strong></div>
              <div>Date: {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
              <div>Status: <strong className="text-emerald-700 uppercase">{pipelineRecord.pipelineStage}</strong></div>
            </div>
          </div>

          {/* Asset Headline & Pricing Banner */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">
                Target Property Address
              </div>
              <h1 className="text-lg font-bold text-slate-900">
                {listing.address}, {listing.city}, {listing.state} {listing.zip}
              </h1>
              <div className="text-xs text-slate-600 font-mono">
                {listing.propertyType} · {listing.beds ?? '–'} Beds · {listing.baths ?? '–'} Baths · {listing.sqft ? `${listing.sqft.toLocaleString()} SqFt` : '– SqFt'}
              </div>
            </div>

            <div className="text-right font-mono space-y-0.5 shrink-0 border-t sm:border-t-0 sm:border-l border-slate-200 pt-2 sm:pt-0 sm:pl-6">
              <div className="text-[10px] text-slate-500 uppercase">Underwritten Purchase Price</div>
              <div className="text-2xl font-black text-slate-900">${stack.purchasePrice.toLocaleString()}</div>
              <div className="text-[11px] text-slate-500">
                Asking: ${listing.askingPrice.toLocaleString()} · DOM: {listing.dom}
              </div>
            </div>
          </div>

          {/* 2-Column: Matrix Score & Counterparty Dossier */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            {/* Matrix Score Card */}
            <div className="border border-slate-200 rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="font-bold text-slate-900 uppercase font-mono tracking-wider text-[11px]">
                  Matrix Lead Score: {scoring.totalScore}/10
                </span>
                <span className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] ${
                  scoring.tier === 'Tier 1'
                    ? 'bg-emerald-100 text-emerald-800'
                    : scoring.tier === 'Secondary'
                    ? 'bg-violet-100 text-violet-800'
                    : 'bg-rose-100 text-rose-800'
                }`}>
                  {scoring.tier}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                <div>Market: <strong>+{scoring.marketScore}/2</strong> ({listing.state})</div>
                <div>Listing Age: <strong>+{scoring.ageScore}/2</strong> ({listing.dom}d)</div>
                <div>Equity: <strong>+{scoring.equityScore}/2</strong> ({scoring.equityPercent ?? 'unk'}%)</div>
                <div>Terms Signal: <strong>+{scoring.termsScore}/2</strong></div>
                <div className="col-span-2">Price Band: <strong>+{scoring.priceScore}/2</strong> (${(listing.askingPrice/1000).toFixed(0)}k)</div>
              </div>
            </div>

            {/* Counterparty & Routing */}
            <div className="border border-slate-200 rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="font-bold text-slate-900 uppercase font-mono tracking-wider text-[11px]">
                  Contact: {listing.contactRole}
                </span>
                <span className="text-slate-500 font-mono text-[10px]">
                  Callback: {pipelineRecord.callback}
                </span>
              </div>

              <div className="space-y-1 text-slate-700">
                <div>Name: <strong className="text-slate-900">{listing.contactName}</strong></div>
                <div>Phone: <strong className="font-mono text-slate-900">{listing.contactPhone}</strong></div>
                <div>Email: <span className="font-mono">{listing.contactEmail}</span></div>
                <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                  Commission: 100% Protected on HUD-1 on day one
                </div>
              </div>
            </div>
          </div>

          {/* Complete Capital Stack Underwriting Breakdown */}
          <div className="border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="font-bold text-slate-900 uppercase font-mono tracking-wider text-[11px]">
                Underwritten Capital Stack Structure ({stack.structure})
              </span>
              <span className="font-mono text-xs font-bold text-emerald-800">
                Upfront Cash Payout: ${stack.upfrontToSeller.toLocaleString()}
              </span>
            </div>

            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 font-mono text-[10px] uppercase border-b border-slate-200">
                <tr>
                  <th className="py-1.5 px-2">Stack Component</th>
                  <th className="py-1.5 px-2 text-right">Amount ($)</th>
                  <th className="py-1.5 px-2 text-right">% of Price</th>
                  <th className="py-1.5 px-2">Terms & Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-slate-800">
                <tr>
                  <td className="py-1.5 px-2 font-medium">Purchase Price</td>
                  <td className="py-1.5 px-2 text-right font-bold">${stack.purchasePrice.toLocaleString()}</td>
                  <td className="py-1.5 px-2 text-right">100.0%</td>
                  <td className="py-1.5 px-2 text-slate-600 font-sans">Agreed acquisition baseline</td>
                </tr>
                {stack.underlyingDebtPayoff > 0 && (
                  <tr>
                    <td className="py-1.5 px-2 text-rose-800">Senior Debt Payoff</td>
                    <td className="py-1.5 px-2 text-right font-bold text-rose-800">${stack.underlyingDebtPayoff.toLocaleString()}</td>
                    <td className="py-1.5 px-2 text-right text-rose-800">
                      {((stack.underlyingDebtPayoff / stack.purchasePrice) * 100).toFixed(1)}%
                    </td>
                    <td className="py-1.5 px-2 text-slate-600 font-sans">Cleared at 1st cash close</td>
                  </tr>
                )}
                <tr>
                  <td className="py-1.5 px-2 text-amber-800 font-medium">Seller Down Payment</td>
                  <td className="py-1.5 px-2 text-right font-bold text-amber-800">${stack.sellerDownPayment.toLocaleString()}</td>
                  <td className="py-1.5 px-2 text-right text-amber-800">
                    {((stack.sellerDownPayment / stack.purchasePrice) * 100).toFixed(1)}%
                  </td>
                  <td className="py-1.5 px-2 text-slate-600 font-sans">Funded via DSCR rental loan at {stack.dscrLtvPercent}% LTV</td>
                </tr>
                <tr>
                  <td className="py-1.5 px-2 text-emerald-800 font-medium">Seller Carried Note</td>
                  <td className="py-1.5 px-2 text-right font-bold text-emerald-800">${stack.carriedPrincipal.toLocaleString()}</td>
                  <td className="py-1.5 px-2 text-right text-emerald-800">
                    {((stack.carriedPrincipal / stack.purchasePrice) * 100).toFixed(1)}%
                  </td>
                  <td className="py-1.5 px-2 text-slate-600 font-sans">
                    ${stack.monthlyPayment.toLocaleString()}/mo @ {stack.interestRate}% · {Math.round(stack.balloonMonths / 12)} Yr Balloon
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-700 font-mono">
              <strong>Precedent Formula Proof:</strong> Upfront Payout = Down Payment (${stack.sellerDownPayment.toLocaleString()}) + [{stack.balloonMonths} Mos × ${stack.monthlyPayment.toLocaleString()}/mo] = <strong>${stack.upfrontToSeller.toLocaleString()}</strong> cash wired at closing.
            </div>
          </div>

          {/* Underwriting Notes & Questionnaire Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="border border-slate-200 rounded-xl p-3.5 space-y-1">
              <span className="font-bold text-slate-900 uppercase font-mono text-[10px] block">
                Condition & Fact-Finding Highlights
              </span>
              <p className="text-slate-600 text-[11px] leading-relaxed">
                {call1.conditionNotes || 'Property finishes serviceable. Sold 100% "AS IS, WHERE IS" without repair credits.'}
              </p>
              <p className="text-slate-600 text-[11px] leading-relaxed pt-1">
                <strong>Seller Motivation:</strong> {call1.sellerWhySold || 'Conventional listing timed out; seeking clean terms exit.'}
              </p>
            </div>

            <div className="border border-slate-200 rounded-xl p-3.5 space-y-1">
              <span className="font-bold text-slate-900 uppercase font-mono text-[10px] block">
                Projected Wholesale Economics ($35k Standard)
              </span>
              <div className="font-mono text-[11px] space-y-0.5 text-slate-700">
                <div>Gross Projected Assignment Fee: <strong>${tcHandoff.projectedFeeTotal.toLocaleString()}</strong></div>
                <div>WeThree Team Payout (25%): <strong className="text-emerald-700">${tcHandoff.teamShare.toLocaleString()}</strong> (Projected)</div>
                <div>WeThree Capital Payout (75%): <strong>${tcHandoff.hkvShare.toLocaleString()}</strong> (Projected)</div>
              </div>
              <p className="text-[10px] text-slate-500 pt-1 font-mono">
                *Fees are strictly projected; earned upon title closing.
              </p>
            </div>
          </div>

          {/* Document Footer & Authorization */}
          <div className="pt-4 border-t-2 border-slate-900 flex items-center justify-between text-[10px] font-mono text-slate-500">
            <div>WeThree Acquisitions Desk · Branson, MO · (417) 555-0100</div>
            <div>Authorized for Confidential Offline Review Only</div>
          </div>
        </div>
      </div>
    </div>
  );
};
