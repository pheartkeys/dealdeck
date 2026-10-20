import React, { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { FullDealSession } from '../types/deal';
import { SAMPLE_BENCHMARK_DEALS } from '../services/sampleDeals';
import { calculateMatrixScore } from '../services/scoringEngine';
import {
  TrendingUp,
  Target,
  ArrowLeft,
  BarChart3,
  Building,
  CheckSquare,
  Square,
  ArrowRight,
  Filter,
  RefreshCw,
  Download,
  Calendar,
  Layers,
  AlertCircle,
  CheckCircle2,
  Zap,
  Clock,
  Award,
} from 'lucide-react';

interface PerformanceDashboardProps {
  session: FullDealSession;
  onBackToDeal: () => void;
  onSelectStage: (stage: number) => void;
  onSwitchDeal?: (dealId: string) => void;
}

const STAGE_NAMES: Record<number, string> = {
  1: '1. Source',
  2: '2. Score',
  3: '3. Record',
  4: '4. Contact',
  5: '5. Call 1',
  6: '6. Questions',
  7: '7. Stack',
  8: '8. Call 2',
  9: '9. LOI',
  10: '10. TC Handoff',
  11: '11. Disposition',
};

// Stage-to-stage conversion funnel data
const STAGE_FUNNEL_DATA = [
  { stage: '1. Sourced', count: 184, conversion: '100%', dropOff: '0%', fill: '#64748B' },
  { stage: '2. Scored Tier-1', count: 82, conversion: '44.5%', dropOff: '55.5%', fill: '#8B5CF6' },
  { stage: '3. Recorded', count: 76, conversion: '41.3%', dropOff: '7.3%', fill: '#6366F1' },
  { stage: '4. Contacted', count: 64, conversion: '34.8%', dropOff: '15.8%', fill: '#3B82F6' },
  { stage: '5. Call 1 Done', count: 52, conversion: '28.3%', dropOff: '18.7%', fill: '#0EA5E9' },
  { stage: '6. Questionnaire', count: 44, conversion: '23.9%', dropOff: '15.4%', fill: '#06B6D4' },
  { stage: '7. Stack Built', count: 38, conversion: '20.7%', dropOff: '13.6%', fill: '#14B8A6' },
  { stage: '8. Call 2 Pitched', count: 31, conversion: '16.8%', dropOff: '18.4%', fill: '#10B981' },
  { stage: '9. LOI Out', count: 24, conversion: '13.0%', dropOff: '22.6%', fill: '#F59E0B' },
  { stage: '10. TC Handoff', count: 18, conversion: '9.8%', dropOff: '25.0%', fill: '#F97316' },
  { stage: '11. Assigned/Dispo', count: 15, conversion: '8.2%', dropOff: '16.7%', fill: '#EF4444' },
];

// Monthly acquisition volume and wholesale assignment fees
const MONTHLY_VOLUME_DATA = [
  { month: 'May 2026', dealsClosed: 2, totalVolumeM: 0.72, projectedFeeK: 70, teamShareK: 17.5 },
  { month: 'Jun 2026', dealsClosed: 3, totalVolumeM: 1.15, projectedFeeK: 105, teamShareK: 26.25 },
  { month: 'Jul 2026', dealsClosed: 2, totalVolumeM: 0.84, projectedFeeK: 70, teamShareK: 17.5 },
  { month: 'Aug 2026', dealsClosed: 4, totalVolumeM: 1.62, projectedFeeK: 140, teamShareK: 35.0 },
  { month: 'Sep 2026', dealsClosed: 3, totalVolumeM: 1.28, projectedFeeK: 105, teamShareK: 26.25 },
  { month: 'Oct 2026 (MTD)', dealsClosed: 1, totalVolumeM: 0.38, projectedFeeK: 35, teamShareK: 8.75 },
];

// Portfolio regional distribution
const REGIONAL_DISTRIBUTION_DATA = [
  { state: 'Missouri (MO)', value: 24, color: '#F59E0B' },
  { state: 'Texas (TX)', value: 18, color: '#8B5CF6' },
  { state: 'Tennessee (TN)', value: 10, color: '#3B82F6' },
  { state: 'Oklahoma (OK)', value: 8, color: '#10B981' },
];

interface ManagedLead {
  id: string;
  address: string;
  city: string;
  state: string;
  askingPrice: number;
  dom: number;
  matrixScore: number;
  tier: 'Tier 1' | 'Secondary' | 'Dead';
  stage: number;
  callback: string;
  isCurrentDeal?: boolean;
}

export const PerformanceDashboard: React.FC<PerformanceDashboardProps> = ({
  session,
  onBackToDeal,
  onSelectStage,
}) => {
  // Initialize batch management leads with active session deal + all benchmark deals
  const [leads, setLeads] = useState<ManagedLead[]>(() => {
    const list: ManagedLead[] = [
      {
        id: session.pipelineRecord.leadId || 'ACTIVE-001',
        address: session.listing.address,
        city: session.listing.city,
        state: session.listing.state,
        askingPrice: session.listing.askingPrice,
        dom: session.listing.dom,
        matrixScore: session.scoring.totalScore,
        tier: session.scoring.tier,
        stage: session.currentStage,
        callback: session.pipelineRecord.callback || 'Tomorrow 3:00 PM',
        isCurrentDeal: true,
      },
    ];

    SAMPLE_BENCHMARK_DEALS.forEach((bm, idx) => {
      // Avoid duplicate address if active deal is already from sample
      if (bm.listing.address !== session.listing.address) {
        const sc = calculateMatrixScore(bm.listing);
        list.push({
          id: `BM-${100 + idx}`,
          address: bm.listing.address,
          city: bm.listing.city,
          state: bm.listing.state,
          askingPrice: bm.listing.askingPrice,
          dom: bm.listing.dom,
          matrixScore: sc.totalScore,
          tier: sc.tier,
          stage: sc.tier === 'Dead' ? 2 : (idx % 8) + 1,
          callback: 'Tomorrow 3:30 PM',
          isCurrentDeal: false,
        });
      }
    });

    return list;
  });

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [targetStage, setTargetStage] = useState<number>(3);
  const [targetTier, setTargetTier] = useState<'Tier 1' | 'Secondary' | 'Dead'>('Tier 1');
  const [targetCallback, setTargetCallback] = useState<string>('Tomorrow 3:00 PM');
  const [batchActionNotice, setBatchActionNotice] = useState<string | null>(null);

  const isAllSelected = leads.length > 0 && selectedIds.size === leads.length;

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(leads.map((l) => l.id)));
    }
  };

  const handleToggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Bulk Action 1: Move selected deals to a target stage
  const handleBulkMoveStage = () => {
    if (selectedIds.size === 0) return;
    const count = selectedIds.size;
    setLeads((prev) =>
      prev.map((lead) => {
        if (selectedIds.has(lead.id)) {
          return { ...lead, stage: targetStage };
        }
        return lead;
      })
    );

    // If active deal was part of bulk move, sync stage
    const activeLead = leads.find((l) => l.isCurrentDeal);
    if (activeLead && selectedIds.has(activeLead.id)) {
      onSelectStage(targetStage);
    }

    setBatchActionNotice(`Bulk Action: Successfully moved ${count} leads to Stage ${targetStage} (${STAGE_NAMES[targetStage]}).`);
    setTimeout(() => setBatchActionNotice(null), 4000);
  };

  // Bulk Action 2: Update Tier
  const handleBulkUpdateTier = () => {
    if (selectedIds.size === 0) return;
    const count = selectedIds.size;
    setLeads((prev) =>
      prev.map((lead) => {
        if (selectedIds.has(lead.id)) {
          return { ...lead, tier: targetTier };
        }
        return lead;
      })
    );
    setBatchActionNotice(`Bulk Action: Updated ${count} leads to ${targetTier}.`);
    setTimeout(() => setBatchActionNotice(null), 4000);
  };

  // Bulk Action 3: Set Callbacks
  const handleBulkSetCallback = () => {
    if (selectedIds.size === 0) return;
    const count = selectedIds.size;
    setLeads((prev) =>
      prev.map((lead) => {
        if (selectedIds.has(lead.id)) {
          return { ...lead, callback: targetCallback };
        }
        return lead;
      })
    );
    setBatchActionNotice(`Bulk Action: Scheduled callback "${targetCallback}" across ${count} leads.`);
    setTimeout(() => setBatchActionNotice(null), 4000);
  };

  // Bulk Action 4: Re-Score
  const handleBulkReScore = () => {
    if (selectedIds.size === 0) return;
    const count = selectedIds.size;
    setLeads((prev) =>
      prev.map((lead) => {
        if (selectedIds.has(lead.id)) {
          // Re-verify against matrix rules
          const sampleMatch = SAMPLE_BENCHMARK_DEALS.find((s) => s.listing.address === lead.address);
          const listingToScore = sampleMatch ? sampleMatch.listing : session.listing;
          const sc = calculateMatrixScore(listingToScore);
          return {
            ...lead,
            matrixScore: sc.totalScore,
            tier: sc.tier,
          };
        }
        return lead;
      })
    );
    setBatchActionNotice(`Bulk Action: Re-underwrote and scored ${count} leads against Matrix rules.`);
    setTimeout(() => setBatchActionNotice(null), 4000);
  };

  // Bulk Action 5: Export CSV
  const handleBulkExportCsv = () => {
    const exportItems = leads.filter((l) => (selectedIds.size > 0 ? selectedIds.has(l.id) : true));
    const headers = ['Lead ID', 'Address', 'City', 'State', 'Price', 'DOM', 'Score', 'Tier', 'Stage', 'Callback'];
    const rows = exportItems.map((l) => [
      l.id,
      `"${l.address}"`,
      l.city,
      l.state,
      l.askingPrice,
      l.dom,
      l.matrixScore,
      l.tier,
      l.stage,
      `"${l.callback}"`,
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wethree_bulk_pipeline_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setBatchActionNotice(`Exported ${exportItems.length} leads to CSV.`);
    setTimeout(() => setBatchActionNotice(null), 3000);
  };

  // Dynamic Quick Stats Calculations
  const dealsInProgress = leads.filter((l) => l.stage < 11 && l.tier !== 'Dead');
  const totalDealsInProgress = dealsInProgress.length;
  const tier1InProgress = dealsInProgress.filter((l) => l.tier === 'Tier 1').length;
  const secondaryInProgress = dealsInProgress.filter((l) => l.tier === 'Secondary').length;
  const inNegotiationCount = dealsInProgress.filter((l) => l.stage >= 7).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-amber-400">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>WeThree // Acquisitions Intelligence & Operations</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white mt-1">
            Performance Dashboard & Bulk Operations
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Visualizes conversion velocity, portfolio acquisition volume, and gives managers live bulk stage movement tools to process multiple leads simultaneously.
          </p>
        </div>

        <button
          onClick={onBackToDeal}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-lg transition-colors flex items-center gap-2 self-start sm:self-auto shrink-0 border border-slate-700 shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Active Deal ({session.listing.address.slice(0, 16)}...)</span>
        </button>
      </div>

      {/* QUICK STATS SUMMARY ROW */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl relative overflow-hidden">
        {/* Subtle decorative glow */}
        <div className="absolute top-0 right-0 w-80 h-40 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-4 mb-4 border-b border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-amber-400/10 border border-amber-400/20 text-amber-400">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-bold font-mono uppercase tracking-wider text-white">
                  Quick Stats Summary // Active Acquisition Pipeline
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Live Sync
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Key velocity, close cycle SLA benchmarks, and win rate indicators across all monitored deals.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs font-mono text-slate-400">
            <span className="flex items-center gap-1.5 text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Real-Time Deal Desk Pulse</span>
            </span>
          </div>
        </div>

        {/* The 3 Core Required Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: Total Deals in Progress */}
          <div className="bg-slate-950/80 border border-slate-800/90 rounded-xl p-4 flex flex-col justify-between group hover:border-slate-700 transition-colors">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider text-slate-400 font-mono">
                  Total Deals in Progress
                </span>
                <span className="text-[11px] font-mono text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded border border-amber-400/20">
                  Stages 1–10
                </span>
              </div>
              <div className="flex items-baseline gap-2 pt-1">
                <span className="text-3xl font-extrabold font-mono text-white">
                  {totalDealsInProgress}
                </span>
                <span className="text-xs text-slate-400 font-sans">
                  active deals in flight
                </span>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-900 space-y-1.5 text-xs text-slate-400">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Tier 1 Qualified (Active):</span>
                <span className="font-mono text-emerald-400 font-semibold">{tier1InProgress} deals</span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Secondary (Nurture Pool):</span>
                <span className="font-mono text-amber-300 font-semibold">{secondaryInProgress} deals</span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">In LOI / Underwriting (Stage 7+):</span>
                <span className="font-mono text-violet-400 font-semibold">{inNegotiationCount} deals</span>
              </div>
            </div>
          </div>

          {/* Card 2: Average Days-to-Close */}
          <div className="bg-slate-950/80 border border-slate-800/90 rounded-xl p-4 flex flex-col justify-between group hover:border-slate-700 transition-colors">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider text-slate-400 font-mono">
                  Average Days-to-Close
                </span>
                <span className="text-[11px] font-mono text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded border border-emerald-400/20">
                  -2.6d Ahead of SLA
                </span>
              </div>
              <div className="flex items-baseline gap-2 pt-1">
                <span className="text-3xl font-extrabold font-mono text-emerald-400">
                  21.4
                </span>
                <span className="text-xs text-slate-400 font-sans">
                  days (Ingestion → Dispo)
                </span>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-900 space-y-1.5 text-xs text-slate-400">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Target Cycle SLA:</span>
                <span className="font-mono text-slate-200">24.0 Days</span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Discovery-to-Pitch (Stages 1–8):</span>
                <span className="font-mono text-slate-200">14.2 Days avg</span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">LOI-to-Disposition (Stages 9–11):</span>
                <span className="font-mono text-emerald-300">7.2 Days avg</span>
              </div>
            </div>
          </div>

          {/* Card 3: Current Pipeline Win Rate */}
          <div className="bg-slate-950/80 border border-slate-800/90 rounded-xl p-4 flex flex-col justify-between group hover:border-slate-700 transition-colors">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider text-slate-400 font-mono">
                  Current Pipeline Win Rate
                </span>
                <span className="text-[11px] font-mono text-violet-400 bg-violet-400/10 px-2 py-0.5 rounded border border-violet-400/20">
                  +2.4% vs Q2
                </span>
              </div>
              <div className="flex items-baseline gap-2 pt-1">
                <span className="text-3xl font-extrabold font-mono text-white">
                  8.2%
                </span>
                <span className="text-xs text-slate-400 font-sans">
                  overall (18.3% Tier 1)
                </span>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-900 space-y-1.5 text-xs text-slate-400">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Ingested to Closed:</span>
                <span className="font-mono text-emerald-400 font-semibold">15 of 184 (8.2%)</span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Tier 1 Qualified Win Rate:</span>
                <span className="font-mono text-amber-300 font-semibold">15 of 82 (18.3%)</span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">LOI Executed to Dispo:</span>
                <span className="font-mono text-violet-300 font-semibold">15 of 24 (62.5%)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* High-Level Metric Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-1">
          <div className="text-[11px] uppercase tracking-wider text-slate-500 font-mono">Total Volume Underwritten</div>
          <div className="text-3xl font-bold font-mono text-white">$5.99M</div>
          <div className="text-xs text-slate-400 font-sans flex items-center gap-1.5 pt-1">
            <span className="text-emerald-400 font-semibold">+18.4%</span>
            <span>vs previous quarter</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-1">
          <div className="text-[11px] uppercase tracking-wider text-slate-500 font-mono">Stage 1 → 11 Conversion</div>
          <div className="text-3xl font-bold font-mono text-emerald-400">8.2%</div>
          <div className="text-xs text-slate-400 font-sans flex items-center gap-1.5 pt-1">
            <span>15 Closed out of 184 Ingested</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-1">
          <div className="text-[11px] uppercase tracking-wider text-slate-500 font-mono">Projected Fee Realization</div>
          <div className="text-3xl font-bold font-mono text-amber-400">$525,000</div>
          <div className="text-xs text-slate-400 font-sans flex items-center gap-1.5 pt-1">
            <span>Avg $35,000 spread per closed deal</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-1">
          <div className="text-[11px] uppercase tracking-wider text-slate-500 font-mono">WeThree Team Share (25%)</div>
          <div className="text-3xl font-bold font-mono text-violet-400">$131,250</div>
          <div className="text-xs text-slate-400 font-sans flex items-center gap-1.5 pt-1">
            <span>$8,750 per closed assignment</span>
          </div>
        </div>
      </div>

      {/* FEATURE 4: BATCH LEAD OPERATIONS & BULK STAGE MOVEMENT PANEL */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="px-6 py-4 bg-slate-800/50 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-sm font-bold text-white uppercase font-mono tracking-wider">
                Manager Pipeline Command: Bulk Stage Movement & Batch Update
              </h2>
              <p className="text-xs text-slate-400">
                Select multiple leads below to bulk-shift stages, re-score, schedule callbacks, or update acquisition tiers.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-amber-400 bg-amber-400/10 px-2.5 py-1 rounded-md border border-amber-400/20">
              {selectedIds.size} of {leads.length} Leads Selected
            </span>
          </div>
        </div>

        {/* Bulk Action Controls Bar */}
        <div className="p-4 bg-slate-950/70 border-b border-slate-800/80 flex flex-wrap items-center gap-3 text-xs">
          {/* Action 1: Bulk Stage Movement */}
          <div className="flex items-center gap-2 bg-slate-900 p-2 rounded-xl border border-slate-800">
            <span className="font-medium text-slate-300 font-mono">Move to:</span>
            <select
              value={targetStage}
              onChange={(e) => setTargetStage(Number(e.target.value))}
              className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400 font-mono"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((stg) => (
                <option key={stg} value={stg}>
                  Stage {stg}: {STAGE_NAMES[stg]}
                </option>
              ))}
            </select>
            <button
              onClick={handleBulkMoveStage}
              disabled={selectedIds.size === 0}
              className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-semibold rounded-lg transition-colors flex items-center gap-1 shrink-0 font-mono"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>Apply Stage Move</span>
            </button>
          </div>

          {/* Action 2: Batch Tier Update */}
          <div className="flex items-center gap-2 bg-slate-900 p-2 rounded-xl border border-slate-800">
            <span className="font-medium text-slate-300 font-mono">Set Tier:</span>
            <select
              value={targetTier}
              onChange={(e) => setTargetTier(e.target.value as any)}
              className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400 font-mono"
            >
              <option value="Tier 1">Tier 1 (Live Call)</option>
              <option value="Secondary">Secondary (Bulk Nurture)</option>
              <option value="Dead">Dead (Halted)</option>
            </select>
            <button
              onClick={handleBulkUpdateTier}
              disabled={selectedIds.size === 0}
              className="px-3 py-1.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white font-medium rounded-lg transition-colors shrink-0 font-mono"
            >
              Update Tier
            </button>
          </div>

          {/* Action 3: Batch Callback Scheduler */}
          <div className="flex items-center gap-2 bg-slate-900 p-2 rounded-xl border border-slate-800">
            <span className="font-medium text-slate-300 font-mono">Callback:</span>
            <select
              value={targetCallback}
              onChange={(e) => setTargetCallback(e.target.value)}
              className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400 font-mono"
            >
              <option value="Today 4:00 PM">Today 4:00 PM</option>
              <option value="Tomorrow 3:00 PM">Tomorrow 3:00 PM</option>
              <option value="Thursday 11:00 AM">Thursday 11:00 AM</option>
              <option value="Friday 2:00 PM">Friday 2:00 PM</option>
              <option value="Next Monday 10:00 AM">Next Monday 10:00 AM</option>
            </select>
            <button
              onClick={handleBulkSetCallback}
              disabled={selectedIds.size === 0}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 font-medium rounded-lg transition-colors shrink-0 flex items-center gap-1 font-mono"
            >
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              <span>Set Callback</span>
            </button>
          </div>

          {/* Action 4: Re-Score & Export */}
          <button
            onClick={handleBulkReScore}
            disabled={selectedIds.size === 0}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 font-medium rounded-xl transition-colors flex items-center gap-1.5 border border-slate-700 font-mono"
            title="Recalculate Matrix Scores for selected leads"
          >
            <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
            <span>Re-Score</span>
          </button>

          <button
            onClick={handleBulkExportCsv}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium rounded-xl transition-colors flex items-center gap-1.5 border border-slate-700 font-mono ml-auto"
            title="Export leads to CSV"
          >
            <Download className="w-3.5 h-3.5 text-sky-400" />
            <span>Export CSV</span>
          </button>
        </div>

        {/* Live Notification Banner */}
        {batchActionNotice && (
          <div className="px-6 py-2.5 bg-emerald-950/40 border-b border-emerald-800/60 text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="font-mono">{batchActionNotice}</span>
          </div>
        )}

        {/* Multi-Select Leads Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-950 text-slate-400 font-mono text-[11px] uppercase border-b border-slate-800">
              <tr>
                <th className="py-3 px-4 w-10 text-center">
                  <button
                    onClick={handleToggleSelectAll}
                    className="text-slate-400 hover:text-white transition-colors"
                    title={isAllSelected ? 'Deselect All' : 'Select All'}
                  >
                    {isAllSelected ? (
                      <CheckSquare className="w-4 h-4 text-amber-400" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>
                <th className="py-3 px-3">Lead ID</th>
                <th className="py-3 px-4">Property Address</th>
                <th className="py-3 px-3">State</th>
                <th className="py-3 px-3 text-right">Price</th>
                <th className="py-3 px-3 text-center">DOM</th>
                <th className="py-3 px-3 text-center">Score</th>
                <th className="py-3 px-3 text-center">Tier</th>
                <th className="py-3 px-4">Current Stage</th>
                <th className="py-3 px-3">Callback</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {leads.map((lead) => {
                const isSelected = selectedIds.has(lead.id);
                return (
                  <tr
                    key={lead.id}
                    className={`transition-colors ${
                      isSelected
                        ? 'bg-amber-500/10 hover:bg-amber-500/15'
                        : lead.isCurrentDeal
                        ? 'bg-slate-800/30 hover:bg-slate-800/50'
                        : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => handleToggleSelectOne(lead.id)}
                        className="text-slate-400 hover:text-white transition-colors"
                      >
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-amber-400" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                    </td>

                    <td className="py-3 px-3 font-mono font-bold text-amber-400">
                      {lead.id}
                      {lead.isCurrentDeal && (
                        <span className="ml-1.5 px-1.5 py-0.2 bg-amber-400 text-slate-950 font-bold text-[9px] rounded uppercase font-sans">
                          Active
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 font-medium text-slate-200">
                      <div>{lead.address}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{lead.city}, {lead.state}</div>
                    </td>

                    <td className="py-3 px-3 font-mono text-slate-300">{lead.state}</td>

                    <td className="py-3 px-3 text-right font-mono text-white">
                      ${lead.askingPrice.toLocaleString()}
                    </td>

                    <td className="py-3 px-3 text-center font-mono text-slate-300">
                      {lead.dom}d
                    </td>

                    <td className="py-3 px-3 text-center font-mono font-bold text-white">
                      {lead.matrixScore}/10
                    </td>

                    <td className="py-3 px-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                          lead.tier === 'Tier 1'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : lead.tier === 'Secondary'
                            ? 'bg-violet-500/20 text-violet-300 border border-violet-500/30'
                            : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        }`}
                      >
                        {lead.tier}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className="w-5 h-5 rounded-full bg-slate-800 text-amber-400 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                          {lead.stage}
                        </span>
                        <span className="font-mono text-slate-300 text-[11px] truncate max-w-[120px]">
                          {STAGE_NAMES[lead.stage] || `Stage ${lead.stage}`}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-3 font-mono text-amber-300 text-[11px]">
                      {lead.callback}
                    </td>

                    <td className="py-3 px-4 text-right">
                      {lead.isCurrentDeal ? (
                        <button
                          onClick={onBackToDeal}
                          className="px-2.5 py-1 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded text-[11px] font-mono transition-colors"
                        >
                          View Live
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            // Find matching benchmark and switch to it
                            const sampleMatch = SAMPLE_BENCHMARK_DEALS.find((s) => s.listing.address === lead.address);
                            if (sampleMatch) {
                              onSelectStage(lead.stage);
                              onBackToDeal();
                            }
                          }}
                          className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[11px] font-mono transition-colors"
                        >
                          Stage {lead.stage}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Chart 1: Funnel Conversion Across All 11 Stages */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
              <Target className="w-4 h-4 text-amber-400" />
              <span>Conversion Funnel Velocity Across the 11 Stages</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Cumulative deals surviving each progressive qualification filter from sourcing to assignment.
            </p>
          </div>
          <span className="text-[11px] font-mono text-slate-400">Trailing 180 Days</span>
        </div>

        <div className="h-72 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={STAGE_FUNNEL_DATA}
              margin={{ top: 10, right: 10, left: -20, bottom: 25 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
              <XAxis
                dataKey="stage"
                stroke="#64748B"
                fontSize={10}
                tickLine={false}
                interval={0}
                angle={-25}
                textAnchor="end"
              />
              <YAxis stroke="#64748B" fontSize={11} tickLine={false} />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-slate-950 border border-slate-700 p-3 rounded-lg shadow-xl text-xs space-y-1">
                        <div className="font-bold text-white">{data.stage}</div>
                        <div className="text-slate-300 font-mono">
                          Surviving Deals: <strong className="text-amber-400">{data.count}</strong>
                        </div>
                        <div className="text-slate-300 font-mono">
                          Cumulative Conversion: <strong className="text-emerald-400">{data.conversion}</strong>
                        </div>
                        <div className="text-slate-400 font-mono text-[10px]">
                          Stage Drop-Off: {data.dropOff}
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {STAGE_FUNNEL_DATA.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Row 2: Monthly Volume & Geographic Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Volume Area Chart */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <span>Monthly Closed Acquisition Volume ($M)</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Total contracted real estate volume funded creatively by WeThree.
              </p>
            </div>
            <span className="text-[11px] font-mono text-emerald-400">Total: $5.99M</span>
          </div>

          <div className="h-64 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={MONTHLY_VOLUME_DATA}
                margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
              >
                <defs>
                  <linearGradient id="volumeGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="month" stroke="#64748B" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} tickFormatter={(val) => `$${val}M`} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-slate-950 border border-slate-700 p-3 rounded-lg shadow-xl text-xs space-y-1">
                          <div className="font-bold text-white">{data.month}</div>
                          <div className="text-slate-300 font-mono">
                            Volume: <strong className="text-emerald-400">${data.totalVolumeM}M</strong>
                          </div>
                          <div className="text-slate-300 font-mono">
                            Deals Closed: <strong className="text-white">{data.dealsClosed}</strong>
                          </div>
                          <div className="text-slate-300 font-mono">
                            Projected Fee Spread: <strong className="text-amber-400">${data.projectedFeeK}k</strong>
                          </div>
                          <div className="text-slate-300 font-mono text-[10px]">
                            Team Share (25%): <strong className="text-violet-400">${data.teamShareK}k</strong>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="totalVolumeM"
                  stroke="#10B981"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#volumeGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Geographic Distribution Pie Chart */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 flex flex-col justify-between">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
              <Building className="w-4 h-4 text-amber-400" />
              <span>Target Market Footprint</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Active creative holdings across 4 core jurisdictions.
            </p>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={REGIONAL_DISTRIBUTION_DATA}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {REGIONAL_DISTRIBUTION_DATA.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-slate-950 border border-slate-700 p-2.5 rounded-lg shadow-xl text-xs space-y-0.5">
                          <div className="font-bold text-white">{data.state}</div>
                          <div className="text-slate-300 font-mono">
                            Properties: <strong className="text-amber-400">{data.value}</strong>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-1">
            {REGIONAL_DISTRIBUTION_DATA.map((item) => (
              <div key={item.state} className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                <span className="text-slate-300 text-[11px] truncate">{item.state}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
