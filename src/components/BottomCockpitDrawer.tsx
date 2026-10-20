import React, { useState } from 'react';
import {
  FullDealSession,
  Call1Data,
  StackData,
} from '../types/deal';
import { LiveCallCockpit } from './LiveCallCockpit';
import { resolveListingUrl } from '../services/dealStore';
import {
  PhoneCall,
  Phone,
  MessageSquare,
  ChevronUp,
  ChevronDown,
  Maximize2,
  Minimize2,
  FileSignature,
  Calculator,
  ShieldAlert,
  X,
  ExternalLink,
} from 'lucide-react';

interface BottomCockpitDrawerProps {
  isOpen: boolean;
  onToggle: () => void;
  session: FullDealSession;
  deals: FullDealSession[];
  onSelectDeal: (dealId: string) => void;
  onUpdateCall1: (updates: Partial<Call1Data>) => void;
  onUpdateQuestionnaireAnswer: (questionId: string, answer: string) => void;
  onUpdateStack: (overrides: Partial<StackData>) => void;
  onLockAndJumpToLoi: () => void;
  onOpenLeftCalculator: () => void;
}

export const BottomCockpitDrawer: React.FC<BottomCockpitDrawerProps> = ({
  isOpen,
  onToggle,
  session,
  deals,
  onSelectDeal,
  onUpdateCall1,
  onUpdateQuestionnaireAnswer,
  onUpdateStack,
  onLockAndJumpToLoi,
  onOpenLeftCalculator,
}) => {
  const [isMaximized, setIsMaximized] = useState(false);
  const { listing, scoring, stack } = session;
  const isFlorida = listing.state?.toUpperCase() === 'FL';

  return (
    <>
      {/* Persistent Bottom-Edge Trigger Handle / Dock (Visible when Bottom Drawer is closed) */}
      {!isOpen && (
        <div className="fixed bottom-0 inset-x-0 z-30 pointer-events-none flex justify-center px-3">
          <button
            type="button"
            onClick={onToggle}
            title="Slide Up Fullscreen-Width In-Call Cockpit [Shortcut: C]"
            className="pointer-events-auto bg-[#11151d]/95 hover:bg-slate-800/95 backdrop-blur-md border border-b-0 border-emerald-400/45 rounded-t-2xl px-4 sm:px-6 py-2 shadow-2xl flex items-center gap-3 text-emerald-300 transition-all group cursor-pointer"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <PhoneCall className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-white">
              In-Call Cockpit
            </span>
            <span className="hidden md:inline text-xs font-mono text-slate-400 tabular-nums">
              · {listing.address} ({listing.contactName} · {listing.contactPhone})
            </span>
            <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-mono font-bold text-emerald-300 tabular-nums">
              ${stack.purchasePrice.toLocaleString()} {stack.structure}
            </span>
            <kbd className="px-1.5 py-0.5 rounded bg-[#0b0d11] border border-slate-700 text-[10px] font-mono text-emerald-300">
              C
            </kbd>
            <ChevronUp className="w-4 h-4 text-slate-400 group-hover:-translate-y-0.5 transition-transform" />
          </button>
        </div>
      )}

      {/* Fullscreen-Width Slide-Up Bottom Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end">
          {/* Backdrop */}
          <div
            onClick={onToggle}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity"
          />

          {/* Fullscreen-Width Bottom Sheet Panel */}
          <section
            aria-label="Bottom Drawer: Split-View Live In-Call Cockpit"
            className={`relative z-10 w-screen max-w-none bg-[#0b0d11] border-t-2 border-emerald-400/50 rounded-t-2xl shadow-2xl flex flex-col overflow-hidden transition-all duration-200 ${
              isMaximized ? 'h-[97dvh]' : 'h-[88dvh]'
            }`}
          >
            {/* Top Grab Handle Bar */}
            <div
              onClick={() => setIsMaximized((prev) => !prev)}
              title="Click to toggle drawer height (88% / 97%)"
              className="w-full py-1.5 bg-[#11151d] flex items-center justify-center cursor-row-resize select-none border-b border-slate-800/60"
            >
              <div className="w-14 h-1 rounded-full bg-slate-700 hover:bg-emerald-400/70 transition-colors" />
            </div>

            {/* Sticky Fullscreen-Width Cockpit Drawer Header */}
            <div className="px-4 sm:px-6 py-3 bg-[#11151d] border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
              {/* Left: Cockpit Identity + Active Lead Switcher + Contact Info */}
              <div className="flex flex-wrap items-center gap-3 min-w-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                    <PhoneCall className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-white">
                        Split-View In-Call Cockpit
                      </h2>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-mono font-bold text-emerald-300">
                        Bottom Drawer · C
                      </span>
                    </div>
                    <div className="text-xs font-mono text-slate-400 tabular-nums flex flex-wrap items-center gap-1.5">
                      <span>
                        {listing.contactRole}:{' '}
                        <strong className="text-slate-200">{listing.contactName}</strong>
                      </span>
                      <span>·</span>
                      <strong className="text-amber-400">{listing.contactPhone}</strong>
                      <span>·</span>
                      <span>
                        Ask <strong className="text-white">${listing.askingPrice.toLocaleString()}</strong>
                      </span>
                      <span>·</span>
                      <span
                        className={
                          scoring.tier === 'Tier 1'
                            ? 'text-emerald-400 font-semibold'
                            : scoring.tier === 'Secondary'
                            ? 'text-amber-300 font-semibold'
                            : 'text-rose-400 font-semibold'
                        }
                      >
                        Matrix {scoring.totalScore}/10 ({scoring.tier})
                      </span>
                    </div>
                  </div>
                </div>

                {/* Active Deal Switcher inside the Bottom Drawer */}
                <div className="hidden xl:flex items-center gap-1.5 pl-3 border-l border-slate-800">
                  <span className="text-[11px] font-mono text-slate-400">Active Deal:</span>
                  <select
                    aria-label="Switch Active Deal in Cockpit"
                    value={session.id}
                    onChange={(e) => onSelectDeal(e.target.value)}
                    className="bg-[#0b0d11] border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-emerald-400 max-w-[260px] truncate cursor-pointer"
                  >
                    {deals.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.listing.address} ({d.listing.city}) — ${d.listing.askingPrice.toLocaleString()}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Right: Direct Dial / SMS + Drawer Handoffs + Height & Close Controls */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {isFlorida && (
                  <div className="px-2.5 py-1 rounded-md bg-rose-950/60 border border-rose-500/70 text-rose-300 text-xs font-mono flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                    <span className="hidden sm:inline">FL 2-Party Consent: No Recording</span>
                  </div>
                )}

                {/* 1-Click Original Listing Back-Link */}
                <a
                  href={resolveListingUrl(listing).url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Open original property listing"
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-amber-300 text-xs font-mono flex items-center gap-1.5 transition-colors"
                >
                  <span className="hidden sm:inline">{resolveListingUrl(listing).label}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                {/* 1-Click Direct Phone Dial */}
                <a
                  href={`tel:${listing.contactPhone}`}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-mono font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Dial</span>
                </a>

                {/* 1-Click SMS Text */}
                <a
                  href={`sms:${listing.contactPhone}`}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-sky-300 text-xs font-mono flex items-center gap-1.5 transition-colors"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">SMS</span>
                </a>

                {/* Open Left Calculator Drawer */}
                <button
                  type="button"
                  onClick={onOpenLeftCalculator}
                  title="Switch to Left Drawer: Deep Multi-Scenario Calculator"
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-amber-400/30 text-amber-300 text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Calculator className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Full Calc</span>
                </button>

                {/* Lock Stack & Jump to Right Drawer LOI */}
                <button
                  type="button"
                  onClick={onLockAndJumpToLoi}
                  className="px-3.5 py-1.5 bg-[#e5a93c] hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shadow-sm cursor-pointer"
                >
                  <FileSignature className="w-3.5 h-3.5" />
                  <span>Lock Stack & Open LOI</span>
                </button>

                {/* Maximize / Restore Height */}
                <button
                  type="button"
                  onClick={() => setIsMaximized((prev) => !prev)}
                  title={isMaximized ? 'Restore 88% height' : 'Maximize to 97% fullscreen height'}
                  className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 transition-colors cursor-pointer"
                >
                  {isMaximized ? (
                    <Minimize2 className="w-4 h-4" />
                  ) : (
                    <Maximize2 className="w-4 h-4" />
                  )}
                </button>

                {/* Minimize / Slide Down Bottom Drawer */}
                <button
                  type="button"
                  onClick={onToggle}
                  title="Slide Down / Close In-Call Cockpit [Shortcut: C]"
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 flex items-center gap-1 text-xs font-mono transition-colors cursor-pointer"
                >
                  <ChevronDown className="w-4 h-4" />
                  <X className="w-3.5 h-3.5 hidden sm:inline" />
                </button>
              </div>
            </div>

            {/* Fullscreen-Width Scrollable Split-View Cockpit Body */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 bg-[#0b0d11]">
              <div className="max-w-[1800px] mx-auto">
                <LiveCallCockpit
                  session={session}
                  onUpdateCall1={onUpdateCall1}
                  onUpdateQuestionnaireAnswer={onUpdateQuestionnaireAnswer}
                  onUpdateStack={onUpdateStack}
                  onLockAndJumpToLoi={onLockAndJumpToLoi}
                  onCloseCockpit={onToggle}
                  hideHeader
                />
              </div>
            </div>
          </section>
        </div>
      )}
    </>
  );
};
