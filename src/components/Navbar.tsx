import React from 'react';
import { FullDealSession } from '../types/deal';
import { SAMPLE_BENCHMARK_DEALS } from '../services/sampleDeals';
import { STANDARD_STAGE_CYCLE_DAYS } from '../services/dealStore';
import {
  Building2,
  CheckCircle2,
  AlertOctagon,
  Sparkles,
  LogOut,
  FileSpreadsheet,
  BarChart3,
  Printer,
  StickyNote,
  Clock,
  History,
  Bot,
  PhoneCall,
  Download,
  WifiOff,
} from 'lucide-react';
import { googleSignIn, googleLogout } from '../services/workspaceService';
import { User } from 'firebase/auth';

interface NavbarProps {
  session: FullDealSession;
  savedDeals?: FullDealSession[];
  onSelectStage: (stage: number) => void;
  onSelectBenchmark: (id: string) => void;
  onSwitchSavedDeal?: (id: string) => void;
  currentUser: User | null;
  onAuthChange: (user: User | null) => void;
  onOpenNewModal: () => void;
  isDashboardOpen: boolean;
  onToggleDashboard: () => void;
  isCockpitOpen?: boolean;
  onToggleCockpit?: () => void;
  isAgentInboxOpen?: boolean;
  onToggleAgentInbox?: () => void;
  agentUnreadCount?: number;
  onOpenPrintModal: () => void;
  isNotesOpen: boolean;
  onToggleNotes: () => void;
  notesCount: number;
  isAuditOpen?: boolean;
  onToggleAudit?: () => void;
  auditCount?: number;
  canInstallPwa?: boolean;
  isStandalonePwa?: boolean;
  isOnline?: boolean;
  onInstallPwa?: () => void;
}

const STAGES = [
  { num: 1, name: 'Source', milestone: 'Sourcing & Triage' },
  { num: 2, name: 'Score', milestone: 'Sourcing & Triage' },
  { num: 3, name: 'Record', milestone: 'Fact-Finding & Outreach' },
  { num: 4, name: 'Contact', milestone: 'Fact-Finding & Outreach' },
  { num: 5, name: 'Call 1', milestone: 'Fact-Finding & Outreach' },
  { num: 6, name: 'Questions', milestone: 'Structure & Negotiation' },
  { num: 7, name: 'Stack', milestone: 'Structure & Negotiation' },
  { num: 8, name: 'Call 2', milestone: 'Structure & Negotiation' },
  { num: 9, name: 'LOI', milestone: 'Contract & Disposition' },
  { num: 10, name: 'TC Handoff', milestone: 'Contract & Disposition' },
  { num: 11, name: 'Disposition', milestone: 'Contract & Disposition' },
];

