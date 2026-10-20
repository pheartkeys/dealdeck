import React, { useState } from 'react';
import { FullDealSession } from '../types/deal';
import { STAGE_NAMES, resolveListingUrl } from '../services/dealStore';
import {
  Bot,
  Calculator,
  PhoneCall,
  Send,
  ChevronLeft,
  ChevronRight,
  AlertOctagon,
  Building2,
  Clock,
  Trash2,
  Columns,
  LayoutGrid,
  UserCheck,
  ExternalLink,
} from 'lucide-react';

interface KanbanBoardProps {
  deals: FullDealSession[];
  activeDealId: string;
  onSelectDeal: (dealId: string) => void;
  onMoveDealStage: (dealId: string, newStage: number) => void;
  onRemoveDeal: (dealId: string) => void;
  onOpenLeftCalculator: (dealId: string) => void;
  onOpenRightOutreach: (dealId: string, tab?: 'outreach' | 'scripts' | 'loi' | 'tc_dispo') => void;
  onOpenCallCockpit: (dealId: string) => void;
}

interface SwimlaneGroup {
  id: string;
  title: string;
  subtitle: string;
  stages: number[];
  defaultDropStage: number;
  accentClass: string;
}

const MILESTONE_COLUMNS: SwimlaneGroup[] = [
  {
    id: 'col-inbound',
    title: '1. Inbound & Triage',
    subtitle: 'Stages 1–2 · Sourcing & Matrix',
    stages: [1, 2],
    defaultDropStage: 1,
    accentClass: 'border-t-amber-400/80',
  },
  {
    id: 'col-outreach',
    title: '2. Record & Contact',
    subtitle: 'Stages 3–4 · CRM & Routing',
    stages: [3, 4],
    defaultDropStage: 4,
    accentClass: 'border-t-sky-400/80',
  },
  {
    id: 'col-discovery',
    title: '3. Discovery & Call 1',
    subtitle: 'Stages 5–6 · Fact-Finding',
    stages: [5, 6],
    defaultDropStage: 5,
    accentClass: 'border-t-emerald-400/80',
  },
  {
    id: 'col-stack',
    title: '4. Stack & Call 2 Pitch',
    subtitle: 'Stages 7–8 · Creative Structure',
    stages: [7, 8],
    defaultDropStage: 7,
    accentClass: 'border-t-amber-500/90',
  },
  {
    id: 'col-closing',
    title: '5. LOI, TC & Dispo',
    subtitle: 'Stages 9–11 · Contract & Exit',
    stages: [9, 10, 11],
    defaultDropStage: 9,
    accentClass: 'border-t-emerald-500/90',
  },
];

