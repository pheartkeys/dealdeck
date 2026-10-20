import { useState, useEffect, useCallback } from 'react';
import {
  FullDealSession,
  PropertyListing,
  StackData,
  Call1Data,
  QuestionnaireAnswer,
  StickyNote,
  StageTransitionLog,
  AgentIntakeMetadata,
  InboundAgentLead,
} from '../types/deal';
import { SAMPLE_BENCHMARK_DEALS } from './sampleDeals';
import { calculateMatrixScore } from './scoringEngine';
import { calculateCapitalStack } from './stackCalculator';
import { QUESTIONNAIRE_STEPS } from '../data/callScripts';

export const STAGE_NAMES: Record<number, string> = {
  1: 'Sourcing & Triage',
  2: 'Underwriting Score',
  3: 'Pipeline Record',
  4: 'Contact Routing',
  5: 'Call 1 Fact-Finding',
  6: 'Seller Questionnaire',
  7: 'Capital Stack Structuring',
  8: 'Call 2 Pitch',
  9: 'LOI Generation',
  10: 'TC Handoff',
  11: 'Disposition Marketplace',
};

export const STANDARD_STAGE_CYCLE_DAYS: Record<number, number> = {
  1: 1,
  2: 1,
  3: 1,
  4: 2,
  5: 2,
  6: 2,
  7: 1,
  8: 2,
  9: 3,
  10: 2,
  11: 7,
};

export function resolveListingUrl(listing: PropertyListing): {
  url: string;
  label: string;
  isDirectUrl: boolean;
} {
  const raw = (listing.sourceUrl || '').trim();
  if (/^https?:\/\//i.test(raw)) {
    try {
      const parsed = new URL(raw);
      const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
      let label = 'Original Listing';
      if (host.includes('zillow')) label = 'Zillow Listing';
      else if (host.includes('realtor')) label = 'Realtor.com';
      else if (host.includes('redfin')) label = 'Redfin Listing';
      else if (host.includes('crexi')) label = 'Crexi Listing';
      else if (host.includes('mls')) label = 'MLS Listing';
      else if (host.includes('fsbo')) label = 'FSBO Listing';
      else if (host.includes('trulia')) label = 'Trulia Listing';
      else if (host.includes('homes.com')) label = 'Homes.com';
      return { url: raw, label, isDirectUrl: true };
    } catch {
      return { url: raw, label: 'Original Listing', isDirectUrl: true };
    }
  }

  const slug = `${listing.address || ''} ${listing.city || ''} ${listing.state || ''} ${
    listing.zip || ''
  }`
    .trim()
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .replace(/\s+/g, '-');
  return {
    url: `https://www.zillow.com/homes/${encodeURIComponent(slug)}_rb/`,
    label: 'Original Listing',
    isDirectUrl: false,
  };
}

