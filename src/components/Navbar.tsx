import React from 'react';
import { FullDealSession } from '../types/deal';
import { STAGE_NAMES } from '../services/dealStore';
import {
  Building2,
  Calculator,
  Send,
  PhoneCall,
  Columns,
  BarChart3,
  Printer,
  Download,
  WifiOff,
  LogOut,
  FileSpreadsheet,
  Plus,
} from 'lucide-react';
import { googleSignIn, googleLogout } from '../services/workspaceService';
import { User } from 'firebase/auth';

export type WorkspaceViewMode = 'kanban' | 'metrics';

interface NavbarProps {
  session: FullDealSession;
  totalDealsCount: number;
  viewMode: WorkspaceViewMode;
  onChangeViewMode: (mode: WorkspaceViewMode) => void;
  isLeftDrawerOpen: boolean;
  onToggleLeftDrawer: () => void;
  isRightDrawerOpen: boolean;
  onToggleRightDrawer: () => void;
  isBottomCockpitOpen: boolean;
  onToggleBottomCockpit: () => void;
  isIntakeExpanded: boolean;
  onToggleIntakeExpanded: () => void;
  agentUnreadCount: number;
  currentUser: User | null;
  onAuthChange: (user: User | null) => void;
  onOpenPrintModal: () => void;
  canInstallPwa?: boolean;
  isStandalonePwa?: boolean;
  isOnline?: boolean;
  onInstallPwa?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  session,
  totalDealsCount,
  viewMode,
  onChangeViewMode,
  isLeftDrawerOpen,
  onToggleLeftDrawer,
  isRightDrawerOpen,
  onToggleRightDrawer,
  isBottomCockpitOpen,
  onToggleBottomCockpit,
  isIntakeExpanded,
  onToggleIntakeExpanded,
  agentUnreadCount,
  currentUser,
  onAuthChange,
  onOpenPrintModal,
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

