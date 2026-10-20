import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  FullDealSession,
  StackData,
  Call1Data,
} from '../types/deal';
import { Stage7Stack } from './Stage7Stack';
import { Stage2Score } from './Stage2Score';
import { Stage6Questionnaire } from './Stage6Questionnaire';
import { resolveListingUrl } from '../services/dealStore';
import {
  Calculator,
  X,
  Layers,
  ShieldCheck,
  ClipboardList,
  ChevronRight,
  ArrowRight,
  DollarSign,
  ExternalLink,
} from 'lucide-react';

interface LeftCalculatorDrawerProps {
  isOpen: boolean;
  onToggle: () => void;
  session: FullDealSession;
  currentUser?: User | null;
  onUpdateStack: (overrides: Partial<StackData>) => void;
  onUpdateCall1: (updates: Partial<Call1Data>) => void;
  onUpdateQuestionnaireAnswer: (questionId: string, answer: string) => void;
  onJumpToLoiInRightDrawer: () => void;
}

export const LeftCalculatorDrawer: React.FC<LeftCalculatorDrawerProps> = ({
  isOpen,
  onToggle,
  session,
  currentUser = null,
  onUpdateStack,
  onUpdateCall1,
  onUpdateQuestionnaireAnswer,
  onJumpToLoiInRightDrawer,
}) => {
  const [activeTab, setActiveTab] = useState<'stack' | 'matrix' | 'questionnaire'>('stack');
  const [debtInput, setDebtInput] = useState<string>(
    session.listing.underlyingDebt !== null ? String(session.listing.underlyingDebt) : ''
  );

  const handleApplyDebt = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = debtInput.trim();
    const parsed =
      cleaned === '' || cleaned.toLowerCase() === 'unknown'
        ? null
        : Number(cleaned.replace(/[^0-9.]/g, ''));
    onUpdateCall1({ discoveredDebt: parsed });
  };

  return (
    <>
      {/* Persistent Left Edge Trigger Handle (Always visible when drawer is closed) */}
      {!isOpen && (
        <button
          type="button"
          onClick={onToggle}
          title="Open Left Drawer: Deal Calculator & Creative Stack Builder [Shortcut: [ ]"
          className="fixed left-0 top-1/2 -translate-y-1/2 z-30 bg-[#11151d] hover:bg-slate-800 border border-l-0 border-amber-400/40 rounded-r-xl py-3.5 px-2 shadow-xl flex flex-col items-center gap-2 text-amber-300 transition-all group cursor-pointer"
        >
          <Calculator className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
          <span
            className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-200"
            style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}
          >
            Calc & Stack
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        </button>
      )}

      {/* Backdrop & Slide-Over Left Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-start">
          {/* Backdrop */}
          <div
            onClick={onToggle}
            className="fixed inset-0 bg-black/65 backdrop-blur-xs transition-opacity"
          />

          {/* Left Drawer Panel */}
          <aside
            aria-label="Left Drawer: Deal Calculator and Stack Builder"
            className="relative z-10 w-full max-w-4xl bg-[#0b0d11] border-r border-slate-800 h-full flex flex-col shadow-2xl overflow-hidden"
          >
            {/* Sticky Drawer Header */}
            <div className="px-5 py-3.5 bg-[#11151d] border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-400 shrink-0">
                  <Calculator className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-white truncate">
                      Deal Calculator & Stack Builder
                    </h2>
                    <span className="px-1.5 py-0.5 rounded bg-amber-400/15 border border-amber-400/30 text-[10px] font-mono font-bold text-amber-300">
                      Left Drawer
                    </span>
                  </div>
                  <p className="text-xs font-mono text-slate-400 truncate">
                    {session.listing.address} ({session.listing.city}, {session.listing.state}) ·
                    Ask: ${session.listing.askingPrice.toLocaleString()} · Matrix:{' '}
                    {session.scoring.totalScore}/10 ({session.scoring.tier})
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={resolveListingUrl(session.listing).url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Open original property listing"
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-amber-300 text-xs font-mono flex items-center gap-1.5 transition-colors"
                >
                  <span>{resolveListingUrl(session.listing).label}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={onJumpToLoiInRightDrawer}
                  className="px-3 py-1.5 rounded-lg bg-[#e5a93c] hover:bg-amber-300 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>Push Stack to LOI</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onToggle}
                  className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Sub-Navigation Bar */}
            <div className="px-5 py-2.5 bg-[#0e1218] border-b border-slate-800/90 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('stack')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                    activeTab === 'stack'
                      ? 'bg-amber-400/15 text-amber-300 border border-amber-400/40 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 bg-slate-900/60 border border-transparent'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Capital Stack & Scenarios</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('matrix')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                    activeTab === 'matrix'
                      ? 'bg-amber-400/15 text-amber-300 border border-amber-400/40 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 bg-slate-900/60 border border-transparent'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Matrix Score ({session.scoring.totalScore}/10)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('questionnaire')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                    activeTab === 'questionnaire'
                      ? 'bg-amber-400/15 text-amber-300 border border-amber-400/40 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 bg-slate-900/60 border border-transparent'
                  }`}
                >
                  <ClipboardList className="w-3.5 h-3.5" />
                  <span>Discovery Inputs</span>
                </button>
              </div>

              {/* Quick Live Underlying Debt Override */}
              <form onSubmit={handleApplyDebt} className="flex items-center gap-1.5">
                <label className="text-[11px] font-mono text-slate-400">
                  Underlying Debt:
                </label>
                <div className="relative">
                  <DollarSign className="w-3 h-3 text-slate-500 absolute left-2 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={debtInput}
                    onChange={(e) => setDebtInput(e.target.value)}
                    placeholder="0 or unknown"
                    className="w-28 bg-[#0b0d11] border border-slate-800 rounded px-2 pl-5 py-1 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <button
                  type="submit"
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-mono text-amber-300 cursor-pointer"
                >
                  Recalc
                </button>
              </form>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {activeTab === 'stack' && (
                <Stage7Stack
                  listing={session.listing}
                  stack={session.stack}
                  onUpdateStack={onUpdateStack}
                  onProceedToNext={onJumpToLoiInRightDrawer}
                />
              )}

              {activeTab === 'matrix' && (
                <Stage2Score
                  listing={session.listing}
                  scoring={session.scoring}
                  onProceedToNext={() => setActiveTab('stack')}
                  onJumpToStage={() => setActiveTab('stack')}
                />
              )}

              {activeTab === 'questionnaire' && (
                <Stage6Questionnaire
                  listing={session.listing}
                  questionnaire={session.questionnaire}
                  onUpdateAnswer={onUpdateQuestionnaireAnswer}
                  onProceedToNext={() => setActiveTab('stack')}
                  currentUser={currentUser}
                />
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