export function createInitialSession(
  initialListing?: PropertyListing,
  agentMetadata?: AgentIntakeMetadata,
  customId?: string,
  initialStage: number = 1
): FullDealSession {
  const listing = initialListing || SAMPLE_BENCHMARK_DEALS[0].listing;
  const scoring = calculateMatrixScore(listing);
  const stack = calculateCapitalStack(
    listing,
    agentMetadata?.recommendedStructure
      ? { structure: agentMetadata.recommendedStructure }
      : undefined
  );
  const today = new Date().toISOString().split('T')[0];

  const equityPct =
    scoring.equityPercent !== null ? `${scoring.equityPercent}%` : 'unknown';

  const defaultQuestionnaire: QuestionnaireAnswer[] = QUESTIONNAIRE_STEPS.map((step) => {
    let initialAns = '';
    if (step.id === 'underlying_debt' && listing.underlyingDebt !== null) {
      initialAns = `$${listing.underlyingDebt.toLocaleString()}`;
    }
    if (step.id === 'condition' && agentMetadata?.conditionNotes) {
      initialAns = agentMetadata.conditionNotes;
    }
    if (step.id === 'occupancy') initialAns = 'Vacant';
    if (step.id === 'timeline') initialAns = 'Flexible (30 to 45 days)';
    if (step.id === 'lowest_down_payment') {
      initialAns = `$${stack.sellerDownPayment.toLocaleString()}`;
    }
    if (step.id === 'monthly_payment') {
      initialAns = `$${stack.monthlyPayment.toLocaleString()}/month`;
    }
    if (step.id === 'carry_duration') {
      initialAns = '60 Months (5 Years - Standard)';
    }
    return {
      questionId: step.id,
      question: step.question,
      explainerForAgent: step.explainerForAgent,
      answer: initialAns,
    };
  });

  const isHalted = scoring.disqualified || scoring.tier === 'Dead';
  const haltReason = scoring.disqualified
    ? scoring.disqualificationReason || 'Disqualified under WeThree underwriting rules.'
    : scoring.tier === 'Dead'
    ? 'Matrix Score is 4 or less (Dead Lead). Do not spend outbound calling time.'
    : null;

  const nowIso = new Date().toISOString();
  const safeInitialStage = isHalted ? Math.min(initialStage, 2) : initialStage;

  const initialNotes: StickyNote[] = [
    ...(agentMetadata
      ? [
          {
            id: `sn-agent-${Date.now()}`,
            text: `[AI Agent Handoff · ${agentMetadata.sourceAgentName}]: ${
              agentMetadata.transcriptSummary || 'Pre-qualified lead ingested via webhook.'
            }`,
            createdAt: 'AI Intake',
            color: 'sky' as const,
            isPinned: true,
          },
        ]
      : []),
    {
      id: 'sn-1',
      text: 'Verify senior debt payoff amount on Call 1 before final stack approval.',
      createdAt: 'Just now',
      color: 'amber',
      isPinned: !agentMetadata,
    },
    {
      id: 'sn-2',
      text: 'Anchor to $400k precedent deal structure ($40k down, $1,500/mo, 5-yr balloon) on Call 2.',
      createdAt: 'Today',
      color: 'emerald',
      isPinned: false,
    },
  ];

  const initialTransitions: StageTransitionLog[] = [
    {
      id: 'stl-init',
      fromStage: null,
      toStage: safeInitialStage,
      timestamp: new Date(Date.now() - 3600 * 1000 * 24 * (listing.dom > 2 ? 2 : 1)).toISOString(),
      userId: agentMetadata ? 'webhook@wethree.ai' : 'alex.vance@wethree.com',
      userName: agentMetadata ? agentMetadata.sourceAgentName : 'Alex Vance',
      userRole: agentMetadata ? 'Autonomous Intake Agent' : 'Acquisitions Specialist',
      action: agentMetadata
        ? `AI Agent Webhook Ingested (${agentMetadata.confidenceScore}% confidence) → Pre-scored ${scoring.totalScore}/10 (${scoring.tier})`
        : `Deal Ingested into Stage ${safeInitialStage} (${STAGE_NAMES[safeInitialStage]})`,
      durationInPrevStageDays: 0,
      notes: agentMetadata?.transcriptSummary
        ? agentMetadata.transcriptSummary
        : `Listing sourced at $${listing.askingPrice.toLocaleString()} asking. DOM: ${listing.dom} days. Initial triage queued.`,
    },
  ];

  const sessionId = customId || `LD-${Math.floor(100 + Math.random() * 900)}`;

  return {
    id: sessionId,
    createdAt: today,
    currentStage: safeInitialStage,
    maxStageReached: Math.max(agentMetadata ? 5 : 1, safeInitialStage),
    stageEnteredAt: {
      [safeInitialStage]: nowIso,
    },
    stageDurationsDays: {
      1: 1,
      2: 1,
      3: 1,
      4: 1,
      5: 2,
      6: 1,
      7: 1,
      8: 1,
      9: 2,
      10: 1,
      11: 3,
    },
    stageTransitions: initialTransitions,
    stickyNotes: initialNotes,
    isHalted,
    haltReason,
    listing,
    scoring,
    agentMetadata,
    pipelineRecord: {
      leadId: sessionId,
      dateQueued: today,
      address: `${listing.address}, ${listing.city}, ${listing.state} ${listing.zip}`,
      marketState: listing.state,
      leadChannel: listing.isExpired ? 'Expired (NX Leads)' : 'On-Market Terms (Zillow)',
      contactRole: listing.contactRole,
      contactName: listing.contactName,
      phone: listing.contactPhone,
      email: listing.contactEmail,
      askingPrice: listing.askingPrice,
      estValue: listing.estValue,
      estDebtPayoff: listing.underlyingDebt,
      equityPercent: equityPct,
      dom: listing.dom,
      matrixScore: scoring.totalScore,
      tier: scoring.tier,
      pipelineStage: 'Queued',
      callback: 'Tomorrow 3:00 PM',
      notes: `Matrix: ${scoring.totalScore}/10 (${scoring.tier}). ${listing.listingRemarks?.slice(0, 80) || ''}...`,
    },
    call1: {
      factFindingCompleted: Boolean(agentMetadata?.rawTranscript),
      sellerWhySold:
        agentMetadata?.sellerWhySold ||
        'Conventional marketing timed out; looking for clean terms transaction.',
      conditionNotes:
        agentMetadata?.conditionNotes ||
        'Finishes well-kept; roof and HVAC serviceable.',
      discoveredDebt: listing.underlyingDebt,
      baselineDownPayment: stack.sellerDownPayment,
      baselineMonthlyPayment: stack.monthlyPayment,
      baselineBalloonYears: Math.round(stack.balloonMonths / 12),
      callbackDate: 'Tomorrow',
      callbackTime: '3:00 PM',
      agentCommissionProtected: true,
      objectionsHandled: [],
    },
    questionnaire: defaultQuestionnaire,
    stack,
    call2: {
      precedentPitched: false,
      scarcityPresented: false,
      loiAgreed: false,
      secondaryEmailSubject: `WeThree — Creative acquisition inquiry for ${listing.address}`,
      secondaryEmailBody: `Hello ${listing.contactName},\n\nMy name is Gary / Pete with WeThree. I was reviewing the listing for ${listing.address} in ${listing.city}, ${listing.state}...\n\n(Reply STOP to opt out)`,
      secondarySmsBody: `Hi ${listing.contactName}, this is WeThree regarding ${listing.address}. We buy properties creatively. Are you open to reviewing a polite non-binding offer? Reply STOP to opt out.`,
    },
    loi: {
      buyerName: 'WeThree LLC and/or assigns',
      propertyAddress: `${listing.address}, ${listing.city}, ${listing.state} ${listing.zip}`,
      purchasePrice: listing.askingPrice,
      financingStructure: stack.structure,
      downPayment: stack.sellerDownPayment,
      carriedAmount: stack.carriedPrincipal,
      monthlyPayment: stack.monthlyPayment,
      interestRate: stack.interestRate,
      balloonMonths: stack.balloonMonths,
      dueDiligenceDays: 15,
      closeOfEscrowDays: 30,
      signatoryGaryOrPete: 'Gary or Pete (WeThree Principal)',
      isNonBinding: true,
    },
    tcHandoff: {
      projectedFeeTotal: 35000,
      teamShare: 8750,
      hkvShare: 26250,
      tcEmailRecipient: 'tc@wethree.com',
      emailSubject: `[NEW CONTRACT HANDOFF] ${listing.address} — Executed LOI`,
      emailBody: `Hi TC Team,\n\nPlease open escrow for ${listing.address}.\nLOI has been agreed. Projected wholesale fee is $35,000 (Team: $8,750, Capital: $26,250).`,
    },
    disposition: {
      headline: `Prime ${listing.city}, ${listing.state} High-Equity Single Family — Turnkey Creative Stack in Place`,
      marketLocation: `${listing.city}, ${listing.state}`,
      negotiatedPrice: listing.askingPrice,
      downPaymentInPlace: stack.sellerDownPayment,
      sellerCarryAmount: stack.carriedPrincipal,
      monthlyPayment: stack.monthlyPayment,
      interestRate: stack.interestRate,
      balloonYears: Math.round(stack.balloonMonths / 12),
      existingCapitalStack: `${stack.structure} with $${stack.sellerDownPayment.toLocaleString()} down and $${stack.carriedPrincipal.toLocaleString()} note balance carried by seller at ${stack.interestRate}% interest.`,
      dealHighlights: [
        `Under contract under retail asking with locked seller terms`,
        `Favorable debt servicing: $${stack.monthlyPayment.toLocaleString()}/month`,
        `${Math.round(stack.balloonMonths / 12)}-year balloon provides ample runway for portfolio refinance or equity appreciation`,
        `Pre-underwritten by WeThree; clear title review initiated`,
      ],
      claimInstructions: `To claim this stack, authorized members must review the full package and execute WeThree's non-binding assignment LOI. Backups are recorded chronologically. Contact WeThree Acquisitions Desk to place reservation.`,
    },
  };
}