const GRANULAR_COLUMNS: SwimlaneGroup[] = Array.from({ length: 11 }, (_, idx) => {
  const stg = idx + 1;
  return {
    id: `stage-${stg}`,
    title: `Stage ${stg}: ${STAGE_NAMES[stg]}`,
    subtitle: stg <= 2 ? 'Sourcing' : stg <= 6 ? 'Discovery' : stg <= 8 ? 'Structuring' : 'Closing',
    stages: [stg],
    defaultDropStage: stg,
    accentClass:
      stg <= 2
        ? 'border-t-amber-400/70'
        : stg <= 6
        ? 'border-t-sky-400/70'
        : stg <= 8
        ? 'border-t-amber-500/80'
        : 'border-t-emerald-400/80',
  };
});

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  deals,
  activeDealId,
  onSelectDeal,
  onMoveDealStage,
  onRemoveDeal,
  onOpenLeftCalculator,
  onOpenRightOutreach,
  onOpenCallCockpit,
}) => {
  const [boardDensity, setBoardDensity] = useState<'milestones' | 'all11'>('milestones');
  const [draggedDealId, setDraggedDealId] = useState<string | null>(null);
  const [dragOverColId, setDragOverColId] = useState<string | null>(null);

  const columns = boardDensity === 'milestones' ? MILESTONE_COLUMNS : GRANULAR_COLUMNS;

  const handleDragStart = (e: React.DragEvent, dealId: string) => {
    setDraggedDealId(dealId);
    e.dataTransfer.setData('text/plain', dealId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, colId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColId !== colId) {
      setDragOverColId(colId);
    }
  };

  const handleDrop = (e: React.DragEvent, targetStage: number) => {
    e.preventDefault();
    const dealId = e.dataTransfer.getData('text/plain') || draggedDealId;
    setDraggedDealId(null);
    setDragOverColId(null);
    if (dealId) {
      onMoveDealStage(dealId, targetStage);
    }
  };

  const totalPipelineVolume = deals.reduce(
    (acc, d) => acc + (Number(d.listing.askingPrice) || 0),
    0
  );
  const tier1Count = deals.filter((d) => d.scoring.tier === 'Tier 1').length;

  return (
    <div className="flex flex-col space-y-3">
      {/* Kanban Subheader Bar: Pipeline Telemetry + Column Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="font-semibold text-white">Deal Lifecycle Pipeline</span>
            <span className="font-mono text-slate-400">({deals.length} cards)</span>
          </div>
          <div className="hidden sm:flex items-center gap-3 text-[11px] font-mono text-slate-400 tabular-nums">
            <span>
              Volume: <strong className="text-slate-200">${(totalPipelineVolume / 1000000).toFixed(2)}M</strong>
            </span>
            <span className="text-slate-700">·</span>
            <span>
              Tier 1 Viable: <strong className="text-emerald-400">{tier1Count}</strong>
            </span>
            <span className="text-slate-700">·</span>
            <span className="text-slate-400">
              Drag cards across columns or click <strong className="text-amber-300">Calc</strong> / <strong className="text-emerald-300">Cockpit</strong> / <strong className="text-sky-300">Outreach</strong>
            </span>
          </div>
        </div>

        {/* Toggle 5 Milestone Columns vs All 11 Stage Columns */}
        <div className="inline-flex items-center bg-[#11151d] p-0.5 rounded-lg border border-slate-800 text-[11px] font-mono">
          <button
            type="button"
            onClick={() => setBoardDensity('milestones')}
            className={`px-2.5 py-1 rounded-md flex items-center gap-1.5 transition-colors cursor-pointer ${
              boardDensity === 'milestones'
                ? 'bg-slate-800 text-white font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5 text-amber-400" />
            <span>5 Lifecycle Lanes</span>
          </button>
          <button
            type="button"
            onClick={() => setBoardDensity('all11')}
            className={`px-2.5 py-1 rounded-md flex items-center gap-1.5 transition-colors cursor-pointer ${
              boardDensity === 'all11'
                ? 'bg-slate-800 text-white font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Columns className="w-3.5 h-3.5 text-emerald-400" />
            <span>All 11 Stages</span>
          </button>
        </div>
      </div>

      {/* Horizontal Kanban Swimlanes */}
      <div
        className={`grid gap-3 pb-4 ${
          boardDensity === 'milestones'
            ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-5'
            : 'flex overflow-x-auto snap-x'
        }`}
      >
        {columns.map((col) => {
          const colDeals = deals.filter((d) => col.stages.includes(d.currentStage));
          const isDropTarget = dragOverColId === col.id;

          return (
            <div
              key={col.id}
              onDragOver={(e) => handleDragOver(e, col.id)}
              onDragLeave={() => setDragOverColId(null)}
              onDrop={(e) => handleDrop(e, col.defaultDropStage)}
              className={`flex flex-col rounded-xl bg-[#11151d]/90 border border-slate-800/90 border-t-2 ${
                col.accentClass
              } transition-all ${
                boardDensity === 'all11' ? 'min-w-[300px] max-w-[320px] shrink-0 snap-start' : 'min-h-[620px]'
              } ${
                isDropTarget ? 'ring-2 ring-amber-400/70 bg-slate-900/90' : ''
              }`}
            >
              {/* Column Header */}
              <div className="p-3 border-b border-slate-800/80 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-semibold text-white truncate">
                      {col.title}
                    </h3>
                    <span className="px-1.5 py-0.5 rounded bg-[#0b0d11] border border-slate-800 text-[10px] font-mono font-bold text-slate-300 tabular-nums">
                      {colDeals.length}
                    </span>
                  </div>
                  <p className="text-[10px] font-mono text-slate-400 truncate mt-0.5">
                    {col.subtitle}
                  </p>
                </div>
              </div>

              {/* Column Cards Container */}
              <div className="p-2.5 space-y-2.5 flex-1 overflow-y-auto max-h-[calc(100dvh-230px)]">
                {colDeals.length === 0 ? (
                  <div className="h-36 rounded-lg border border-dashed border-slate-800/80 flex flex-col items-center justify-center p-4 text-center">
                    <p className="text-[11px] font-mono text-slate-500">
                      No deals in {col.title}
                    </p>
                    <p className="text-[10px] text-slate-600 mt-1">
                      Drag a deal card here or advance stage
                    </p>
                  </div>
                ) : (
                  colDeals.map((deal) => {
                    const isSelected = deal.id === activeDealId;
                    const isAi = Boolean(deal.agentMetadata);
                    const score = deal.scoring.totalScore;
                    const tier = deal.scoring.tier;
                    const equityPct = deal.scoring.equityPercent;
                    const listingLink = resolveListingUrl(deal.listing);

                    return (
                      <article
                        key={deal.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, deal.id)}
                        onClick={() => onSelectDeal(deal.id)}
                        className={`group rounded-lg p-3 transition-all flex flex-col justify-between gap-2.5 cursor-pointer select-none border ${
                          isSelected
                            ? 'bg-[#171c26] border-amber-400/80 shadow-lg ring-1 ring-amber-400/30'
                            : 'bg-[#0b0d11] hover:bg-[#141923] border-slate-800/90 hover:border-slate-700'
                        }`}
                      >
                        {/* Top Section: Source Badge + Score + Stage Selector */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              {isAi ? (
                                <span
                                  title={`Ingested by ${deal.agentMetadata?.sourceAgentName}`}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-400/15 border border-amber-400/30 text-[10px] font-mono font-medium text-amber-300 truncate max-w-[145px]"
                                >
                                  <Bot className="w-3 h-3 text-amber-400 shrink-0" />
                                  <span className="truncate">
                                    {deal.agentMetadata?.sourceAgentName?.replace(
                                      "Lil' One ",
                                      ''
                                    ) || 'AI Agent'}
                                  </span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800/90 border border-slate-700/70 text-[10px] font-mono text-slate-300">
                                  <UserCheck className="w-3 h-3 text-emerald-400 shrink-0" />
                                  <span>Rep Sourced</span>
                                </span>
                              )}
                            </div>

                            {/* Score & Tier Pill */}
                            <div className="flex items-center gap-1 shrink-0">
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold tabular-nums border ${
                                  tier === 'Tier 1'
                                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                    : tier === 'Secondary'
                                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                    : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                }`}
                              >
                                {score}/10 · {tier}
                              </span>
                              {deals.length > 1 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onRemoveDeal(deal.id);
                                  }}
                                  title="Archive / Remove Card"
                                  className="opacity-0 group-hover:opacity-100 p-1 rounded text-slate-500 hover:text-rose-400 transition-opacity cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Property Address, Location & Back-Link to Original Listing */}
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="text-sm font-semibold text-white leading-snug group-hover:text-amber-300 transition-colors">
                                {deal.listing.address}
                              </h4>
                              <a
                                href={listingLink.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                title={`Open original listing (${listingLink.url})`}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700/80 hover:border-amber-400/60 text-[10px] font-mono font-medium text-amber-300 hover:text-amber-200 transition-colors shrink-0"
                              >
                                <span>{listingLink.label}</span>
                                <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                              </a>
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-slate-400 mt-0.5">
                              <span>
                                {deal.listing.city}, {deal.listing.state} {deal.listing.zip}
                              </span>
                              <span className="font-mono tabular-nums text-slate-400 flex items-center gap-1">
                                <Clock className="w-3 h-3 text-slate-500" />
                                {deal.listing.dom}d DOM
                              </span>
                            </div>
                          </div>

                          {/* Financial Metrics Grid (Tabular Monospace) */}
                          <div className="grid grid-cols-3 gap-1.5 p-2 rounded-md bg-[#11151d] border border-slate-800/80 font-mono tabular-nums">
                            <div>
                              <div className="text-[9px] uppercase text-slate-500">Asking</div>
                              <div className="text-xs font-semibold text-white">
                                ${(deal.listing.askingPrice / 1000).toFixed(0)}k
                              </div>
                            </div>
                            <div>
                              <div className="text-[9px] uppercase text-slate-500">Debt</div>
                              <div className="text-xs font-semibold text-slate-200">
                                {deal.listing.underlyingDebt === null
                                  ? 'Unknown'
                                  : deal.listing.underlyingDebt === 0
                                  ? '$0 F&C'
                                  : `$${(deal.listing.underlyingDebt / 1000).toFixed(0)}k`}
                              </div>
                            </div>
                            <div>
                              <div className="text-[9px] uppercase text-slate-500">Equity</div>
                              <div
                                className={`text-xs font-semibold ${
                                  equityPct !== null && equityPct >= 50
                                    ? 'text-emerald-400'
                                    : 'text-amber-300'
                                }`}
                              >
                                {equityPct !== null ? `${equityPct}%` : 'TBD'}
                              </div>
                            </div>
                          </div>

                          {/* Active Stack Summary Strip */}
                          <div className="flex items-center justify-between text-[11px] font-mono px-2 py-1 rounded bg-slate-900/90 border border-slate-800/70 text-slate-300 tabular-nums">
                            <span className="text-amber-300 font-medium truncate">
                              {deal.stack.structure}
                            </span>
                            <span>
                              ${(deal.stack.sellerDownPayment / 1000).toFixed(0)}k dn · $
                              {deal.stack.monthlyPayment.toLocaleString()}/mo
                            </span>
                          </div>

                          {/* Remarks or AI Underwriting Summary */}
                          <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                            {deal.agentMetadata?.transcriptSummary || deal.listing.listingRemarks}
                          </p>

                          {/* Disqualified Warning if Halted */}
                          {deal.isHalted && (
                            <div className="px-2 py-1 rounded bg-rose-950/50 border border-rose-800/60 text-[10px] font-mono text-rose-300 flex items-center gap-1.5">
                              <AlertOctagon className="w-3 h-3 text-rose-400 shrink-0" />
                              <span className="truncate">{deal.haltReason}</span>
                            </div>
                          )}
                        </div>

                        {/* Bottom Section: Stage Stepper + Constant Left/Center/Right Action Triggers */}
                        <div className="pt-2 border-t border-slate-800/80 space-y-2">
                          {/* Stage Control Bar */}
                          <div
                            className="flex items-center justify-between gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              disabled={deal.currentStage <= 1}
                              onClick={() => onMoveDealStage(deal.id, deal.currentStage - 1)}
                              title="Move back 1 stage"
                              className="p-1 rounded bg-slate-900 hover:bg-slate-800 disabled:opacity-30 border border-slate-800 text-slate-300 cursor-pointer"
                            >
                              <ChevronLeft className="w-3 h-3" />
                            </button>

                            <select
                              value={deal.currentStage}
                              onChange={(e) =>
                                onMoveDealStage(deal.id, Number(e.target.value))
                              }
                              className="flex-1 bg-slate-900 border border-slate-800 rounded px-1.5 py-0.5 text-[10px] font-mono text-slate-200 focus:outline-none focus:border-amber-400 cursor-pointer truncate"
                            >
                              {Array.from({ length: 11 }, (_, i) => i + 1).map((stg) => (
                                <option
                                  key={stg}
                                  value={stg}
                                  disabled={
                                    (deal.isHalted && stg > 2) ||
                                    (deal.scoring.tier === 'Secondary' && stg > 8)
                                  }
                                >
                                  Stg {stg}: {STAGE_NAMES[stg]}
                                </option>
                              ))}
                            </select>

                            <button
                              type="button"
                              disabled={
                                deal.currentStage >= 11 ||
                                (deal.isHalted && deal.currentStage >= 2) ||
                                (deal.scoring.tier === 'Secondary' && deal.currentStage >= 8)
                              }
                              onClick={() => onMoveDealStage(deal.id, deal.currentStage + 1)}
                              title="Advance 1 stage"
                              className="p-1 rounded bg-slate-900 hover:bg-slate-800 disabled:opacity-30 border border-slate-800 text-slate-300 cursor-pointer"
                            >
                              <ChevronRight className="w-3 h-3" />
                            </button>
                          </div>

                          {/* 3 Pinned Bottom Action Buttons: Left Drawer (Calc), Center (Cockpit), Right Drawer (Outreach/LOI) */}
                          <div
                            className="grid grid-cols-3 gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => onOpenLeftCalculator(deal.id)}
                              title="Open Left Drawer: Deal Calculator & Stack Builder"
                              className="py-1.5 px-1.5 rounded bg-amber-400/10 hover:bg-amber-400/20 border border-amber-400/30 text-amber-300 text-[10px] font-mono font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                            >
                              <Calculator className="w-3 h-3 shrink-0" />
                              <span>Stack</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onOpenCallCockpit(deal.id)}
                              title="Open Split-View Live In-Call Cockpit"
                              className="py-1.5 px-1.5 rounded bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-[10px] font-mono font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                            >
                              <PhoneCall className="w-3 h-3 shrink-0" />
                              <span>Cockpit</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                onOpenRightOutreach(
                                  deal.id,
                                  deal.currentStage >= 9 ? 'loi' : 'outreach'
                                )
                              }
                              title="Open Right Drawer: Outreach, Calls, SMS, Scripts & LOI"
                              className="py-1.5 px-1.5 rounded bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 text-sky-300 text-[10px] font-mono font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                            >
                              <Send className="w-3 h-3 shrink-0" />
                              <span>{deal.currentStage >= 9 ? 'LOI' : 'Outreach'}</span>
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