  return (
    <header className="sticky top-0 z-40 bg-[#0b0d11]/95 backdrop-blur-md border-b border-slate-800/90 shadow-md">
      <div className="w-full px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        {/* Left: Constant Left Drawer Trigger (Deal Calculator & Stack) + Brand + Active Card Context */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onToggleLeftDrawer}
            title="Toggle Left Drawer: Deal Calculator & Stack Builder [Shortcut: [ ]"
            className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold flex items-center gap-1.5 border transition-all cursor-pointer shrink-0 ${
              isLeftDrawerOpen
                ? 'bg-[#e5a93c] text-slate-950 border-amber-300 shadow-sm'
                : 'bg-[#11151d] hover:bg-slate-800 text-amber-300 border-amber-400/30'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Calc & Stack</span>
          </button>

          <div className="h-4 w-px bg-slate-800 hidden sm:block" />

          <div className="flex items-center gap-2 shrink-0">
            <div className="w-7 h-7 rounded-md bg-amber-400/10 border border-amber-400/30 flex items-center justify-center text-amber-400">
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

          {/* Active Card Context Pill */}
          <div className="hidden xl:flex items-center gap-2 pl-2 border-l border-slate-800 text-xs font-mono tabular-nums text-slate-300 truncate max-w-[380px]">
            <span className="text-slate-500">Active:</span>
            <span className="text-white font-medium truncate">{session.listing.address}</span>
            <span className="px-1.5 py-0.5 rounded bg-[#11151d] border border-slate-800 text-[10px] text-amber-300">
              Stg {session.currentStage}: {STAGE_NAMES[session.currentStage]}
            </span>
          </div>
        </div>

        {/* Center: Primary Workspace Switcher (Kanban Board vs Split-View Call Cockpit vs Metrics) */}
        <nav
          aria-label="Primary Workspace View"
          className="inline-flex items-center bg-[#11151d] p-1 rounded-xl border border-slate-800"
        >
          <button
            type="button"
            onClick={() => onChangeViewMode('kanban')}
            className={`px-3 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
              viewMode === 'kanban'
                ? 'bg-[#e5a93c] text-slate-950 font-bold shadow-xs'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Columns className="w-3.5 h-3.5" />
            <span>Kanban Board</span>
            <span
              className={`px-1.5 py-0.2 rounded text-[10px] font-mono tabular-nums ${
                viewMode === 'kanban'
                  ? 'bg-slate-950/20 text-slate-950 font-bold'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {totalDealsCount}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleBottomCockpit}
            title="Toggle Fullscreen-Width Bottom Drawer: Split-View Live In-Call Cockpit [Shortcut: C]"
            className={`px-3 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
              isBottomCockpitOpen
                ? 'bg-emerald-400 text-slate-950 font-bold shadow-xs'
                : 'text-emerald-300 hover:text-white'
            }`}
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span>In-Call Cockpit</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeViewMode('metrics')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
              viewMode === 'metrics'
                ? 'bg-slate-800 text-white font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Metrics</span>
          </button>
        </nav>

        {/* Right: Unified Intake Trigger + Utility + Constant Right Drawer Trigger (Outreach & LOI) */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Unified Human + AI Lead Intake Toggle */}
          <button
            type="button"
            onClick={() => {
              if (viewMode !== 'kanban') onChangeViewMode('kanban');
              onToggleIntakeExpanded();
            }}
            title="Open Unified Human + AI Lead Intake Studio"
            className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-medium flex items-center gap-1.5 border transition-colors cursor-pointer ${
              isIntakeExpanded
                ? 'bg-amber-400/20 text-amber-300 border-amber-400/50'
                : 'bg-[#11151d] hover:bg-slate-800 text-slate-200 border-slate-800'
            }`}
          >
            <Plus className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden lg:inline">Lead Intake</span>
            {agentUnreadCount > 0 && (
              <span className="px-1.5 py-0.2 rounded bg-[#e5a93c] text-slate-950 text-[10px] font-bold tabular-nums">
                {agentUnreadCount} AI
              </span>
            )}
          </button>

          {/* Print Deal Dossier PDF */}
          <button
            type="button"
            onClick={onOpenPrintModal}
            title="Generate / Print Deal Dossier PDF"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-[#11151d] hover:bg-slate-800 border border-slate-800 transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>

          {/* Install PWA App Button */}
          {canInstallPwa && !isStandalonePwa && onInstallPwa && (
            <button
              type="button"
              onClick={onInstallPwa}
              title="Install WeThree Deal Desk as a Standalone Desktop / Mobile App"
              className="p-1.5 sm:px-2 sm:py-1.5 rounded-lg text-xs font-mono font-medium text-emerald-300 hover:text-white bg-emerald-950/50 hover:bg-emerald-900/60 border border-emerald-500/40 transition-colors flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden xl:inline text-[11px]">Install</span>
            </button>
          )}

          {/* Google Workspace Authentication */}
          {currentUser ? (
            <button
              type="button"
              onClick={handleLogout}
              title={`Connected as ${currentUser.email || 'Operator'}. Click to disconnect.`}
              className="flex items-center gap-1 bg-[#11151d] hover:bg-slate-800 border border-slate-800 rounded-lg px-2 py-1.5 text-[11px] text-slate-300 transition-colors cursor-pointer"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="hidden 2xl:inline truncate max-w-[90px]">
                {currentUser.email?.split('@')[0]}
              </span>
              <LogOut className="w-3 h-3 text-slate-500" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleLogin}
              disabled={isSigningIn}
              title="Connect Google Workspace (Docs, Sheets, Drive)"
              className="p-1.5 rounded-lg text-emerald-400 bg-[#11151d] hover:bg-slate-800 border border-slate-800 transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
            </button>
          )}

          <div className="h-4 w-px bg-slate-800 hidden sm:block" />

          {/* Constant Right Drawer Trigger (Outreach, Calls, Texts, Scripts & LOI) */}
          <button
            type="button"
            onClick={onToggleRightDrawer}
            title="Toggle Right Drawer: Outreach, Calls, SMS, Scripts & LOI [Shortcut: ] ]"
            className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold flex items-center gap-1.5 border transition-all cursor-pointer shrink-0 ${
              isRightDrawerOpen
                ? 'bg-sky-400 text-slate-950 border-sky-300 shadow-sm'
                : 'bg-[#11151d] hover:bg-slate-800 text-sky-300 border-sky-400/30'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Outreach & LOI</span>
          </button>
        </div>
      </div>
    </header>
  );
};