export const Navbar: React.FC<NavbarProps> = ({
  session,
  savedDeals = [],
  onSelectStage,
  onSelectBenchmark,
  onSwitchSavedDeal,
  currentUser,
  onAuthChange,
  onOpenNewModal,
  isDashboardOpen,
  onToggleDashboard,
  isCockpitOpen = false,
  onToggleCockpit,
  isAgentInboxOpen = false,
  onToggleAgentInbox,
  agentUnreadCount = 0,
  onOpenPrintModal,
  isNotesOpen,
  onToggleNotes,
  notesCount,
  isAuditOpen = false,
  onToggleAudit,
  auditCount = 0,
  canInstallPwa = false,
  isStandalonePwa = false,
  isOnline = true,
  onInstallPwa,
}) => {
  const [isSigningIn, setIsSigningIn] = React.useState(false);

  const handleLogin = async () => {
    try {
      setIsSigningIn(true);
      const res = await googleSignIn();
      if (res) onAuthChange(res.user);
    } catch (err: any) {
      console.error('Google sign in error:', err);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleLogout = async () => {
    await googleLogout();
    onAuthChange(null);
  };

  const currentStage = session.currentStage;
  const isDisqualified = session.scoring.disqualified;
  const isDead = session.scoring.tier === 'Dead';
  const isSecondary = session.scoring.tier === 'Secondary';

  const currentStageDays = session.stageDurationsDays?.[currentStage] ?? 1;
  const standardCycleDays = STANDARD_STAGE_CYCLE_DAYS[currentStage] ?? 2;
  const isStageExceeded = currentStageDays > standardCycleDays;
  const isStageApproaching = currentStageDays === standardCycleDays;

  return (
    <header className="sticky top-0 z-40 bg-slate-950/98 backdrop-blur-md border-b border-slate-800/90 shadow-md">
      {/* Primary Terminal Command Row */}
      <div className="w-full px-3 sm:px-6 py-2.5 flex items-center justify-between gap-3 lg:gap-6 border-b border-slate-900">
        {/* Left: Brand Identity & Active Deal Context */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Building2 className="w-4 h-4" />
            </div>
            <span className="text-sm font-bold tracking-tight text-white whitespace-nowrap">
              WeThree Deal Desk
            </span>
            {isStandalonePwa && (
              <span className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[9px] font-mono font-bold text-emerald-400 uppercase tracking-wider">
                PWA
              </span>
            )}
            {!isOnline && (
              <span
                title="Offline Mode: Local deal underwriting, scripts, and capital stack modeling remain 100% functional."
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-[10px] font-mono font-bold text-amber-300"
              >
                <WifiOff className="w-3 h-3 text-amber-400" />
                <span className="hidden sm:inline">OFFLINE</span>
              </span>
            )}
          </div>

          <div className="h-4 w-px bg-slate-800 hidden sm:block" />

          {/* Active Target Deal Selector (Supports Workspace History + Benchmarks) */}
          <div className="flex items-center gap-2">
            <select
              value=""
              onChange={(e) => {
                const val = e.target.value;
                if (!val) return;
                if (val.startsWith('saved:') && onSwitchSavedDeal) {
                  onSwitchSavedDeal(val.replace('saved:', ''));
                } else {
                  onSelectBenchmark(val);
                }
              }}
              title="Switch Active Target Deal"
              className="bg-slate-900 hover:bg-slate-850 border border-slate-700/80 rounded-md px-2.5 py-1 text-slate-200 text-xs font-mono font-medium focus:outline-none focus:border-amber-400 transition-colors max-w-[180px] sm:max-w-[240px] md:max-w-[300px] truncate cursor-pointer"
            >
              <option value="" disabled>
                {session.listing.address} ({session.listing.city}, {session.listing.state})
              </option>
              {savedDeals.length > 1 && (
                <optgroup label="Recent Workspace & AI Agent Leads">
                  {savedDeals.map((d) => (
                    <option key={d.id} value={`saved:${d.id}`}>
                      [{d.id}] {d.listing.address} ({d.listing.city}, {d.listing.state}) — Stg {d.currentStage}
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Benchmark Calibration Files">
                {SAMPLE_BENCHMARK_DEALS.map((deal) => (
                  <option key={deal.id} value={deal.id}>
                    {deal.name}
                  </option>
                ))}
              </optgroup>
            </select>

            {/* Quick Metrics Unboxed Text */}
            <div className="hidden xl:flex items-center gap-2 text-[11px] font-mono tabular-nums text-slate-400">
              <span className="text-white font-semibold">${(session.listing.askingPrice / 1000).toFixed(0)}k</span>
              <span className="text-slate-600">·</span>
              <span>{session.listing.dom}d DOM</span>
              <span className="text-slate-600">·</span>
              <span className={`font-semibold ${session.scoring.tier === 'Tier 1' ? 'text-emerald-400' : session.scoring.tier === 'Secondary' ? 'text-amber-400' : 'text-rose-400'}`}>
                {session.scoring.totalScore}/10 ({session.scoring.tier})
              </span>
            </div>
          </div>
        </div>

        {/* Center / Right: Stage Velocity, Live Call Cockpit, Agent Inbox & Utility Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Live Call Cockpit Toggle Button */}
          {onToggleCockpit && (
            <button
              onClick={onToggleCockpit}
              title="Toggle Split-Screen Live Call Cockpit (Script + Battlecards + Real-Time Stack) [Shortcut: C]"
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 border whitespace-nowrap ${
                isCockpitOpen
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold shadow-sm'
                  : 'bg-slate-900 text-emerald-400 hover:text-white hover:bg-slate-800 border-slate-800'
              }`}
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span className="font-mono text-[11px]">
                {isCockpitOpen ? 'Exit Cockpit' : 'Call Cockpit'}
              </span>
            </button>
          )}

          {/* AI Agent Inbox Drawer Trigger */}
          {onToggleAgentInbox && (
            <button
              onClick={onToggleAgentInbox}
              title="Open AI Agent Lead Intake Queue & Webhook Simulator"
              className={`p-1.5 sm:px-2.5 sm:py-1 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 border whitespace-nowrap ${
                isAgentInboxOpen
                  ? 'bg-amber-400 text-slate-950 border-amber-400 font-bold shadow-sm'
                  : 'bg-slate-900 text-slate-200 hover:text-white hover:bg-slate-800 border-slate-800'
              }`}
            >
              <Bot className={`w-3.5 h-3.5 ${isAgentInboxOpen ? 'text-slate-950' : 'text-amber-400'}`} />
              <span className="hidden sm:inline font-mono text-[11px]">Agent Inbox</span>
              {agentUnreadCount > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded text-[10px] font-mono tabular-nums leading-none ${
                    isAgentInboxOpen
                      ? 'bg-slate-950 text-amber-400 font-bold'
                      : 'bg-amber-400 text-slate-950 font-bold'
                  }`}
                >
                  {agentUnreadCount}
                </span>
              )}
            </button>
          )}

          <button
            onClick={onToggleAudit}
            title={`Lead has spent ${currentStageDays} days in Stage ${currentStage} (Target cycle: ${standardCycleDays}d). Click to view lifecycle & audit history.`}
            className={`hidden lg:flex px-2.5 py-1 rounded-md items-center gap-1.5 border transition-all text-xs font-mono tabular-nums ${
              isStageExceeded
                ? 'bg-rose-950/60 border-rose-500/80 text-rose-300 hover:bg-rose-900/60 shadow-sm'
                : isStageApproaching
                ? 'bg-amber-950/50 border-amber-500/60 text-amber-300 hover:bg-amber-900/50'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-850'
            }`}
          >
            <Clock className={`w-3.5 h-3.5 ${isStageExceeded ? 'text-rose-400' : 'text-amber-400'}`} />
            <span className="font-semibold">{currentStageDays}d</span>
          </button>

          {/* Right Icon Actions Cluster */}
          <div className="flex items-center gap-1">
            {/* Toggle Performance Dashboard */}
            <button
              onClick={onToggleDashboard}
              title={isDashboardOpen ? 'Return to Active Deal Workspace' : 'Open Acquisitions Performance Dashboard'}
              className={`p-1.5 sm:px-2.5 sm:py-1 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 border ${
                isDashboardOpen
                  ? 'bg-violet-600 text-white border-violet-500 shadow-sm'
                  : 'bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800 border-slate-800'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden xl:inline font-mono text-[11px]">{isDashboardOpen ? 'Deal' : 'Metrics'}</span>
            </button>

            {/* Sticky Notes Edge Drawer Trigger */}
            <button
              onClick={onToggleNotes}
              title="Open Deal Sticky Notes Scratchpad"
              className={`relative p-1.5 sm:px-2.5 sm:py-1 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 border ${
                isNotesOpen
                  ? 'bg-amber-400 text-slate-950 border-amber-400 font-bold shadow-sm'
                  : 'bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800 border-slate-800'
              }`}
            >
              <StickyNote className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden xl:inline font-mono text-[11px]">Notes</span>
              {notesCount > 0 && (
                <span className={`px-1 py-0.2 rounded text-[10px] font-mono tabular-nums leading-none ${isNotesOpen ? 'bg-slate-950 text-amber-400 font-bold' : 'bg-slate-800 text-amber-300'}`}>
                  {notesCount}
                </span>
              )}
            </button>

            {/* Stage Audit Trail Drawer Trigger */}
            {onToggleAudit && (
              <button
                onClick={onToggleAudit}
                title="View Stage Transition Timeline Audit Log"
                className={`relative p-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1 border ${
                  isAuditOpen
                    ? 'bg-sky-600 text-white border-sky-500 font-bold shadow-sm'
                    : 'bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800 border-slate-800'
                }`}
              >
                <History className="w-3.5 h-3.5 text-sky-400" />
              </button>
            )}

            {/* Print Deal Dossier PDF */}
            <button
              onClick={onOpenPrintModal}
              title="Generate / Print Deal Dossier PDF"
              className="p-1.5 rounded-md text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-800 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
            </button>

            {/* Install PWA App Button */}
            {canInstallPwa && !isStandalonePwa && onInstallPwa && (
              <button
                onClick={onInstallPwa}
                title="Install WeThree Deal Desk as a Standalone Desktop / Mobile App"
                className="p-1.5 sm:px-2 sm:py-1 rounded-md text-xs font-mono font-medium text-emerald-300 hover:text-white bg-emerald-950/50 hover:bg-emerald-900/60 border border-emerald-500/40 transition-colors flex items-center gap-1 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden xl:inline text-[11px]">Install App</span>
              </button>
            )}

            {/* New Property Intake */}
            <button
              onClick={onOpenNewModal}
              title="Ingest New Listing / Deal Intake"
              className="px-2.5 py-1 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-md transition-colors shadow-sm flex items-center gap-1 shrink-0 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 text-slate-950" />
              <span className="hidden sm:inline">New Deal</span>
            </button>

            {/* Google Workspace Authentication */}
            {currentUser ? (
              <button
                onClick={handleLogout}
                title={`Connected as ${currentUser.email || 'Operator'}. Click to disconnect.`}
                className="flex items-center gap-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-md px-2 py-1 text-[11px] text-slate-300 transition-colors"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="hidden xl:inline truncate max-w-[100px]">{currentUser.email?.split('@')[0]}</span>
                <LogOut className="w-3 h-3 text-slate-500" />
              </button>
            ) : (
              <button
                onClick={handleLogin}
                disabled={isSigningIn}
                title="Connect Google Workspace (Docs, Sheets, Drive)"
                className="p-1.5 rounded-md text-emerald-400 bg-slate-900 hover:bg-slate-800 border border-slate-800 transition-colors"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Unified 11-Stage Compact Stepper Bar (Single Persistent Controller) */}
      <nav aria-label="Acquisitions Stage Stepper" className="w-full bg-slate-950 overflow-x-auto scrollbar-none py-1.5 px-3 sm:px-6">
        <div className="flex items-center gap-1 min-w-max">
          {STAGES.map((stg) => {
            const isCurrent = session.currentStage === stg.num;
            const isCompleted = session.maxStageReached >= stg.num && !isCurrent;

            // Halting checks
            let isLocked = false;
            let lockedTooltip = `Stage ${stg.num}: ${stg.name} (${stg.milestone})`;

            if ((isDisqualified || isDead) && stg.num > 2) {
              isLocked = true;
              lockedTooltip = 'Pipeline halted at Stage 2: Disqualified under underwriting matrix';
            } else if (isSecondary && stg.num > 8) {
              isLocked = true;
              lockedTooltip = 'Secondary Tier halts after Stage 8: Bulk nurture only';
            }

            return (
              <button
                key={stg.num}
                onClick={() => !isLocked && onSelectStage(stg.num)}
                disabled={isLocked}
                title={lockedTooltip}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono transition-all whitespace-nowrap ${
                  isCurrent
                    ? 'bg-amber-400 text-slate-950 font-bold shadow-sm ring-1 ring-amber-300'
                    : isLocked
                    ? 'bg-slate-900/40 text-slate-600 cursor-not-allowed border border-transparent'
                    : isCompleted
                    ? 'bg-slate-900 hover:bg-slate-850 text-slate-200 border border-slate-800'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-transparent'
                }`}
              >
                {isLocked ? (
                  <AlertOctagon className="w-3.5 h-3.5 text-rose-500/70" />
                ) : isCompleted ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <span
                    className={`w-3.5 h-3.5 rounded flex items-center justify-center text-[10px] font-bold ${
                      isCurrent
                        ? 'bg-slate-950 text-amber-400'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {stg.num}
                  </span>
                )}
                <span className="font-sans text-[11px] font-medium">{stg.name}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
};
