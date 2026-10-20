import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useDealSession, STAGE_NAMES } from './services/dealStore';
import { InboundAgentLead, Call2Data, TcHandoffData } from './types/deal';
import { Navbar, WorkspaceViewMode } from './components/Navbar';
import { UnifiedIntakeHub } from './components/UnifiedIntakeHub';
import { KanbanBoard } from './components/KanbanBoard';
import { LeftCalculatorDrawer } from './components/LeftCalculatorDrawer';
import { RightOutreachDrawer, RightDrawerTab } from './components/RightOutreachDrawer';
import { BottomCockpitDrawer } from './components/BottomCockpitDrawer';
import { PerformanceDashboard } from './components/PerformanceDashboard';
import { PrintableDealSummary } from './components/PrintableDealSummary';
import { initAuth } from './services/workspaceService';
import { usePwaStatus, syncAppBadge } from './services/pwaService';
import { User } from 'firebase/auth';

export default function App() {
  const {
    session,
    savedDeals,
    setSession,
    updateListing,
    syncAgentLeadsIntoPipeline,
    switchSavedDeal,
    moveDealCard,
    removeDealCard,
    setStage,
    addStickyNote,
    deleteStickyNote,
    updateStack,
    updateCall1,
    updateQuestionnaireAnswer,
    updateLoi,
  } = useDealSession();

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [viewMode, setViewMode] = useState<WorkspaceViewMode>('kanban');

  // Constant Purpose Drawers:
  // Left = Calculator & Stack, Right = Outreach, Scripts & LOI, Bottom = Fullscreen-Width In-Call Cockpit
  const [isLeftDrawerOpen, setIsLeftDrawerOpen] = useState(false);
  const [isRightDrawerOpen, setIsRightDrawerOpen] = useState(false);
  const [isBottomCockpitOpen, setIsBottomCockpitOpen] = useState(false);
  const [rightDrawerTab, setRightDrawerTab] = useState<RightDrawerTab>('outreach');

  // Unified Intake Hub state
  const [isIntakeExpanded, setIsIntakeExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'ai' | 'human'>('all');
  const [tierFilter, setTierFilter] = useState<'all' | 'Tier 1' | 'Secondary' | 'Dead'>('all');

  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isIosInstallGuideOpen, setIsIosInstallGuideOpen] = useState(false);

  // Inbound AI Agent Lead Queue State
  const [agentLeads, setAgentLeads] = useState<InboundAgentLead[]>([]);
  const [agentUnreadCount, setAgentUnreadCount] = useState(0);
  const [isQueueLoading, setIsQueueLoading] = useState(false);

  const fetchAgentQueue = useCallback(async () => {
    setIsQueueLoading(true);
    try {
      const res = await fetch('/api/v1/leads/queue');
      if (res.ok) {
        const data = await res.json();
        const leads: InboundAgentLead[] = data.leads || [];
        const unread = data.unreadCount || 0;
        setAgentLeads(leads);
        setAgentUnreadCount(unread);
        syncAppBadge(unread);
        // Automatically merge all incoming AI Agent leads onto the unified Kanban board!
        syncAgentLeadsIntoPipeline(leads);
      }
    } catch (_) {
      // ignore network error
    } finally {
      setIsQueueLoading(false);
    }
  }, [syncAgentLeadsIntoPipeline]);

  const { canInstall, isStandalone, isOnline, promptInstall } = usePwaStatus(fetchAgentQueue);

  const handleInstallPwa = async () => {
    const res = await promptInstall();
    if (res === 'ios-guide') {
      setIsIosInstallGuideOpen(true);
    }
  };

  useEffect(() => {
    fetchAgentQueue();
  }, [fetchAgentQueue]);

  // Handle PWA App Shortcuts & Web Share Target deep links
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    const stageParam = params.get('stage');
    const sharedUrl = params.get('url') || params.get('text');

    if (action === 'inbox' || action === 'new-deal' || sharedUrl) {
      setViewMode('kanban');
      setIsIntakeExpanded(true);
    } else if (action === 'cockpit') {
      setIsBottomCockpitOpen(true);
    } else if (stageParam) {
      const stg = Number(stageParam);
      if (stg === 7) {
        setIsLeftDrawerOpen(true);
      } else if (stg >= 9) {
        setRightDrawerTab('loi');
        setIsRightDrawerOpen(true);
      }
    }
  }, []);

  // Keyboard shortcuts:
  // 'c' -> Toggle In-Call Cockpit
  // '[' -> Toggle Left Drawer (Calculator & Stack Builder)
  // ']' -> Toggle Right Drawer (Outreach & LOI)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'c') {
        setIsLeftDrawerOpen(false);
        setIsRightDrawerOpen(false);
        setIsBottomCockpitOpen((prev) => !prev);
      } else if (e.key === '[') {
        setIsRightDrawerOpen(false);
        setIsBottomCockpitOpen(false);
        setIsLeftDrawerOpen((prev) => !prev);
      } else if (e.key === ']') {
        setIsLeftDrawerOpen(false);
        setIsBottomCockpitOpen(false);
        setIsRightDrawerOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsBottomCockpitOpen(false);
        setIsLeftDrawerOpen(false);
        setIsRightDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const unsubscribe = initAuth((user) => {
      setCurrentUser(user);
    });
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  const getUserInfo = () =>
    currentUser
      ? {
          name:
            currentUser.displayName ||
            (currentUser.email ? currentUser.email.split('@')[0] : 'Desk Agent'),
          email: currentUser.email || 'operator@wethree.com',
          role: 'Verified Signer',
        }
      : {
          name: 'Alex Vance',
          email: 'alex.vance@wethree.com',
          role: 'Acquisitions Manager',
        };

  const handleMoveDealStage = async (dealId: string, newStage: number) => {
    moveDealCard(dealId, newStage, getUserInfo());
    // If moving an unread AI Agent lead forward on the board, mark it as claimed in Firestore
    const matchingAgentLead = agentLeads.find((l) => l.id === dealId && l.status === 'unread');
    if (matchingAgentLead && newStage > 1) {
      try {
        await fetch(`/api/v1/leads/${encodeURIComponent(dealId)}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'claimed' }),
        });
        fetchAgentQueue();
      } catch (_) {}
    }
  };

  const handleRemoveDeal = async (dealId: string) => {
    removeDealCard(dealId);
    const matchingAgentLead = agentLeads.find((l) => l.id === dealId);
    if (matchingAgentLead) {
      try {
        await fetch(`/api/v1/leads/${encodeURIComponent(dealId)}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'dismissed' }),
        });
        fetchAgentQueue();
      } catch (_) {}
    }
  };

  const handleUpdateCall2 = (updates: Partial<Call2Data>) => {
    setSession((prev) => ({
      ...prev,
      call2: { ...prev.call2, ...updates },
    }));
  };

  const handleUpdateTcHandoff = (updates: Partial<TcHandoffData>) => {
    setSession((prev) => ({
      ...prev,
      tcHandoff: { ...prev.tcHandoff, ...updates },
    }));
  };

  // Filtered Kanban Deals
  const filteredDeals = useMemo(() => {
    return savedDeals.filter((d) => {
      if (sourceFilter === 'ai' && !d.agentMetadata) return false;
      if (sourceFilter === 'human' && d.agentMetadata) return false;
      if (tierFilter !== 'all' && d.scoring.tier !== tierFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${d.id} ${d.listing.address} ${d.listing.city} ${d.listing.state} ${
          d.listing.contactName
        } ${d.agentMetadata?.sourceAgentName || ''} ${d.stack.structure}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [savedDeals, sourceFilter, tierFilter, searchQuery]);

  return (
    <div className="min-h-dvh bg-[#0b0d11] text-slate-100 flex flex-col font-sans selection:bg-amber-400 selection:text-slate-950">
      {/* Top Terminal Command Bar */}
      <Navbar
        session={session}
        totalDealsCount={savedDeals.length}
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        isLeftDrawerOpen={isLeftDrawerOpen}
        onToggleLeftDrawer={() => {
          setIsRightDrawerOpen(false);
          setIsBottomCockpitOpen(false);
          setIsLeftDrawerOpen((prev) => !prev);
        }}
        isRightDrawerOpen={isRightDrawerOpen}
        onToggleRightDrawer={() => {
          setIsLeftDrawerOpen(false);
          setIsBottomCockpitOpen(false);
          setIsRightDrawerOpen((prev) => !prev);
        }}
        isBottomCockpitOpen={isBottomCockpitOpen}
        onToggleBottomCockpit={() => {
          setIsLeftDrawerOpen(false);
          setIsRightDrawerOpen(false);
          setIsBottomCockpitOpen((prev) => !prev);
        }}
        isIntakeExpanded={isIntakeExpanded}
        onToggleIntakeExpanded={() => setIsIntakeExpanded((prev) => !prev)}
        agentUnreadCount={agentUnreadCount}
        currentUser={currentUser}
        onAuthChange={setCurrentUser}
        onOpenPrintModal={() => setIsPrintModalOpen(true)}
        canInstallPwa={canInstall}
        isStandalonePwa={isStandalone}
        isOnline={isOnline}
        onInstallPwa={handleInstallPwa}
      />

      {/* Constant Purpose Left Drawer: Deal Calculator, Matrix Score & Stack Builder */}
      <LeftCalculatorDrawer
        isOpen={isLeftDrawerOpen}
        onToggle={() => {
          setIsRightDrawerOpen(false);
          setIsBottomCockpitOpen(false);
          setIsLeftDrawerOpen((prev) => !prev);
        }}
        session={session}
        currentUser={currentUser}
        onUpdateStack={updateStack}
        onUpdateCall1={updateCall1}
        onUpdateQuestionnaireAnswer={updateQuestionnaireAnswer}
        onJumpToLoiInRightDrawer={() => {
          setIsLeftDrawerOpen(false);
          setIsBottomCockpitOpen(false);
          setRightDrawerTab('loi');
          setIsRightDrawerOpen(true);
        }}
      />

      {/* Constant Purpose Right Drawer: Outreach, Calls, SMS/Text, Scripts, LOI & Dispo */}
      <RightOutreachDrawer
        isOpen={isRightDrawerOpen}
        activeTab={rightDrawerTab}
        onChangeTab={setRightDrawerTab}
        onToggle={() => {
          setIsLeftDrawerOpen(false);
          setIsBottomCockpitOpen(false);
          setIsRightDrawerOpen((prev) => !prev);
        }}
        session={session}
        currentUser={currentUser}
        onUpdateCall1={updateCall1}
        onUpdateCall2={handleUpdateCall2}
        onUpdateLoi={updateLoi}
        onUpdateTcHandoff={handleUpdateTcHandoff}
        onAddStickyNote={addStickyNote}
        onDeleteStickyNote={deleteStickyNote}
        onLaunchCockpit={() => {
          setIsRightDrawerOpen(false);
          setIsBottomCockpitOpen(true);
        }}
        onOpenPrintModal={() => setIsPrintModalOpen(true)}
      />

      {/* Constant Purpose Fullscreen-Width Bottom Drawer: Split-View In-Call Cockpit */}
      <BottomCockpitDrawer
        isOpen={isBottomCockpitOpen}
        onToggle={() => {
          setIsLeftDrawerOpen(false);
          setIsRightDrawerOpen(false);
          setIsBottomCockpitOpen((prev) => !prev);
        }}
        session={session}
        deals={savedDeals}
        onSelectDeal={(id) => switchSavedDeal(id)}
        onUpdateCall1={updateCall1}
        onUpdateQuestionnaireAnswer={updateQuestionnaireAnswer}
        onUpdateStack={updateStack}
        onOpenLeftCalculator={() => {
          setIsBottomCockpitOpen(false);
          setIsLeftDrawerOpen(true);
        }}
        onLockAndJumpToLoi={() => {
          setStage(9, getUserInfo(), 'Locked stack from Live Call Cockpit; advancing to Stage 9 LOI');
          setIsBottomCockpitOpen(false);
          setRightDrawerTab('loi');
          setIsRightDrawerOpen(true);
        }}
      />

      {/* Center Workspace: Kanban Lifecycle Board + Unified Intake OR Metrics */}
      <main className="flex-1 w-full max-w-[1680px] mx-auto px-3 sm:px-5 py-3.5 pb-12 space-y-3.5">
        {viewMode === 'kanban' && (
          <>
            {/* Single Unified Intake & Input Interface for Humans + AI Agents */}
            <UnifiedIntakeHub
              deals={savedDeals}
              activeDealId={session.id}
              agentLeads={agentLeads}
              isQueueLoading={isQueueLoading}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              sourceFilter={sourceFilter}
              onSourceFilterChange={setSourceFilter}
              tierFilter={tierFilter}
              onTierFilterChange={setTierFilter}
              onSelectDeal={(id) => switchSavedDeal(id)}
              onIngestHumanListing={(listing) => {
                updateListing(listing, undefined, 1);
                setIsIntakeExpanded(false);
              }}
              onRefreshAgentQueue={fetchAgentQueue}
              isExpanded={isIntakeExpanded}
              onToggleExpanded={() => setIsIntakeExpanded((prev) => !prev)}
            />

            {/* Deal Lifecycle Kanban Board */}
            <KanbanBoard
              deals={filteredDeals}
              activeDealId={session.id}
              onSelectDeal={(id) => switchSavedDeal(id)}
              onMoveDealStage={handleMoveDealStage}
              onRemoveDeal={handleRemoveDeal}
              onOpenLeftCalculator={(id) => {
                switchSavedDeal(id);
                setIsRightDrawerOpen(false);
                setIsBottomCockpitOpen(false);
                setIsLeftDrawerOpen(true);
              }}
              onOpenRightOutreach={(id, tab = 'outreach') => {
                switchSavedDeal(id);
                setIsLeftDrawerOpen(false);
                setIsBottomCockpitOpen(false);
                setRightDrawerTab(tab);
                setIsRightDrawerOpen(true);
              }}
              onOpenCallCockpit={(id) => {
                switchSavedDeal(id);
                setIsLeftDrawerOpen(false);
                setIsRightDrawerOpen(false);
                setIsBottomCockpitOpen(true);
              }}
            />
          </>
        )}

        {viewMode === 'metrics' && (
          <PerformanceDashboard
            session={session}
            onBackToDeal={() => setViewMode('kanban')}
            onSelectStage={(s) => {
              setStage(s, getUserInfo(), 'Stage updated from Performance Dashboard');
              setViewMode('kanban');
            }}
          />
        )}
      </main>

      {/* Quiet Terminal Footer */}
      <footer className="border-t border-slate-900 bg-[#0b0d11] py-2 pb-11 px-3 sm:px-5 text-[11px] font-mono text-slate-400">
        <div className="max-w-[1680px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-white">WeThree Deal Desk</span>
            <span className="text-slate-700">·</span>
            <span>
              Active Card: <strong className="text-amber-300">{session.listing.address}</strong> (
              Stage {session.currentStage}: {STAGE_NAMES[session.currentStage]})
            </span>
          </div>

          <div className="flex items-center gap-3 tabular-nums">
            <span>
              Left Drawer <kbd className="px-1 py-0.5 rounded bg-slate-900 border border-slate-800 text-amber-300">[</kbd> Calc & Stack
            </span>
            <span className="text-slate-700">·</span>
            <span>
              Bottom Drawer <kbd className="px-1 py-0.5 rounded bg-slate-900 border border-slate-800 text-emerald-300">C</kbd> In-Call Cockpit
            </span>
            <span className="text-slate-700">·</span>
            <span>
              Right Drawer <kbd className="px-1 py-0.5 rounded bg-slate-900 border border-slate-800 text-sky-300">]</kbd> Outreach & LOI
            </span>
          </div>
        </div>
      </footer>

      {/* Printable PDF Summary Modal */}
      <PrintableDealSummary
        session={session}
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
      />

      {/* iOS Safari Add to Home Screen Guide Modal */}
      {isIosInstallGuideOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#11151d] border border-slate-700 rounded-xl max-w-md w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white font-mono">
                Install WeThree Deal Desk on iOS
              </h3>
              <button
                onClick={() => setIsIosInstallGuideOpen(false)}
                className="text-slate-400 hover:text-white text-xs font-mono cursor-pointer"
              >
                Close
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Install WeThree Deal Desk to your Home Screen for full-screen standalone operation, instant stage switching, and offline underwriting:
            </p>
            <ol className="text-xs text-slate-200 space-y-2 list-decimal list-inside font-mono bg-[#0b0d11] p-3.5 rounded-lg border border-slate-800">
              <li>
                Tap the browser <strong className="text-amber-400">Share</strong> button in the toolbar.
              </li>
              <li>
                Scroll down and tap <strong className="text-amber-400">Add to Home Screen</strong>.
              </li>
              <li>
                Tap <strong className="text-emerald-400">Add</strong> in the top-right corner.
              </li>
            </ol>
            <button
              onClick={() => setIsIosInstallGuideOpen(false)}
              className="w-full py-2 rounded-lg bg-[#e5a93c] hover:bg-amber-300 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
