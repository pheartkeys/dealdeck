import React, { useState } from 'react';
import { PropertyListing, StackData, LoiData, TcHandoffData, QuestionnaireAnswer, Call1Data } from '../types/deal';
import { createGmailDraft } from '../services/workspaceService';
import { User } from 'firebase/auth';
import { Mail, DollarSign, Check, Copy, ArrowRight, ShieldCheck, ExternalLink, Send } from 'lucide-react';

interface Stage10TcHandoffProps {
  listing: PropertyListing;
  stack: StackData;
  loi: LoiData;
  call1: Call1Data;
  questionnaire: QuestionnaireAnswer[];
  tcHandoff: TcHandoffData;
  currentUser: User | null;
  onUpdateTcHandoff: (updates: Partial<TcHandoffData>) => void;
  onProceedToNext: () => void;
}

export const Stage10TcHandoff: React.FC<Stage10TcHandoffProps> = ({
  listing,
  stack,
  loi,
  call1,
  questionnaire,
  tcHandoff,
  currentUser,
  onUpdateTcHandoff,
  onProceedToNext,
}) => {
  const [isDraftingGmail, setIsDraftingGmail] = useState(false);
  const [gmailStatus, setGmailStatus] = useState<string | null>(null);
  const [hasCopied, setHasCopied] = useState(false);

  // Fee split calculation
  const totalProjected = tcHandoff.projectedFeeTotal; // $35,000
  const teamCut = tcHandoff.teamShare; // 25% = $8,750
  const hkvCut = tcHandoff.hkvShare;   // 75% = $26,250
  const isAgentCommissionProtected = call1.agentCommissionProtected;

  const structuredEmailBody = `ATTN: WeThree Transaction Coordination Team (tc@wethree.com)

RE: NEW UNDERWRITTEN CONTRACT HANDOFF — ${listing.address}, ${listing.city}, ${listing.state}

Team,

Please open escrow for the following newly signed acquisition file under WeThree LLC:

1. PROPERTY & SELLER CONTACT:
• Property Address: ${listing.address}, ${listing.city}, ${listing.state} ${listing.zip}
• Counterparty Role: ${listing.contactRole}
• Contact Name: ${listing.contactName}
• Contact Phone: ${listing.contactPhone}
• Contact Email: ${listing.contactEmail}

2. THE AGREED CAPITAL STACK:
• Structure: ${stack.structure}
• Purchase Price: $${stack.purchasePrice.toLocaleString()}
• Underlying Debt Payoff at 1st Close: $${stack.underlyingDebtPayoff.toLocaleString()}
• Seller Down Payment: $${stack.sellerDownPayment.toLocaleString()}
• Carried Principal Note: $${stack.carriedPrincipal.toLocaleString()} (${stack.interestRate}% interest)
• Monthly Payment to Seller: $${stack.monthlyPayment.toLocaleString()}/mo
• Balloon Horizon: ${Math.round(stack.balloonMonths / 12)} Years (${stack.balloonMonths} months)
• Upfront Liquid Capital Wire: $${stack.upfrontToSeller.toLocaleString()}

3. QUESTIONNAIRE & FACT-FINDING SUMMARY:
${questionnaire.map((q, i) => `• ${i + 1}. ${q.question}: ${q.answer || 'Completed'}`).join('\n')}

4. CALL 1 & CALL 2 NOTES:
• Condition: ${call1.conditionNotes}
• Seller Motivation: ${call1.sellerWhySold}
• Commission Status: ${isAgentCommissionProtected ? '100% Retail Broker Commission Protected on HUD-1' : 'Direct Owner Transaction'}

5. PROJECTED TRANSACTION ECONOMICS:
• Projected Assignment Fee: $${totalProjected.toLocaleString()} (PROJECTED, NEVER EARNED)
• WeThree Acquisitions Team Split (25%): $${teamCut.toLocaleString()} (Projected)
• WeThree Platform Split (75%): $${hkvCut.toLocaleString()} (Projected)

Attached: Signed Non-Binding Letter of Intent (LOI) & Preliminary Title Request.

Best regards,

Acquisitions Desk | WeThree
Branson, Missouri`;

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(structuredEmailBody);
    setHasCopied(true);
    setTimeout(() => setHasCopied(false), 2000);
  };

  const handleCreateGmailDraft = async () => {
    setIsDraftingGmail(true);
    setGmailStatus(null);
    try {
      await createGmailDraft({
        ...tcHandoff,
        emailBody: structuredEmailBody,
      });
      setGmailStatus('Draft email created in your Gmail account! Check your Gmail Drafts folder.');
    } catch (err: any) {
      setGmailStatus(`Draft error: ${err?.message || 'Could not create Gmail draft. Connect Google Workspace first.'}`);
    } finally {
      setIsDraftingGmail(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Stage Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-amber-400">
            Stage 10 of 11 · Transaction Coordinator Handoff
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white mt-1">
            Handoff to WeThree Transaction Coordinator (TC)
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Tenders the agreed file, executed LOI, call notes, and capital stack to WeThree's TC. Sets Pipeline Stage to <span className="font-mono text-emerald-400">LOI signed</span> and ledgers the projected 25% / 75% fee distribution.
          </p>
        </div>

        <button
          onClick={onProceedToNext}
          className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs rounded-lg transition-colors flex items-center gap-2 self-start sm:self-auto shrink-0 shadow-sm"
        >
          <span>Proceed to Stage 11: Member Disposition</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Fee Accounting Card — 25% Team / 75% WeThree Split (Projected, Never Earned) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-amber-400" />
            <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
              Projected Assignment Fee Distribution Ledger
            </h2>
          </div>
          <span className="text-[11px] font-mono text-amber-400 font-semibold px-2 py-0.5 rounded bg-amber-400/10 border border-amber-400/30">
            *RULE: Projected, Never Earned
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
          <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
            <div className="text-[10px] text-slate-500 uppercase tracking-wider">Gross Assignment Spread</div>
            <div className="text-2xl font-bold text-white">${totalProjected.toLocaleString()}</div>
            <div className="text-[11px] text-slate-400 font-sans">Standard wholesale fee target</div>
          </div>

          <div className="p-4 bg-slate-950 rounded-xl border border-emerald-500/30 space-y-1">
            <div className="text-[10px] text-emerald-400 uppercase tracking-wider">WeThree Team Cut (25%)</div>
            <div className="text-2xl font-bold text-emerald-400">${teamCut.toLocaleString()}</div>
            <div className="text-[11px] text-slate-400 font-sans">Acquisition specialist payout (Projected)</div>
          </div>

          <div className="p-4 bg-slate-950 rounded-xl border border-amber-500/30 space-y-1">
            <div className="text-[10px] text-amber-400 uppercase tracking-wider">WeThree Platform Cut (75%)</div>
            <div className="text-2xl font-bold text-amber-400">${hkvCut.toLocaleString()}</div>
            <div className="text-[11px] text-slate-400 font-sans">Closing, debt syndication, balance sheet</div>
          </div>
        </div>

        <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
          Accounting Notice: Fees are distributed upon title closing and funded assignment by the TC. Projections become earned income solely upon settlement statement disbursement.
        </p>
      </div>

      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-900 border border-slate-800 rounded-xl">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <span className="font-semibold text-white">Pipeline Stage:</span>
          <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono font-bold border border-emerald-500/30">
            LOI signed
          </span>
          <span>·</span>
          <span className="text-slate-400">Recipient: tc@wethree.com</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopyEmail}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 border border-slate-700"
          >
            {hasCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{hasCopied ? 'Copied TC Email' : 'Copy Email Body'}</span>
          </button>

          <button
            onClick={handleCreateGmailDraft}
            disabled={isDraftingGmail || !currentUser}
            title={!currentUser ? 'Connect Google Workspace first' : ''}
            className="px-3.5 py-1.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isDraftingGmail ? 'Creating Draft...' : 'Create Gmail Draft'}</span>
          </button>
        </div>
      </div>

      {gmailStatus && (
        <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg text-xs flex items-center justify-between text-slate-200">
          <span>{gmailStatus}</span>
          <a
            href="https://mail.google.com/mail/#drafts"
            target="_blank"
            rel="noreferrer"
            className="text-violet-400 hover:underline flex items-center gap-1 font-medium ml-4 shrink-0"
          >
            <span>Open Gmail Drafts</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      {/* Formatted TC Email Packet Viewport */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-800/40 border-b border-slate-800 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-amber-400" />
            <span className="font-semibold text-white">Transaction Coordinator Email Packet Preview</span>
          </div>
          <span className="font-mono text-slate-400 text-[11px]">Ready to dispatch</span>
        </div>

        <div className="p-5">
          <textarea
            rows={18}
            readOnly
            value={structuredEmailBody}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs font-mono text-slate-200 leading-relaxed focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
};
