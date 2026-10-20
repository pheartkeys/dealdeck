import React from 'react';
import { PropertyListing, ScoreBreakdown } from '../types/deal';
import { AlertTriangle, CheckCircle2, XCircle, ArrowRight, ShieldAlert, Award } from 'lucide-react';

interface Stage2ScoreProps {
  listing: PropertyListing;
  scoring: ScoreBreakdown;
  onProceedToNext: () => void;
  onJumpToStage: (stage: number) => void;
}

export const Stage2Score: React.FC<Stage2ScoreProps> = ({
  listing,
  scoring,
  onProceedToNext,
  onJumpToStage,
}) => {
  const isTier1 = scoring.tier === 'Tier 1';
  const isSecondary = scoring.tier === 'Secondary';
  const isDeadOrDisqualified = scoring.tier === 'Dead' || scoring.disqualified;

  return (
    <div className="space-y-6">
      {/* Stage Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-amber-400">
            Stage 2 of 11 · Matrix Lead Scoring
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white mt-1">
            60-Second Lead Scoring Matrix
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Evaluates the property across five dimensions (0 to 2 points each, maximum 10 points). Enforces hard disqualifiers (Arkansas, sub-50% equity, &lt;30 DOM) and routes to Tier 1, Secondary, or Dead.
          </p>
        </div>

        {!isDeadOrDisqualified && (
          <button
            onClick={onProceedToNext}
            className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs rounded-lg transition-colors flex items-center gap-2 self-start sm:self-auto shrink-0 shadow-sm"
          >
            <span>Proceed to Stage 3: Record</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Hard Disqualification Banner */}
      {scoring.disqualified && (
        <div className="p-5 rounded-xl bg-rose-950/40 border border-rose-600/80 text-rose-200 flex items-start gap-3 shadow-lg">
          <ShieldAlert className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-white tracking-wide uppercase font-mono">
              HARD DISQUALIFIER TRIGGERED — PIPELINE HALTED
            </h2>
            <p className="text-xs text-rose-200 leading-relaxed">
              {scoring.disqualificationReason}
            </p>
            <p className="text-[11px] text-rose-300 font-mono pt-1">
              Per WeThree Acquisition Rules, this file cannot proceed to contact or outreach. Archive immediately.
            </p>
          </div>
        </div>
      )}

      {/* Dead Score Alert (<= 4 points without disqualifier) */}
      {!scoring.disqualified && isDeadOrDisqualified && (
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 flex items-start gap-3">
          <XCircle className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-white uppercase font-mono">
              SCORE: {scoring.totalScore}/10 — DEAD LEAD (STOP)
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Properties scoring 4 or less lack sufficient equity, staleness, or terms motivation. The acquisitions desk does not spend manual phone time on dead leads.
            </p>
          </div>
        </div>
      )}

      {/* Secondary Tier Warning (5 to 7 points) */}
      {isSecondary && (
        <div className="p-4 rounded-xl bg-violet-950/30 border border-violet-800/60 text-violet-200 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-violet-400 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <span className="font-semibold text-white">
              Secondary Tier ({scoring.totalScore}/10 Points) — Bulk Touch Only
            </span>
            <p className="text-violet-300/90 leading-relaxed">
              This property qualifies for bulk digital email/SMS touch (Stages 3 through 8). Per rules, it stops after Stage 8 and will not receive manual Call 1 live dialing unless the seller responds with high motivation.
            </p>
          </div>
        </div>
      )}

      {/* Tier 1 Highlight Banner (8 to 10 points) */}
      {isTier1 && (
        <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-600/50 text-emerald-200 flex items-start gap-3">
          <Award className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <span className="font-semibold text-white">
              TIER-1 PRIORITY TARGET ({scoring.totalScore}/10 Points) — EXECUTE LIVE CALL
            </span>
            <p className="text-emerald-300/90 leading-relaxed">
              Optimal candidate: strong equity, high market liquidity, and seller fatigue. Load into active queue and execute Call 1 immediately.
            </p>
          </div>
        </div>
      )}

      {/* Score Overview Cockpit */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div className="text-[11px] uppercase tracking-wider text-slate-500 font-mono">Total Matrix Score</div>
          <div className="flex items-baseline gap-2 mt-2">
            <span className={`text-4xl font-bold font-mono ${
              isTier1 ? 'text-emerald-400' : isSecondary ? 'text-violet-400' : 'text-slate-500'
            }`}>
              {scoring.totalScore}
            </span>
            <span className="text-slate-500 font-mono text-sm">/ 10 Points</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-2">
            Minimum 8/10 required for Tier 1 live dialing
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div className="text-[11px] uppercase tracking-wider text-slate-500 font-mono">Triage Classification</div>
          <div className="mt-2">
            <span className={`text-xl font-bold font-mono uppercase px-2.5 py-1 rounded inline-block ${
              isTier1
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                : isSecondary
                ? 'bg-violet-500/10 text-violet-400 border border-violet-500/30'
                : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
            }`}>
              {scoring.tier}
            </span>
          </div>
          <div className="text-[11px] text-slate-400 mt-2">
            {isTier1 ? 'Queue for immediate live call' : isSecondary ? 'Queue for bulk touch only (stops @ Stage 8)' : 'Disqualified / Archived'}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div className="text-[11px] uppercase tracking-wider text-slate-500 font-mono">Equity Status</div>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-bold font-mono text-white">
              {scoring.equityPercent !== null ? `${scoring.equityPercent}%` : 'Unknown'}
            </span>
            <span className="text-slate-400 text-xs">
              {listing.underlyingDebt !== null
                ? `($${((listing.estValue || listing.askingPrice) - listing.underlyingDebt).toLocaleString()} spread)`
                : '(1 pt default)'}
            </span>
          </div>
          <div className="text-[11px] text-slate-400 mt-2">
            Hard floor: minimum 50% equity when debt is known
          </div>
        </div>
      </div>

      {/* Detailed Dimension Rubric */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-800/40 border-b border-slate-800 flex items-center justify-between text-xs">
          <span className="font-semibold text-white">5-Dimension Matrix Scoring Breakdown</span>
          <span className="text-slate-400 font-mono">0 to 2 pts per dimension</span>
        </div>

        <div className="divide-y divide-slate-800/80 text-xs">
          {/* Dimension 1: Market */}
          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="font-medium text-slate-200 flex items-center gap-2">
                <span>1. Market / Jurisdiction</span>
                <span className="text-slate-500 font-mono text-[11px]">({listing.state})</span>
              </div>
              <p className="text-slate-400 text-[11px]">{scoring.marketReason}</p>
              <p className="text-slate-500 text-[10px]">Rule: TX, OK, MO, TN, FL = 2 pts; other states = 1 pt. Arkansas = Hard Disqualifier.</p>
            </div>
            <div className="flex items-center gap-2 font-mono font-bold text-sm shrink-0">
              <span className={scoring.marketScore === 2 ? 'text-emerald-400' : 'text-amber-400'}>
                +{scoring.marketScore} pts
              </span>
            </div>
          </div>

          {/* Dimension 2: Listing Age */}
          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="font-medium text-slate-200 flex items-center gap-2">
                <span>2. Listing Age / DOM</span>
                <span className="text-slate-500 font-mono text-[11px]">({listing.isExpired ? 'Expired' : `${listing.dom} DOM`})</span>
              </div>
              <p className="text-slate-400 text-[11px]">{scoring.ageReason}</p>
              <p className="text-slate-500 text-[10px]">Rule: Expired or 100+ DOM = 2 pts; 30–99 DOM = 1 pt; &lt;30 DOM = 0 pts (Hard Disqualifier if active).</p>
            </div>
            <div className="flex items-center gap-2 font-mono font-bold text-sm shrink-0">
              <span className={scoring.ageScore === 2 ? 'text-emerald-400' : scoring.ageScore === 1 ? 'text-amber-400' : 'text-rose-400'}>
                +{scoring.ageScore} pts
              </span>
            </div>
          </div>

          {/* Dimension 3: Equity */}
          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="font-medium text-slate-200 flex items-center gap-2">
                <span>3. Equity Position</span>
                <span className="text-slate-500 font-mono text-[11px]">
                  ({scoring.equityPercent !== null ? `${scoring.equityPercent}%` : 'Debt Unknown'})
                </span>
              </div>
              <p className="text-slate-400 text-[11px]">{scoring.equityReason}</p>
              <p className="text-slate-500 text-[10px]">Rule: 70%+ = 2 pts; 50–69% = 1 pt; &lt;50% = 0 pts (Hard Disqualifier); Debt unknown = 1 pt.</p>
            </div>
            <div className="flex items-center gap-2 font-mono font-bold text-sm shrink-0">
              <span className={scoring.equityScore === 2 ? 'text-emerald-400' : scoring.equityScore === 1 ? 'text-amber-400' : 'text-rose-400'}>
                +{scoring.equityScore} pts
              </span>
            </div>
          </div>

          {/* Dimension 4: Terms Signal */}
          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="font-medium text-slate-200 flex items-center gap-2">
                <span>4. Terms Signal</span>
              </div>
              <p className="text-slate-400 text-[11px]">{scoring.termsReason}</p>
              <p className="text-slate-500 text-[10px]">Rule: Mentions owner/seller financing or terms = 2 pts; flexible/motivated = 1 pt; none = 0 pts.</p>
            </div>
            <div className="flex items-center gap-2 font-mono font-bold text-sm shrink-0">
              <span className={scoring.termsScore === 2 ? 'text-emerald-400' : scoring.termsScore === 1 ? 'text-amber-400' : 'text-slate-500'}>
                +{scoring.termsScore} pts
              </span>
            </div>
          </div>

          {/* Dimension 5: Price Band */}
          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="font-medium text-slate-200 flex items-center gap-2">
                <span>5. Price Band</span>
                <span className="text-slate-500 font-mono text-[11px]">(${listing.askingPrice.toLocaleString()})</span>
              </div>
              <p className="text-slate-400 text-[11px]">{scoring.priceReason}</p>
              <p className="text-slate-500 text-[10px]">Rule: $250k–$600k = 2 pts; $100k–$249k or &gt;$600k = 1 pt; &lt;$100k = 0 pts.</p>
            </div>
            <div className="flex items-center gap-2 font-mono font-bold text-sm shrink-0">
              <span className={scoring.priceScore === 2 ? 'text-emerald-400' : scoring.priceScore === 1 ? 'text-amber-400' : 'text-rose-400'}>
                +{scoring.priceScore} pts
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
