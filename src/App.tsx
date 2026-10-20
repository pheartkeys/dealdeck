import React, { useState, useEffect, useCallback } from 'react';
import { useDealSession } from './services/dealStore';
import { InboundAgentLead } from './types/deal';
import { Navbar } from './components/Navbar';
import { Stage1Source } from './components/Stage1Source';
import { Stage2Score } from './components/Stage2Score';
import { Stage3Record } from './components/Stage3Record';
import { Stage4Contact } from './components/Stage4Contact';
import { Stage5Call1 } from './components/Stage5Call1';
import { Stage6Questionnaire } from './components/Stage6Questionnaire';
import { Stage7Stack } from './components/Stage7Stack';
import { Stage8Call2 } from './components/Stage8Call2';
import { Stage9Loi } from './components/Stage9Loi';
import { Stage10TcHandoff } from './components/Stage10TcHandoff';
import { Stage11Disposition } from './components/Stage11Disposition';
import { PerformanceDashboard } from './components/PerformanceDashboard';
import { PrintableDealSummary } from './components/PrintableDealSummary';
import { NewDealModal } from './components/NewDealModal';
import { StickyNotesSidebar } from './components/StickyNotesSidebar';
import { StageAuditDrawer } from './components/StageAuditDrawer';
import { StageFloatingActionButton } from './components/StageFloatingActionButton';
import { LiveCallCockpit } from './components/LiveCallCockpit';
import { AgentInboxDrawer } from './components/AgentInboxDrawer';
import { initAuth } from './services/workspaceService';
import { usePwaStatus, syncAppBadge } from './services/pwaService';
import { User } from 'firebase/auth';