function buildInitialSeededKanbanDeals(): FullDealSession[] {
  const stageMap = [7, 4, 9, 2, 1];
  return SAMPLE_BENCHMARK_DEALS.map((bm, idx) =>
    createInitialSession(
      bm.listing,
      undefined,
      `BM-10${idx + 1}`,
      stageMap[idx] || 1
    )
  );
}

const STORAGE_KEY = 'wethree_deal_desk_active_session_v2';
const SAVED_DEALS_KEY = 'wethree_deal_desk_kanban_sessions_v2';

export function useDealSession() {
  const [savedDeals, setSavedDeals] = useState<FullDealSession[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_DEALS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (_) {}
    return buildInitialSeededKanbanDeals();
  });

  const [session, setSession] = useState<FullDealSession>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.listing) return parsed;
      }
    } catch (_) {}
    return buildInitialSeededKanbanDeals()[0];
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      setSavedDeals((prev) => {
        const idx = prev.findIndex(
          (d) => d.id === session.id || d.listing.address === session.listing.address
        );
        let updated: FullDealSession[];
        if (idx >= 0) {
          updated = [...prev];
          updated[idx] = session;
        } else {
          updated = [session, ...prev];
        }
        localStorage.setItem(SAVED_DEALS_KEY, JSON.stringify(updated.slice(0, 40)));
        return updated.slice(0, 40);
      });
    } catch (_) {}
  }, [session]);

  const syncAgentLeadsIntoPipeline = useCallback((agentLeads: InboundAgentLead[]) => {
    if (!Array.isArray(agentLeads) || agentLeads.length === 0) return;
    setSavedDeals((prev) => {
      const next = [...prev];
      let changed = false;
      for (const lead of agentLeads) {
        if (lead.status === 'dismissed') continue;
        const exists = next.some(
          (d) =>
            d.id === lead.id ||
            d.listing.address.toLowerCase() === lead.listing.address.toLowerCase()
        );
        if (!exists) {
          const initialStg = lead.status === 'claimed' ? 5 : 1;
          const newDeal = createInitialSession(
            lead.listing,
            lead.agentMetadata,
            lead.id,
            initialStg
          );
          next.unshift(newDeal);
          changed = true;
        }
      }
      if (changed) {
        try {
          localStorage.setItem(SAVED_DEALS_KEY, JSON.stringify(next.slice(0, 40)));
        } catch (_) {}
      }
      return changed ? next.slice(0, 40) : prev;
    });
  }, []);

  const updateListing = (
    newListing: PropertyListing,
    agentMetadata?: AgentIntakeMetadata,
    targetStage: number = 1
  ) => {
    const newSession = createInitialSession(
      newListing,
      agentMetadata,
      undefined,
      targetStage
    );
    setSession(newSession);
  };

  const ingestAgentLead = (lead: InboundAgentLead, targetStage: number = 5) => {
    const existing = savedDeals.find(
      (d) =>
        d.id === lead.id ||
        d.listing.address.toLowerCase() === lead.listing.address.toLowerCase()
    );
    if (existing) {
      const validStage = existing.isHalted ? 2 : targetStage;
      const updated: FullDealSession = {
        ...existing,
        currentStage: validStage,
        maxStageReached: Math.max(existing.maxStageReached, validStage),
      };
      setSession(updated);
      return;
    }
    const newSession = createInitialSession(
      lead.listing,
      lead.agentMetadata,
      lead.id,
      targetStage
    );
    setSession(newSession);
  };

  const switchSavedDeal = (dealId: string) => {
    const found = savedDeals.find((d) => d.id === dealId);
    if (found) {
      setSession(found);
    }
  };

  const moveDealCard = (
    dealId: string,
    targetStage: number,
    userInfo?: { name?: string; email?: string; role?: string },
    transitionNote?: string
  ) => {
    if (targetStage < 1 || targetStage > 11) return;

    setSavedDeals((prev) => {
      const updated = prev.map((deal) => {
        if (deal.id !== dealId) return deal;
        const safeStage =
          deal.isHalted && targetStage > 2
            ? 2
            : deal.scoring.tier === 'Secondary' && targetStage > 8
            ? 8
            : targetStage;

        if (deal.currentStage === safeStage) return deal;

        const nowIso = new Date().toISOString();
        const prevStageNum = deal.currentStage;
        const prevDuration = deal.stageDurationsDays?.[prevStageNum] ?? 1;
        const uName = userInfo?.name || 'Alex Vance';
        const uEmail = userInfo?.email || 'alex.vance@wethree.com';
        const uRole = userInfo?.role || 'Acquisitions Specialist';
        const isAdvancing = safeStage > prevStageNum;

        const actionText = isAdvancing
          ? `Moved card: Stage ${prevStageNum} (${STAGE_NAMES[prevStageNum]}) → Stage ${safeStage} (${STAGE_NAMES[safeStage]})`
          : `Moved card back: Stage ${prevStageNum} (${STAGE_NAMES[prevStageNum]}) → Stage ${safeStage} (${STAGE_NAMES[safeStage]})`;

        const newLog: StageTransitionLog = {
          id: `trans-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          fromStage: prevStageNum,
          toStage: safeStage,
          timestamp: nowIso,
          userId: uEmail,
          userName: uName,
          userRole: uRole,
          action: actionText,
          durationInPrevStageDays: prevDuration,
          notes:
            transitionNote ||
            `Kanban lifecycle stage updated to Stage ${safeStage} (${STAGE_NAMES[safeStage]}).`,
        };

        const nextDeal: FullDealSession = {
          ...deal,
          currentStage: safeStage,
          maxStageReached: Math.max(deal.maxStageReached, safeStage),
          stageEnteredAt: {
            ...deal.stageEnteredAt,
            [safeStage]: deal.stageEnteredAt[safeStage] || nowIso,
          },
          stageTransitions: [newLog, ...(deal.stageTransitions || [])],
        };

        if (session.id === dealId) {
          setSession(nextDeal);
        }
        return nextDeal;
      });

      try {
        localStorage.setItem(SAVED_DEALS_KEY, JSON.stringify(updated));
      } catch (_) {}
      return updated;
    });
  };

  const removeDealCard = (dealId: string) => {
    setSavedDeals((prev) => {
      const remaining = prev.filter((d) => d.id !== dealId);
      try {
        localStorage.setItem(SAVED_DEALS_KEY, JSON.stringify(remaining));
      } catch (_) {}
      if (session.id === dealId && remaining.length > 0) {
        setSession(remaining[0]);
      }
      return remaining;
    });
  };

  const setStage = (
    stageNumber: number,
    userInfo?: { name?: string; email?: string; role?: string },
    transitionNote?: string
  ) => {
    moveDealCard(session.id, stageNumber, userInfo, transitionNote);
  };

  const addAuditTransitionLog = (
    note: string,
    stageNumber?: number,
    userInfo?: { name?: string; email?: string; role?: string }
  ) => {
    if (!note.trim()) return;
    setSession((prev) => {
      const targetStage = stageNumber ?? prev.currentStage;
      const nowIso = new Date().toISOString();
      const uName = userInfo?.name || 'Alex Vance';
      const uEmail = userInfo?.email || 'alex.vance@wethree.com';
      const uRole = userInfo?.role || 'Acquisitions Specialist';

      const newLog: StageTransitionLog = {
        id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        fromStage: targetStage,
        toStage: targetStage,
        timestamp: nowIso,
        userId: uEmail,
        userName: uName,
        userRole: uRole,
        action: `Audit Verification & Note · Stage ${targetStage} (${STAGE_NAMES[targetStage]})`,
        durationInPrevStageDays: prev.stageDurationsDays?.[targetStage] ?? 1,
        notes: note.trim(),
      };

      return {
        ...prev,
        stageTransitions: [newLog, ...(prev.stageTransitions || [])],
      };
    });
  };

  const updateStageDuration = (stage: number, days: number) => {
    setSession((prev) => ({
      ...prev,
      stageDurationsDays: {
        ...prev.stageDurationsDays,
        [stage]: Math.max(0, days),
      },
    }));
  };

  const addStickyNote = (text: string, color: StickyNote['color'] = 'amber') => {
    if (!text.trim()) return;
    const newNote: StickyNote = {
      id: `sn-${Date.now()}`,
      text: text.trim(),
      createdAt: 'Just now',
      color,
      isPinned: false,
    };
    setSession((prev) => ({
      ...prev,
      stickyNotes: [newNote, ...(prev.stickyNotes || [])],
    }));
  };

  const deleteStickyNote = (id: string) => {
    setSession((prev) => ({
      ...prev,
      stickyNotes: (prev.stickyNotes || []).filter((n) => n.id !== id),
    }));
  };

  const togglePinStickyNote = (id: string) => {
    setSession((prev) => ({
      ...prev,
      stickyNotes: (prev.stickyNotes || []).map((n) =>
        n.id === id ? { ...n, isPinned: !n.isPinned } : n
      ),
    }));
  };

  const updateStack = (overrides: Partial<StackData>) => {
    setSession((prev) => {
      const mergedOverrides = { ...prev.stack, ...overrides };
      const updatedStack = calculateCapitalStack(prev.listing, mergedOverrides);
      return {
        ...prev,
        stack: updatedStack,
        loi: {
          ...prev.loi,
          purchasePrice: updatedStack.purchasePrice,
          financingStructure: updatedStack.structure,
          downPayment: updatedStack.sellerDownPayment,
          carriedAmount: updatedStack.carriedPrincipal,
          monthlyPayment: updatedStack.monthlyPayment,
          interestRate: updatedStack.interestRate,
          balloonMonths: updatedStack.balloonMonths,
        },
      };
    });
  };

  const updateCall1 = (updates: Partial<Call1Data>) => {
    setSession((prev) => {
      const nextCall1 = { ...prev.call1, ...updates };
      if (
        updates.discoveredDebt !== undefined &&
        updates.discoveredDebt !== prev.listing.underlyingDebt
      ) {
        const nextListing: PropertyListing = {
          ...prev.listing,
          underlyingDebt: updates.discoveredDebt,
        };
        const nextScoring = calculateMatrixScore(nextListing);
        const nextStack = calculateCapitalStack(nextListing, {
          ...prev.stack,
          underlyingDebtPayoff: updates.discoveredDebt ?? 0,
        });
        const isHalted = nextScoring.disqualified || nextScoring.tier === 'Dead';
        const haltReason = nextScoring.disqualified
          ? nextScoring.disqualificationReason ||
            'Disqualified under WeThree underwriting rules.'
          : nextScoring.tier === 'Dead'
          ? 'Matrix Score is 4 or less (Dead Lead).'
          : null;

        return {
          ...prev,
          listing: nextListing,
          scoring: nextScoring,
          isHalted,
          haltReason,
          call1: nextCall1,
          stack: nextStack,
          pipelineRecord: {
            ...prev.pipelineRecord,
            estDebtPayoff: updates.discoveredDebt,
            equityPercent:
              nextScoring.equityPercent !== null
                ? `${nextScoring.equityPercent}%`
                : 'unknown',
            matrixScore: nextScoring.totalScore,
            tier: nextScoring.tier,
          },
        };
      }

      return {
        ...prev,
        call1: nextCall1,
      };
    });
  };

  const updateQuestionnaireAnswer = (questionId: string, answer: string) => {
    setSession((prev) => ({
      ...prev,
      questionnaire: prev.questionnaire.map((q) =>
        q.questionId === questionId ? { ...q, answer } : q
      ),
    }));
  };

  const updateLoi = (updates: Partial<typeof session.loi>) => {
    setSession((prev) => ({
      ...prev,
      loi: { ...prev.loi, ...updates },
    }));
  };

  const resetWithBenchmark = (dealId: string) => {
    const found = SAMPLE_BENCHMARK_DEALS.find((d) => d.id === dealId);
    if (found) {
      updateListing(found.listing);
    }
  };

  return {
    session,
    savedDeals,
    setSession,
    updateListing,
    ingestAgentLead,
    syncAgentLeadsIntoPipeline,
    switchSavedDeal,
    moveDealCard,
    removeDealCard,
    setStage,
    updateStageDuration,
    addAuditTransitionLog,
    addStickyNote,
    deleteStickyNote,
    togglePinStickyNote,
    updateStack,
    updateCall1,
    updateQuestionnaireAnswer,
    updateLoi,
    resetWithBenchmark,
  };
}
