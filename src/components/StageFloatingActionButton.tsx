import React, { useState, useEffect, useRef } from 'react';
import {
  Zap,
  X,
  FileText,
  Copy,
  RotateCcw,
  StickyNote,
  History,
  ChevronLeft,
  ChevronRight,
  Check,
  Layers,
  Send,
  Phone,
  HelpCircle,
  TrendingUp,
  Mail,
  Shield,
  Download,
  Share2,
} from 'lucide-react';
import { FullDealSession, PropertyListing, StackData } from '../types/deal';

const STAGE_META = [
  { num: 1, name: 'Sourcing & Triage', milestone: 'Sourcing & Triage' },
  { num: 2, name: 'Underwriting Score', milestone: 'Sourcing & Triage' },
  { num: 3, name: 'Pipeline Record', milestone: 'Fact-Finding & Outreach' },
  { num: 4, name: 'Contact Routing', milestone: 'Fact-Finding & Outreach' },
  { num: 5, name: 'Call 1 Fact-Finding', milestone: 'Fact-Finding & Outreach' },
  { num: 6, name: 'Seller Questionnaire', milestone: 'Structure & Negotiation' },
  { num: 7, name: 'Capital Stack Structuring', milestone: 'Structure & Negotiation' },
  { num: 8, name: 'Call 2 Precedent Pitch', milestone: 'Structure & Negotiation' },
  { num: 9, name: 'LOI Generation', milestone: 'Contract & Disposition' },
  { num: 10, name: 'TC Escrow Handoff', milestone: 'Contract & Disposition' },
  { num: 11, name: 'Disposition Marketplace', milestone: 'Contract & Disposition' },
];

interface StageFloatingActionButtonProps {
  currentStage: number;
  session: FullDealSession;
  onSelectStage: (stageNum: number) => void;
  onOpenPrintModal: () => void;
  onToggleNotes: () => void;
  onToggleAudit: () => void;
  onResetStage: (stageNum: number) => void;
  onUpdateStack?: (overrides: Partial<StackData>) => void;
  onUpdateListing?: (listing: PropertyListing) => void;
}

