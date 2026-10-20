import React, { useState } from 'react';
import { PropertyListing, StackData, LoiData } from '../types/deal';
import { saveLoiToGoogleDoc } from '../services/workspaceService';
import { User } from 'firebase/auth';
import { FileText, Copy, Check, Download, ArrowRight, ExternalLink, Printer } from 'lucide-react';

interface Stage9LoiProps {
  listing: PropertyListing;
  stack: StackData;
  loi: LoiData;
  currentUser: User | null;
  onUpdateLoi: (updates: Partial<LoiData>) => void;
  onProceedToNext: () => void;
}

export const Stage9Loi: React.FC<Stage9LoiProps> = ({
  listing,
  stack,
  loi,
  currentUser,
  onUpdateLoi,
  onProceedToNext,
}) => {
  const [isSavingDoc, setIsSavingDoc] = useState(false);
  const [docUrl, setDocUrl] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [hasCopied, setHasCopied] = useState(false);

  const fullLoiText = `LETTER OF INTENT TO PURCHASE REAL PROPERTY

Date: ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
From: ${loi.buyerName}
To: ${listing.contactName || 'Property Owner'} (hereby “the Property Owners”)

This Letter of Intent summarizes the proposed terms by ${loi.buyerName} (hereby “the Buyer”) purchasing the property located at ${loi.propertyAddress} (hereby “the Property”). The transaction will utilize a creative financing approach designed to provide you, (hereby “the Property Owners”), with a large immediate downpayment and long-term income on your equity, while allowing us, as the buyer, to structure the purchase in a financially efficient manner.

The closing will be facilitated by a licensed title company, escrow agent, or closing attorney (hereby “the Closing Agent”), and all funds will be disbursed at the close of escrow in accordance with mutually agreed-upon instructions contained in a definitive state approved Purchase and Sale Agreement (“PSA”).

The transaction will occur in two distinct stages:

First Stage (All Cash Closing)
At the initial all-cash closing, the Buyer will bring the full purchase price in cash. The Buyer intends to obtain a DSCR loan at ${stack.dscrLtvPercent}% loan-to-value (LTV) to reimburse a portion of the funds following this close. The Purchase and Sale Agreement and its incorporated escrow instructions shall direct the Closing Agent to hold funds in escrow until the second leg of the transaction is completed. The close will be contingent on the Property appraising at or above the agreed-upon purchase price. The Buyer will close escrow, and the title insurer will issue a title policy insuring the Buyer’s interest in the Property after this first leg, with all associated title insurance premiums and related closing costs borne by the Buyer.

Second Stage (Seller-Financing / Installment Sale)
Following the close of escrow and completion of the first leg, the immediate second leg of the transaction is opened pursuant to detailed escrow instructions in the Purchase and Sale Agreement. The Closing Agent shall disburse the Seller’s agreed-upon down payment, and instead of recording a Deed of Trust/Mortgage and Promissory Note, the Seller’s remaining equity will be secured through the Buyer’s LLC operating agreement, naming the Seller as a minority equity partner. In the event of a default, this structure entitles the Seller to obtain 100% ownership of the LLC, thereby regaining full control of the Property without the need for foreclosure. The Seller-financed portion shall still be structured as an installment sale, providing ongoing, tax-advantaged income while simultaneously reducing the Seller’s immediate tax burden.

Proposed Terms
1. Purchase Price
Total purchase price: $${loi.purchasePrice.toLocaleString()}, subject to appraisal(s).

2. Financing Structure
• $${loi.downPayment.toLocaleString()} down payment to the seller.
• $${loi.carriedAmount.toLocaleString()} will be carried by the seller in a preferred equity minority partnership / note.

3. Transaction Mechanics
• Initial Closing: At closing, the $${loi.downPayment.toLocaleString()} down payment is made to the Seller. Additionally, Buyer will pay all reasonable closing costs associated with the sale.
• Buyer will pay all closing costs.

4. Seller-Equity Terms
• Principal Balance: $${loi.carriedAmount.toLocaleString()}.
• Terms: Monthly payments in the amount of $${loi.monthlyPayment.toLocaleString()} for the duration of the term at ${loi.interestRate}% interest.
• Balloon Payment for Remaining Balance: Any remaining balance shall be due in full no later than (${Math.round(loi.balloonMonths / 12)}) years from the date of closing.

5. Buyer Responsibilities
• As-Is Purchase: The Property shall be conveyed in its current condition, “AS IS, WHERE IS,” with all faults, and without any obligation on the Seller to perform repairs, provide credits, or make concessions.
• Due Diligence Period: ${loi.dueDiligenceDays} days.
• Close of Escrow: No later than ${loi.closeOfEscrowDays} days following due diligence expiration.
• Agent Commissions: Buyer pays all real estate brokerage commissions at closing on HUD-1.

Non-Binding Intent
This Letter of Intent is provided solely as an outline and for the purpose of facilitating further discussion. Except as may be otherwise agreed in writing, this LOI is non-binding. Neither Party shall be legally obligated to proceed unless and until both Parties execute a definitive State-approved PSA.

Governing Law
This LOI and subsequent agreements will be governed by the laws of the State of ${listing.state}.

Acknowledgment and Agreement

SELLER:
Signature: _________________________________________
Printed Name: ${listing.contactName || 'Seller of Record'}
Date: ________________________

BUYER:
Signature: _________________________________________
Printed Name: Gary or Pete (Principal, WeThree LLC)
Date: ________________________`;

  const handleSaveToGoogleDoc = async () => {
    setIsSavingDoc(true);
    setSaveStatus(null);
    try {
      const res = await saveLoiToGoogleDoc(loi, fullLoiText);
      setDocUrl(res.url);
      setSaveStatus('LOI saved to Google Doc successfully!');
    } catch (err: any) {
      setSaveStatus(`Doc error: ${err?.message || 'Could not save to Google Doc. Connect Workspace first.'}`);
    } finally {
      setIsSavingDoc(false);
    }
  };

  const handleCopyText = () => {
    navigator.clipboard.writeText(fullLoiText);
    setHasCopied(true);
    setTimeout(() => setHasCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Stage Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-amber-400">
            Stage 9 of 11 · Letter of Intent (LOI)
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white mt-1">
            WeThree Non-Binding Letter of Intent
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Populates WeThree's 5-page legal creative LOI. Vesting: "WeThree LLC and/or assigns". Signatures are left blank for Principals Gary or Pete.
          </p>
        </div>

        <button
          onClick={onProceedToNext}
          className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs rounded-lg transition-colors flex items-center gap-2 self-start sm:self-auto shrink-0 shadow-sm"
        >
          <span>Proceed to Stage 10: TC Handoff</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-900 border border-slate-800 rounded-xl">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <span className="font-semibold text-white">Vesting:</span>
          <span className="font-mono text-amber-300">{loi.buyerName}</span>
          <span>·</span>
          <span className="text-slate-400">Non-Binding</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopyText}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 border border-slate-700"
          >
            {hasCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{hasCopied ? 'Copied Full LOI' : 'Copy Text'}</span>
          </button>

          <button
            onClick={handlePrint}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 border border-slate-700"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / PDF</span>
          </button>

          <button
            onClick={handleSaveToGoogleDoc}
            disabled={isSavingDoc || !currentUser}
            title={!currentUser ? 'Connect Google Workspace first' : ''}
            className="px-3.5 py-1.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{isSavingDoc ? 'Saving Document...' : 'Save as Google Doc'}</span>
          </button>
        </div>
      </div>

      {saveStatus && (
        <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg text-xs flex items-center justify-between text-slate-200">
          <span>{saveStatus}</span>
          {docUrl && (
            <a
              href={docUrl}
              target="_blank"
              rel="noreferrer"
              className="text-violet-400 hover:underline flex items-center gap-1 font-medium ml-4 shrink-0"
            >
              <span>Open in Google Docs</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      )}

      {/* LOI Document Viewport (Formatted for printing and review) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 sm:p-12 shadow-xl max-w-4xl mx-auto space-y-6 text-slate-200 font-serif leading-relaxed">
        {/* Document Header */}
        <div className="text-center pb-6 border-b border-slate-800 space-y-1 font-sans">
          <div className="text-lg font-bold tracking-tight text-white">
            WETHREE LLC
          </div>
          <div className="text-xs text-slate-400 tracking-wider uppercase font-mono">
            Letter of Intent to Purchase Real Property
          </div>
          <div className="text-xs text-slate-500 font-mono pt-1">
            Date: {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
          </div>
        </div>

        {/* Parties */}
        <div className="space-y-1 text-xs font-sans text-slate-300">
          <div><strong className="text-white">BUYER:</strong> {loi.buyerName}</div>
          <div><strong className="text-white">SELLER:</strong> {listing.contactName || 'Property Owner of Record'}</div>
          <div><strong className="text-white">PROPERTY:</strong> {loi.propertyAddress}</div>
        </div>

        {/* Core Terms Callout Grid */}
        <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 font-sans grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <div className="text-[10px] text-slate-500 font-mono uppercase">Purchase Price</div>
            <div className="text-sm font-bold text-white font-mono">${loi.purchasePrice.toLocaleString()}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 font-mono uppercase">Down Payment</div>
            <div className="text-sm font-bold text-amber-400 font-mono">${loi.downPayment.toLocaleString()}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 font-mono uppercase">Monthly Payment</div>
            <div className="text-sm font-bold text-white font-mono">${loi.monthlyPayment.toLocaleString()}/mo</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 font-mono uppercase">Balloon Maturity</div>
            <div className="text-sm font-bold text-white font-mono">{Math.round(loi.balloonMonths / 12)} Years</div>
          </div>
        </div>

        {/* Legal Text Sections */}
        <div className="space-y-4 text-xs text-slate-300">
          <p>
            This Letter of Intent summarizes proposed terms for the acquisition of <strong>{loi.propertyAddress}</strong>. Closing will be facilitated through an insured, licensed title company or closing attorney, with title insurance premiums and closing costs covered by Buyer.
          </p>

          <div>
            <h2 className="font-sans font-bold text-white text-xs uppercase tracking-wide">
              Two-Stage Transaction Mechanics
            </h2>
            <p className="mt-1">
              <strong>Stage 1 (Cash / Debt Payoff Close):</strong> Buyer will close in cash / senior DSCR financing at {stack.dscrLtvPercent}% LTV, clearing recorded senior debt and funding closing escrow. Title policy issued to Buyer.
            </p>
            <p className="mt-1">
              <strong>Stage 2 (Seller Financing / Preferred Equity):</strong> Seller’s down payment ($${loi.downPayment.toLocaleString()}) disbursed, and remaining equity balance ($${loi.carriedAmount.toLocaleString()}) secured via Deed of Trust / LLC operating agreement with default recovery rights.
            </p>
          </div>

          <div>
            <h2 className="font-sans font-bold text-white text-xs uppercase tracking-wide">
              Buyer & Seller Commitments
            </h2>
            <p className="mt-1">
              • <strong>As-Is Condition:</strong> Property conveyed 100% "AS IS, WHERE IS" with all faults. Zero repair credits demanded.
            </p>
            <p className="mt-1">
              • <strong>Timelines:</strong> 15-day Inspection / Due Diligence period; 30-day Close of Escrow.
            </p>
            <p className="mt-1">
              • <strong>Brokerage Commissions:</strong> Buyer covers 100% of agreed real estate agent commissions on HUD-1 at closing.
            </p>
          </div>

          <div className="p-3 bg-slate-950/80 rounded border border-slate-800 text-[11px] text-slate-400">
            <strong>Non-Binding Status:</strong> This Letter of Intent is solely an outline for discussion and is non-binding upon both parties until a definitive State-approved Purchase and Sale Agreement (PSA) is executed.
          </div>
        </div>

        {/* Blank Signature Lines for Gary or Pete */}
        <div className="pt-8 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-8 font-sans text-xs">
          <div className="space-y-3">
            <div className="text-slate-400 font-medium">SELLER ACKNOWLEDGMENT</div>
            <div className="border-b border-slate-700 h-8" />
            <div className="text-slate-400 text-[11px]">
              Signature: {listing.contactName || 'Seller of Record'}
            </div>
            <div className="text-slate-500 text-[10px]">Date: ________________________</div>
          </div>

          <div className="space-y-3">
            <div className="text-slate-400 font-medium">BUYER (WETHREE LLC)</div>
            <div className="border-b border-slate-700 h-8" />
            <div className="text-slate-400 text-[11px]">
              Signature: <span className="text-amber-400 font-semibold">{loi.signatoryGaryOrPete}</span>
            </div>
            <div className="text-slate-500 text-[10px]">Date: ________________________</div>
          </div>
        </div>
      </div>
    </div>
  );
};