const STAGE_META = [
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

export default function App() {
  const {
    session,
    savedDeals,
    updateListing,
    ingestAgentLead,
    switchSavedDeal,
    setStage,
    addAuditTransitionLog,
    addStickyNote,
    deleteStickyNote,
    togglePinStickyNote,
    updateStack,
    updateCall1,
    updateQuestionnaireAnswer,
    updateLoi,
    resetWithBenchmark,
    setSession,
  } = useDealSession();

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [isDashboardOpen, setIsDashboardOpen] = useState(false);
  const [isCockpitOpen, setIsCockpitOpen] = useState(false);
  const [isAgentInboxOpen, setIsAgentInboxOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isNotesOpen, setIsNotesOpen] = useState(false);
  const [isAuditOpen, setIsAuditOpen] = useState(false);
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
        const unread = data.unreadCount || 0;
        setAgentLeads(data.leads || []);
        setAgentUnreadCount(unread);
        syncAppBadge(unread);
      }
    } catch (_) {
      // ignore network error
    } finally {
      setIsQueueLoading(false);
    }
  }, []);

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

  // Handle PWA App Shortcuts & Web Share Target deep links (?action=inbox|cockpit|new-deal, ?stage=7, ?url=...)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    const stageParam = params.get('stage');
    const sharedUrl = params.get('url') || params.get('text');

    if (action === 'inbox') {
      setIsAgentInboxOpen(true);
    } else if (action === 'cockpit') {
      setIsCockpitOpen(true);
    } else if (action === 'new-deal' || sharedUrl) {
      setIsNewModalOpen(true);
    } else if (stageParam) {
      const stg = Number(stageParam);
      if (stg >= 1 && stg <= 11) {
        setStage(stg);
      }
    }
  }, [setStage]);

  // Keyboard shortcut 'c' (when not typing in an input) to toggle Live Call Cockpit
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === 'c' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        setIsCockpitOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleClaimAgentLead = async (lead: InboundAgentLead, openCockpit: boolean) => {
    try {
      await fetch(`/api/v1/leads/${lead.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'claimed' }),
      });
    } catch (_) {}

    ingestAgentLead(lead, openCockpit ? 5 : 1);
    setIsAgentInboxOpen(false);
    setIsDashboardOpen(false);
    setIsCockpitOpen(openCockpit);
    fetchAgentQueue();
  };

  const handleDismissAgentLead = async (leadId: string) => {
    try {
      await fetch(`/api/v1/leads/${leadId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'dismissed' }),
      });
      fetchAgentQueue();
    } catch (_) {}
  };

  const handleTransitionStage = (stageNum: number, note?: string) => {
    const userInfo = currentUser
      ? {
          name: currentUser.displayName || (currentUser.email ? currentUser.email.split('@')[0] : 'Desk Agent'),
          email: currentUser.email || 'operator@wethree.com',
          role: 'Verified Signer',
        }
      : {
          name: 'Alex Vance',
          email: 'alex.vance@wethree.com',
          role: 'Acquisitions Manager',
        };
    setStage(stageNum, userInfo, note);
  };

  const handleAddAuditEntry = (note: string, stageNum?: number) => {
    const userInfo = currentUser
      ? {
          name: currentUser.displayName || (currentUser.email ? currentUser.email.split('@')[0] : 'Desk Agent'),
          email: currentUser.email || 'operator@wethree.com',
          role: 'Verified Signer',
        }
      : {
          name: 'Alex Vance',
          email: 'alex.vance@wethree.com',
          role: 'Acquisitions Manager',
        };
    addAuditTransitionLog(note, stageNum ?? session.currentStage, userInfo);
  };

  const handleResetStage = (stageNum: number) => {
    const userInfo = currentUser
      ? {
          name: currentUser.displayName || (currentUser.email ? currentUser.email.split('@')[0] : 'Desk Agent'),
          email: currentUser.email || 'operator@wethree.com',
          role: 'Verified Signer',
        }
      : {
          name: 'Alex Vance',
          email: 'alex.vance@wethree.com',
          role: 'Acquisitions Manager',
        };

    if (stageNum === 7) {
      updateStack({
        structure: 'Seller Carry',
        purchasePrice: session.listing.askingPrice || 400000,
        sellerDownPayment: Math.round((session.listing.askingPrice || 400000) * 0.10),
        carriedPrincipal: Math.round((session.listing.askingPrice || 400000) * 0.90),
        interestRate: 4.0,
        monthlyPayment: 1500,
        balloonMonths: 60,
      });
    } else if (stageNum === 5) {
      updateCall1({
        factFindingCompleted: false,
        sellerWhySold: '',
        conditionNotes: '',
        discoveredDebt: null,
        callbackDate: 'Tomorrow',
        callbackTime: '3:00 PM',
      });
    } else if (stageNum === 9) {
      updateLoi({
        purchasePrice: session.stack.purchasePrice,
        financingStructure: session.stack.structure,
        downPayment: session.stack.sellerDownPayment,
        carriedAmount: session.stack.carriedPrincipal,
        monthlyPayment: session.stack.monthlyPayment,
        interestRate: session.stack.interestRate,
        balloonMonths: session.stack.balloonMonths,
      });
    }

    addAuditTransitionLog(
      `Operator reset Stage ${stageNum} (${STAGE_META.find((s) => s.num === stageNum)?.name}) parameters to baseline defaults.`,
      stageNum,
      userInfo
    );
  };

  useEffect(() => {
    const unsubscribe = initAuth((user) => {
      setCurrentUser(user);
    });
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  const currentStage = session.currentStage;
  const activeMeta = STAGE_META.find((s) => s.num === currentStage) || STAGE_META[0];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-amber-400 selection:text-slate-950">
      {/* Consolidated Single Persistent Top Terminal Header & Stepper */}
      <Navbar
        session={session}
        savedDeals={savedDeals}
        onSelectStage={(stg) => {
          setIsDashboardOpen(false);
          setIsCockpitOpen(false);
          handleTransitionStage(stg);
        }}
        onSelectBenchmark={(id) => {
          setIsDashboardOpen(false);
          resetWithBenchmark(id);
        }}
        onSwitchSavedDeal={(id) => {
          setIsDashboardOpen(false);
          switchSavedDeal(id);
        }}
        currentUser={currentUser}
        onAuthChange={setCurrentUser}
        onOpenNewModal={() => setIsNewModalOpen(true)}
        isDashboardOpen={isDashboardOpen}
        onToggleDashboard={() => {
          setIsCockpitOpen(false);
          setIsDashboardOpen(!isDashboardOpen);
        }}
        isCockpitOpen={isCockpitOpen}
        onToggleCockpit={() => {
          setIsDashboardOpen(false);
          setIsCockpitOpen(!isCockpitOpen);
        }}
        isAgentInboxOpen={isAgentInboxOpen}
        onToggleAgentInbox={() => setIsAgentInboxOpen(!isAgentInboxOpen)}
        agentUnreadCount={agentUnreadCount}
        onOpenPrintModal={() => setIsPrintModalOpen(true)}
        isNotesOpen={isNotesOpen}
        onToggleNotes={() => setIsNotesOpen(!isNotesOpen)}
        notesCount={session.stickyNotes?.length || 0}
        isAuditOpen={isAuditOpen}
        onToggleAudit={() => setIsAuditOpen(!isAuditOpen)}
        auditCount={session.stageTransitions?.length || 0}
        canInstallPwa={canInstall}
        isStandalonePwa={isStandalone}
        isOnline={isOnline}
        onInstallPwa={handleInstallPwa}
      />

      {/* Main Viewport Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
        {isDashboardOpen ? (
          <PerformanceDashboard
            session={session}
            onBackToDeal={() => setIsDashboardOpen(false)}
            onSelectStage={(s) => {
              setIsDashboardOpen(false);
              handleTransitionStage(s, 'Stage transition triggered from Performance Dashboard');
            }}
          />
        ) : isCockpitOpen ? (
          <LiveCallCockpit
            session={session}
            onUpdateCall1={updateCall1}
            onUpdateQuestionnaireAnswer={updateQuestionnaireAnswer}
            onUpdateStack={updateStack}
            onLockAndJumpToLoi={() => {
              setIsCockpitOpen(false);
              handleTransitionStage(9, 'Locked stack from Live Call Cockpit; advancing to Stage 9 LOI');
            }}
            onCloseCockpit={() => setIsCockpitOpen(false)}
          />
        ) : (
          <>
            {currentStage === 1 && (
              <Stage1Source
                listing={session.listing}
                onUpdateListing={updateListing}
                onProceedToNext={() => handleTransitionStage(2, 'Completed sourcing intake; advancing to matrix scoring')}
              />
            )}

            {currentStage === 2 && (
              <Stage2Score
                listing={session.listing}
                scoring={session.scoring}
                onProceedToNext={() => handleTransitionStage(3, 'Scoring verified; recording in pipeline sheet')}
                onJumpToStage={(s) => handleTransitionStage(s, `Rerouted directly to Stage ${s}`)}
              />
            )}

            {currentStage === 3 && (
              <Stage3Record
                record={session.pipelineRecord}
                currentUser={currentUser}
                onUpdateRecord={(newRec) => setSession((prev) => ({ ...prev, pipelineRecord: newRec }))}
                onProceedToNext={() => handleTransitionStage(4, 'Pipeline record saved; routing contact')}
              />
            )}

            {currentStage === 4 && (
              <Stage4Contact
                listing={session.listing}
                onProceedToNext={() => handleTransitionStage(5, 'Contact details verified; launching Call 1')}
              />
            )}

            {currentStage === 5 && (
              <Stage5Call1
                listing={session.listing}
                call1={session.call1}
                onUpdateCall1={updateCall1}
                onProceedToNext={() => handleTransitionStage(6, 'Call 1 fact-finding completed; launching questionnaire')}
                onLaunchCockpit={() => setIsCockpitOpen(true)}
              />
            )}

            {currentStage === 6 && (
              <Stage6Questionnaire
                listing={session.listing}
                questionnaire={session.questionnaire}
                currentUser={currentUser}
                onUpdateAnswer={updateQuestionnaireAnswer}
                onProceedToNext={() => handleTransitionStage(7, 'Questionnaire answers logged; structuring capital stack')}
              />
            )}

            {currentStage === 7 && (
              <Stage7Stack
                listing={session.listing}
                stack={session.stack}
                onUpdateStack={updateStack}
                onProceedToNext={() => handleTransitionStage(8, 'Stack approved; pitching Call 2 precedent')}
              />
            )}

            {currentStage === 8 && (
              <Stage8Call2
                listing={session.listing}
                stack={session.stack}
                call2={session.call2}
                scoring={session.scoring}
                onUpdateCall2={(updates) => setSession((prev) => ({ ...prev, call2: { ...prev.call2, ...updates } }))}
                onProceedToNext={() => handleTransitionStage(9, 'Precedent pitch accepted; generating assignment LOI')}
                onLaunchCockpit={() => setIsCockpitOpen(true)}
              />
            )}

            {currentStage === 9 && (
              <Stage9Loi
                listing={session.listing}
                stack={session.stack}
                loi={session.loi}
                currentUser={currentUser}
                onUpdateLoi={updateLoi}
                onProceedToNext={() => handleTransitionStage(10, 'LOI executed; handoff to Transaction Coordinator')}
              />
            )}

            {currentStage === 10 && (
              <Stage10TcHandoff
                listing={session.listing}
                stack={session.stack}
                loi={session.loi}
                call1={session.call1}
                questionnaire={session.questionnaire}
                tcHandoff={session.tcHandoff}
                currentUser={currentUser}
                onUpdateTcHandoff={(updates) => setSession((prev) => ({ ...prev, tcHandoff: { ...prev.tcHandoff, ...updates } }))}
                onProceedToNext={() => handleTransitionStage(11, 'TC escrow opened; publishing to disposition marketplace')}
              />
            )}

            {currentStage === 11 && (
              <Stage11Disposition
                listing={session.listing}
                stack={session.stack}
                scoring={session.scoring}
                record={session.pipelineRecord}
                disposition={session.disposition}
                onJumpToStage={setStage}
              />
            )}
          </>
        )}
      </main>

      {/* Edge Slide-Over Drawers */}
      <AgentInboxDrawer
        isOpen={isAgentInboxOpen}
        onClose={() => setIsAgentInboxOpen(false)}
        leads={agentLeads}
        unreadCount={agentUnreadCount}
        isLoading={isQueueLoading}
        onRefreshQueue={fetchAgentQueue}
        onClaimLead={handleClaimAgentLead}
        onDismissLead={handleDismissAgentLead}
      />

      <StickyNotesSidebar
        notes={session.stickyNotes || []}
        dealAddress={session.listing.address}
        isOpen={isNotesOpen}
        onToggleOpen={() => setIsNotesOpen(!isNotesOpen)}
        onAddNote={addStickyNote}
        onDeleteNote={deleteStickyNote}
        onTogglePin={togglePinStickyNote}
      />

      <StageAuditDrawer
        session={session}
        isOpen={isAuditOpen}
        onClose={() => setIsAuditOpen(false)}
        currentUser={currentUser}
        onAddAuditEntry={handleAddAuditEntry}
      />

      {/* Context-Aware Floating Action Button (FAB) at Bottom Right */}
      {!isDashboardOpen && !isCockpitOpen && (
        <StageFloatingActionButton
          currentStage={currentStage}
          session={session}
          onSelectStage={(stg) => {
            setIsDashboardOpen(false);
            handleTransitionStage(stg);
          }}
          onOpenPrintModal={() => setIsPrintModalOpen(true)}
          onToggleNotes={() => setIsNotesOpen(!isNotesOpen)}
          onToggleAudit={() => setIsAuditOpen(!isAuditOpen)}
          onResetStage={handleResetStage}
          onUpdateStack={updateStack}
          onUpdateListing={updateListing}
        />
      )}

      {/* Clean Quiet Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-2 px-3 sm:px-6 text-[11px] font-mono text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-white">WeThree Deal Desk</span>
            <span className="text-slate-600">·</span>
            <span>Active Deal: <strong className="text-amber-400">{session.listing.address}</strong></span>
            <span className="text-slate-600 hidden md:inline">·</span>
            <span className="hidden md:inline">{activeMeta.milestone} (Stage {currentStage}/11)</span>
          </div>

          <div className="flex items-center gap-3 tabular-nums">
            <span>Matrix: <strong className="text-white">{session.scoring.totalScore}/10</strong> ({session.scoring.tier})</span>
            <span className="text-slate-600 hidden sm:inline">·</span>
            <span className="hidden sm:inline">Rep Wholesale Share: <strong className="text-emerald-400">$8,750 (25%)</strong></span>
          </div>
        </div>
      </footer>

      {/* Printable PDF Summary Modal */}
      <PrintableDealSummary
        session={session}
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
      />

      {/* New Deal Intake Modal */}
      <NewDealModal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        onLoadListing={(newListing) => {
          setIsDashboardOpen(false);
          setIsCockpitOpen(false);
          updateListing(newListing);
          setStage(1);
        }}
      />

      {/* iOS Safari Add to Home Screen Guide Modal */}
      {isIosInstallGuideOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-md w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white font-mono">
                Install WeThree Deal Desk on iOS
              </h3>
              <button
                onClick={() => setIsIosInstallGuideOpen(false)}
                className="text-slate-400 hover:text-white text-xs font-mono"
              >
                Close
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Install WeThree Deal Desk to your Home Screen for full-screen standalone operation, instant stage switching, and offline underwriting:
            </p>
            <ol className="text-xs text-slate-200 space-y-2 list-decimal list-inside font-mono bg-slate-950/80 p-3.5 rounded-lg border border-slate-800">
              <li>Tap the browser <strong className="text-amber-400">Share</strong> button in the toolbar.</li>
              <li>Scroll down and tap <strong className="text-amber-400">Add to Home Screen</strong>.</li>
              <li>Tap <strong className="text-emerald-400">Add</strong> in the top-right corner.</li>
            </ol>
            <button
              onClick={() => setIsIosInstallGuideOpen(false)}
              className="w-full py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition-colors"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