export const StageFloatingActionButton: React.FC<StageFloatingActionButtonProps> = ({
  currentStage,
  session,
  onSelectStage,
  onOpenPrintModal,
  onToggleNotes,
  onToggleAudit,
  onResetStage,
  onUpdateStack,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const stageMeta = STAGE_META.find((s) => s.num === currentStage) || STAGE_META[0];

  // Close on outside click or escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  };

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`Copied ${label} to clipboard`);
    } catch {
      // Fallback
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      showToast(`Copied ${label} to clipboard`);
    }
  };

  const handleCopyDealData = () => {
    const { listing, scoring, stack, call1 } = session;
    const summary = [
      `=== WETHREE DEAL DESK SUMMARY ===`,
      `Target: ${listing.address}, ${listing.city}, ${listing.state} ${listing.zip}`,
      `Current Stage: Stage ${currentStage} - ${stageMeta.name} (${stageMeta.milestone})`,
      `Asking Price: $${listing.askingPrice?.toLocaleString()} | Est. Value: $${listing.estValue?.toLocaleString()}`,
      `Underwriting Score: ${scoring.totalScore}/10 (${scoring.tier})`,
      `Structure: ${stack.structure}`,
      `Seller Down: $${stack.sellerDownPayment?.toLocaleString()}`,
      `Carried Principal: $${stack.carriedPrincipal?.toLocaleString()} @ ${stack.interestRate}%`,
      `Monthly Payment: $${stack.monthlyPayment?.toLocaleString()}/mo | Balloon: ${stack.balloonMonths} mo`,
      `Seller Contact: ${listing.contactName || 'N/A'} (${listing.contactPhone || 'N/A'}) - Role: ${listing.contactRole}`,
      `Why Selling: ${call1.sellerWhySold || 'Pending Call 1'}`,
      `Export Timestamp: ${new Date().toISOString()}`,
    ].join('\n');

    copyToClipboard(summary, 'Complete Deal Snapshot');
  };

  const handleResetStage = () => {
    onResetStage(currentStage);
    showToast(`Reset Stage ${currentStage} to baseline defaults`);
    setIsOpen(false);
  };

  // Stage-specific contextual actions
  const renderStageContextActions = () => {
    switch (currentStage) {
      case 1:
        return (
          <>
            <button
              onClick={() => copyToClipboard(session.listing.sourceUrl, 'Listing Source URL')}
              className="w-full text-left px-3 py-2 rounded-lg bg-slate-950/70 hover:bg-slate-800 text-slate-300 hover:text-white text-xs flex items-center justify-between transition-colors border border-slate-800/80"
            >
              <span className="flex items-center gap-2">
                <Copy className="w-3.5 h-3.5 text-amber-400" />
                <span>Copy Source URL</span>
              </span>
              <span className="text-[10px] text-slate-500 font-mono">Stage 1</span>
            </button>
            <button
              onClick={() => copyToClipboard(`${session.listing.address}, ${session.listing.city}, ${session.listing.state}`, 'Full Address')}
              className="w-full text-left px-3 py-2 rounded-lg bg-slate-950/70 hover:bg-slate-800 text-slate-300 hover:text-white text-xs flex items-center justify-between transition-colors border border-slate-800/80"
            >
              <span className="flex items-center gap-2">
                <Share2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Copy Address & Triage Notes</span>
              </span>
              <span className="text-[10px] text-slate-500 font-mono">Geocoded</span>
            </button>
          </>
        );
      case 2:
        return (
          <>
            <button
              onClick={() => {
                const breakdown = `Matrix Score: ${session.scoring.totalScore}/10 (${session.scoring.tier})\nMarket (${session.listing.state}): ${session.scoring.marketScore}/2\nAge/DOM (${session.listing.dom}d): ${session.scoring.ageScore}/2\nEquity: ${session.scoring.equityScore}/2\nTerms Signal: ${session.scoring.termsScore}/2\nPrice Bracket: ${session.scoring.priceScore}/2`;
                copyToClipboard(breakdown, 'Matrix Scoring Breakdown');
              }}
              className="w-full text-left px-3 py-2 rounded-lg bg-slate-950/70 hover:bg-slate-800 text-slate-300 hover:text-white text-xs flex items-center justify-between transition-colors border border-slate-800/80"
            >
              <span className="flex items-center gap-2">
                <Shield className="w-3.5 h-3.5 text-amber-400" />
                <span>Copy Matrix Scoring Breakdown</span>
              </span>
              <span className="text-[10px] text-amber-400 font-mono">{session.scoring.totalScore}/10</span>
            </button>
          </>
        );
      case 3:
        return (
          <>
            <button
              onClick={() => {
                const pipeData = JSON.stringify(session.pipelineRecord, null, 2);
                copyToClipboard(pipeData, 'Pipeline JSON Record');
              }}
              className="w-full text-left px-3 py-2 rounded-lg bg-slate-950/70 hover:bg-slate-800 text-slate-300 hover:text-white text-xs flex items-center justify-between transition-colors border border-slate-800/80"
            >
              <span className="flex items-center gap-2">
                <Copy className="w-3.5 h-3.5 text-indigo-400" />
                <span>Export Pipeline JSON Payload</span>
              </span>
              <span className="text-[10px] text-slate-500 font-mono">{session.pipelineRecord?.leadId}</span>
            </button>
          </>
        );
      case 4:
        return (
          <>
            <button
              onClick={() => {
                const contactData = `Contact: ${session.listing.contactName} (${session.listing.contactRole})\nPhone: ${session.listing.contactPhone}\nEmail: ${session.listing.contactEmail}\nBrokerage: ${session.listing.listingAgent?.brokerage || 'Direct'}`;
                copyToClipboard(contactData, 'Contact Routing Info');
              }}
              className="w-full text-left px-3 py-2 rounded-lg bg-slate-950/70 hover:bg-slate-800 text-slate-300 hover:text-white text-xs flex items-center justify-between transition-colors border border-slate-800/80"
            >
              <span className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-emerald-400" />
                <span>Copy Broker & Agent Phone / Email</span>
              </span>
              <span className="text-[10px] text-slate-500 font-mono">{session.listing.contactRole}</span>
            </button>
          </>
        );
      case 5:
        return (
          <>
            <button
              onClick={() => {
                const scriptSummary = `Call 1 Fact-Finding: Address ${session.listing.address}\nAsking: $${session.listing.askingPrice?.toLocaleString()}\nDiscovered Debt: $${session.call1.discoveredDebt?.toLocaleString() || 'Unknown'}\nWhy Selling: ${session.call1.sellerWhySold || 'Unrecorded'}\nCallback: ${session.call1.callbackDate} at ${session.call1.callbackTime}`;
                copyToClipboard(scriptSummary, 'Call 1 Discovery Log');
              }}
              className="w-full text-left px-3 py-2 rounded-lg bg-slate-950/70 hover:bg-slate-800 text-slate-300 hover:text-white text-xs flex items-center justify-between transition-colors border border-slate-800/80"
            >
              <span className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-amber-400" />
                <span>Copy Fact-Finding Script & Callback</span>
              </span>
              <span className="text-[10px] text-slate-500 font-mono">Call 1</span>
            </button>
          </>
        );
      case 6:
        return (
          <>
            <button
              onClick={() => {
                const answersText = session.questionnaire
                  .map((q, i) => `Q${i + 1}: ${q.question}\nAns: ${q.answer || 'Not answered'}`)
                  .join('\n\n');
                copyToClipboard(answersText, 'Questionnaire Responses');
              }}
              className="w-full text-left px-3 py-2 rounded-lg bg-slate-950/70 hover:bg-slate-800 text-slate-300 hover:text-white text-xs flex items-center justify-between transition-colors border border-slate-800/80"
            >
              <span className="flex items-center gap-2">
                <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
                <span>Copy All 6 Questionnaire Answers</span>
              </span>
              <span className="text-[10px] text-slate-500 font-mono">6 Steps</span>
            </button>
          </>
        );
      case 7:
        return (
          <>
            <button
              onClick={() => {
                const stackText = `Capital Stack: ${session.stack.structure}\nPurchase Price: $${session.stack.purchasePrice?.toLocaleString()}\nDown Payment: $${session.stack.sellerDownPayment?.toLocaleString()}\nCarried Principal: $${session.stack.carriedPrincipal?.toLocaleString()}\nInterest Rate: ${session.stack.interestRate}%\nMonthly Payment: $${session.stack.monthlyPayment?.toLocaleString()}/mo\nBalloon Term: ${session.stack.balloonMonths} months\nUpfront to Seller: $${session.stack.upfrontToSeller?.toLocaleString()}`;
                copyToClipboard(stackText, 'Stack Financial Ledger');
              }}
              className="w-full text-left px-3 py-2 rounded-lg bg-slate-950/70 hover:bg-slate-800 text-slate-300 hover:text-white text-xs flex items-center justify-between transition-colors border border-slate-800/80"
            >
              <span className="flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-emerald-400" />
                <span>Copy Stack Financial Ledger</span>
              </span>
              <span className="text-[10px] text-emerald-400 font-mono">{session.stack.structure}</span>
            </button>
            <button
              onClick={() => {
                if (onUpdateStack) {
                  onUpdateStack({
                    structure: 'Seller Carry',
                    purchasePrice: session.listing.askingPrice || 400000,
                    sellerDownPayment: Math.round((session.listing.askingPrice || 400000) * 0.10),
                    carriedPrincipal: Math.round((session.listing.askingPrice || 400000) * 0.90),
                    interestRate: 4.0,
                    monthlyPayment: 1500,
                    balloonMonths: 60,
                  });
                  showToast('Locked Precedent Stack ($40k down, $1,500/mo, 5yr)');
                }
              }}
              className="w-full text-left px-3 py-2 rounded-lg bg-slate-950/70 hover:bg-slate-800 text-slate-300 hover:text-white text-xs flex items-center justify-between transition-colors border border-slate-800/80"
            >
              <span className="flex items-center gap-2">
                <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
                <span>Snap to $400k Precedent Model</span>
              </span>
              <span className="text-[10px] text-slate-500 font-mono">18.5% CoC</span>
            </button>
          </>
        );
      case 8:
        return (
          <>
            <button
              onClick={() => {
                const pitchText = `Precedent Pitch Script for ${session.listing.address}:\nWe recently structured a $400k property with $40k down and $1,500/mo over 5 years. Based on your client's needs, we can offer $${session.stack.purchasePrice?.toLocaleString()} with $${session.stack.sellerDownPayment?.toLocaleString()} down and $${session.stack.monthlyPayment?.toLocaleString()}/mo at ${session.stack.interestRate}% interest.`;
                copyToClipboard(pitchText, 'Call 2 Pitch Script');
              }}
              className="w-full text-left px-3 py-2 rounded-lg bg-slate-950/70 hover:bg-slate-800 text-slate-300 hover:text-white text-xs flex items-center justify-between transition-colors border border-slate-800/80"
            >
              <span className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-amber-400" />
                <span>Copy Call 2 Precedent Pitch Script</span>
              </span>
              <span className="text-[10px] text-slate-500 font-mono">Pitch</span>
            </button>
            <button
              onClick={() => copyToClipboard(session.call2?.secondaryEmailBody || '', 'Secondary Pitch Email')}
              className="w-full text-left px-3 py-2 rounded-lg bg-slate-950/70 hover:bg-slate-800 text-slate-300 hover:text-white text-xs flex items-center justify-between transition-colors border border-slate-800/80"
            >
              <span className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-blue-400" />
                <span>Copy Follow-Up Email Body</span>
              </span>
              <span className="text-[10px] text-slate-500 font-mono">Email</span>
            </button>
          </>
        );
      case 9:
        return (
          <>
            <button
              onClick={() => {
                const loiText = `NON-BINDING LETTER OF INTENT\nProperty: ${session.loi?.propertyAddress}\nBuyer: ${session.loi?.buyerName}\nPurchase Price: $${session.loi?.purchasePrice?.toLocaleString()}\nDown Payment: $${session.loi?.downPayment?.toLocaleString()}\nCarried Note: $${session.loi?.carriedAmount?.toLocaleString()} @ ${session.loi?.interestRate}%\nMonthly Payment: $${session.loi?.monthlyPayment?.toLocaleString()}/mo\nBalloon Term: ${session.loi?.balloonMonths} Months\nDue Diligence: ${session.loi?.dueDiligenceDays} Days\nSignatory: Gary or Pete (WeThree Principal)`;
                copyToClipboard(loiText, 'Non-Binding LOI Text');
              }}
              className="w-full text-left px-3 py-2 rounded-lg bg-slate-950/70 hover:bg-slate-800 text-slate-300 hover:text-white text-xs flex items-center justify-between transition-colors border border-slate-800/80"
            >
              <span className="flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-amber-400" />
                <span>Copy Non-Binding LOI Agreement</span>
              </span>
              <span className="text-[10px] text-emerald-400 font-mono">LOI</span>
            </button>
          </>
        );
      case 10:
        return (
          <>
            <button
              onClick={() => copyToClipboard(session.tcHandoff?.emailBody || '', 'TC Escrow Handoff Email')}
              className="w-full text-left px-3 py-2 rounded-lg bg-slate-950/70 hover:bg-slate-800 text-slate-300 hover:text-white text-xs flex items-center justify-between transition-colors border border-slate-800/80"
            >
              <span className="flex items-center gap-2">
                <Send className="w-3.5 h-3.5 text-emerald-400" />
                <span>Copy TC Escrow Handoff Email</span>
              </span>
              <span className="text-[10px] text-emerald-400 font-mono">$8,750 Split</span>
            </button>
          </>
        );
      case 11:
        return (
          <>
            <button
              onClick={() => {
                const blast = `🔥 NEW WETHREE CREATIVE STACK FOR ASSIGNMENT:\n${session.disposition?.headline}\nLocation: ${session.disposition?.marketLocation}\nPrice: $${session.disposition?.negotiatedPrice?.toLocaleString()}\nDown Payment: $${session.disposition?.downPaymentInPlace?.toLocaleString()}\nMonthly: $${session.disposition?.monthlyPayment?.toLocaleString()}/mo\nTerms: ${session.disposition?.existingCapitalStack}\nWholesale Fee: $35,000\nContact WeThree Acquisitions Desk to claim reservation.`;
                copyToClipboard(blast, 'Marketplace Assignment Package');
              }}
              className="w-full text-left px-3 py-2 rounded-lg bg-slate-950/70 hover:bg-slate-800 text-slate-300 hover:text-white text-xs flex items-center justify-between transition-colors border border-slate-800/80"
            >
              <span className="flex items-center gap-2">
                <Share2 className="w-3.5 h-3.5 text-amber-400" />
                <span>Copy Marketplace Assignment Package</span>
              </span>
              <span className="text-[10px] text-amber-400 font-mono">Public</span>
            </button>
          </>
        );
      default:
        return null;
    }
  };

  return (
    <>
      {/* Floating Action Menu Popover (Anchored at bottom-right) */}
      {isOpen && (
        <div
          ref={menuRef}
          className="fixed bottom-20 right-4 sm:right-6 z-50 w-80 sm:w-96 bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-2xl shadow-2xl p-3.5 text-slate-200 animate-in fade-in zoom-in-95 duration-150 space-y-3"
        >
          {/* Header with Stage Badge & Stepper */}
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-mono font-bold">
                STAGE {currentStage}/11
              </span>
              <div>
                <h4 className="text-xs font-bold text-white tracking-wide truncate max-w-[170px]">
                  {stageMeta.name}
                </h4>
                <p className="text-[10px] text-slate-400 truncate max-w-[170px]">
                  {session.listing.address}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                disabled={currentStage <= 1}
                onClick={() => onSelectStage(currentStage - 1)}
                title="Previous Stage"
                className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={currentStage >= 11}
                onClick={() => onSelectStage(currentStage + 1)}
                title="Next Stage"
                className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                title="Close Action Dock"
                className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white ml-1 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Core Universal Stage Actions (Generate PDF, Copy Deal Data, Reset Stage) */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 block">
              Core Stage Controls
            </span>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => {
                  onOpenPrintModal();
                  setIsOpen(false);
                }}
                className="px-2.5 py-2 rounded-lg bg-slate-950/80 hover:bg-slate-800 text-slate-200 hover:text-white text-xs font-medium flex items-center gap-2 transition-colors border border-slate-800/80 group"
              >
                <FileText className="w-3.5 h-3.5 text-emerald-400 group-hover:scale-110 transition-transform" />
                <span className="truncate">Generate PDF</span>
              </button>

              <button
                onClick={handleCopyDealData}
                className="px-2.5 py-2 rounded-lg bg-slate-950/80 hover:bg-slate-800 text-slate-200 hover:text-white text-xs font-medium flex items-center gap-2 transition-colors border border-slate-800/80 group"
              >
                <Copy className="w-3.5 h-3.5 text-amber-400 group-hover:scale-110 transition-transform" />
                <span className="truncate">Copy Deal Data</span>
              </button>

              <button
                onClick={handleResetStage}
                className="px-2.5 py-2 rounded-lg bg-slate-950/80 hover:bg-rose-950/40 text-slate-300 hover:text-rose-300 text-xs font-medium flex items-center gap-2 transition-colors border border-slate-800/80 group"
              >
                <RotateCcw className="w-3.5 h-3.5 text-rose-400 group-hover:rotate-180 transition-transform" />
                <span className="truncate">Reset Stage</span>
              </button>

              <button
                onClick={() => {
                  onToggleNotes();
                  setIsOpen(false);
                }}
                className="px-2.5 py-2 rounded-lg bg-slate-950/80 hover:bg-slate-800 text-slate-200 hover:text-white text-xs font-medium flex items-center gap-2 transition-colors border border-slate-800/80 group"
              >
                <StickyNote className="w-3.5 h-3.5 text-amber-400 group-hover:scale-110 transition-transform" />
                <span className="truncate">Deal Notes</span>
              </button>
            </div>
          </div>

          {/* Context-Aware Stage-Specific Actions */}
          <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 block">
              Stage {currentStage} Context Shortcuts
            </span>
            <div className="space-y-1.5">{renderStageContextActions()}</div>
          </div>

          {/* Stage Audit Log Quick Link */}
          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono text-slate-400">
            <button
              onClick={() => {
                onToggleAudit();
                setIsOpen(false);
              }}
              className="flex items-center gap-1.5 hover:text-amber-400 transition-colors"
            >
              <History className="w-3 h-3 text-slate-500" />
              <span>Audit Trail ({session.stageTransitions?.length || 0} events)</span>
            </button>
            <span className="text-[10px] text-slate-500">Esc to close</span>
          </div>
        </div>
      )}

      {/* Instant Action Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 right-4 sm:right-6 z-50 bg-slate-900 border border-emerald-500/50 text-white px-3.5 py-2 rounded-xl shadow-2xl flex items-center gap-2 text-xs font-mono animate-in fade-in slide-in-from-bottom-2 duration-150">
          <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
            <Check className="w-3.5 h-3.5" />
          </div>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Floating Action Button Trigger */}
      <div className="fixed bottom-6 right-4 sm:right-6 z-40">
        <button
          onClick={() => setIsOpen(!isOpen)}
          aria-label={`Open Stage ${currentStage} Quick Actions`}
          className={`group flex items-center gap-2 pl-3.5 pr-4 py-2.5 rounded-full shadow-2xl transition-all duration-200 cursor-pointer ${
            isOpen
              ? 'bg-amber-400 text-slate-950 font-bold scale-105 shadow-amber-400/30'
              : 'bg-slate-900 hover:bg-slate-800 text-white border border-slate-700/80 hover:border-amber-400/60 shadow-slate-950/80'
          }`}
        >
          <div
            className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
              isOpen
                ? 'bg-slate-950 text-amber-400'
                : 'bg-amber-500/20 text-amber-400 group-hover:bg-amber-500 group-hover:text-slate-950'
            }`}
          >
            {isOpen ? <X className="w-3.5 h-3.5" /> : <Zap className="w-3.5 h-3.5" />}
          </div>
          <div className="flex flex-col text-left">
            <span className="text-[11px] font-bold tracking-tight leading-none font-mono flex items-center gap-1.5">
              <span>S{currentStage} Actions</span>
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            </span>
            <span className="text-[9px] text-slate-400 group-hover:text-slate-300 leading-none mt-0.5">
              {stageMeta.milestone}
            </span>
          </div>
        </button>
      </div>
    </>
  );
};
