import React, { useState, useMemo } from 'react';
import {
  FullDealSession,
  Call1Data,
  StackData,
  CreativeStructure,
} from '../types/deal';
import {
  AGENT_OBJECTIONS,
  OWNER_OBJECTIONS,
  QUESTIONNAIRE_STEPS,
} from '../data/callScripts';
import {
  PhoneCall,
  ShieldAlert,
  Bot,
  Search,
  Calculator,
  FileSignature,
  CheckCircle2,
  Sliders,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Volume2,
  X,
} from 'lucide-react';

interface LiveCallCockpitProps {
  session: FullDealSession;
  onUpdateCall1: (updates: Partial<Call1Data>) => void;
  onUpdateQuestionnaireAnswer: (questionId: string, answer: string) => void;
  onUpdateStack: (overrides: Partial<StackData>) => void;
  onLockAndJumpToLoi: () => void;
  onCloseCockpit: () => void;
  hideHeader?: boolean;
}

const STRUCTURES: CreativeStructure[] = [
  'Seller Carry',
  'Subject-To',
  'Hybrid Wrap',
  'Morby Method',
  'Novation',
  'Cash Offer',
];

export const LiveCallCockpit: React.FC<LiveCallCockpitProps> = ({
  session,
  onUpdateCall1,
  onUpdateQuestionnaireAnswer,
  onUpdateStack,
  onLockAndJumpToLoi,
  onCloseCockpit,
  hideHeader = false,
}) => {
  const { listing, call1, questionnaire, stack, scoring, agentMetadata } = session;
  const isAgent = listing.contactRole === 'Agent';
  const isFlorida = listing.state?.toUpperCase() === 'FL';

  const [leftTab, setLeftTab] = useState<'call1' | 'battlecards' | 'questionnaire' | 'call2'>(
    'call1'
  );
  const [objectionQuery, setObjectionQuery] = useState('');
  const [showAgentTranscript, setShowAgentTranscript] = useState(false);
  const [isPlayingTts, setIsPlayingTts] = useState(false);

  const contactFirstName = listing.contactName
    ? listing.contactName.split(' ')[0]
    : isAgent
    ? 'Agent'
    : 'Owner';
  const streetName = listing.address || 'the property';

  // Combine agent + owner objections so rep can search across all of them live
  const allObjections = useMemo(() => {
    const primary = isAgent ? AGENT_OBJECTIONS : OWNER_OBJECTIONS;
    const secondary = isAgent ? OWNER_OBJECTIONS : AGENT_OBJECTIONS;
    return [
      ...primary.map((o) => ({ ...o, roleLabel: isAgent ? 'Listing Agent' : 'Property Owner' })),
      ...secondary.map((o) => ({ ...o, roleLabel: isAgent ? 'Property Owner' : 'Listing Agent' })),
    ];
  }, [isAgent]);

  const filteredObjections = useMemo(() => {
    if (!objectionQuery.trim()) return allObjections;
    const q = objectionQuery.toLowerCase();
    return allObjections.filter(
      (o) =>
        o.question.toLowerCase().includes(q) ||
        o.concern.toLowerCase().includes(q) ||
        o.rebuttal.toLowerCase().includes(q)
    );
  }, [allObjections, objectionQuery]);

  // Live Call 1 Script blocks
  const call1Blocks = isAgent
    ? [
        {
          step: '01. Opening & DOM Challenge',
          text: `“Hi ${contactFirstName}, my name is Alex with WeThree. I’m calling regarding your listing on ${streetName}. Before we get into the weeds: I noticed you’re sitting at ${listing.dom} days on market. What's the story here? Have you had solid foot traffic, or what am I missing?”`,
        },
        {
          step: '02. 100% Agent Commission Protection',
          text: `“I see from the remarks that your seller is open to terms. First and foremost: we are an institutional investment fund and we buy properties creatively. Your full professional brokerage commission is 100% protected and paid out on our side at the closing table on HUD-1 on day one. You do not wait for your fee.”`,
        },
        {
          step: '03. Extracting Seller Baseline Terms',
          text: `“Before I let you go, what has your client told you they need to see to make this happen? What down payment are they expecting, what interest rate are they targeting, and are they looking at a 5-year balloon on the balance?”`,
        },
        {
          step: '04. Parallel Review Posture & Firm Call 2 Callback',
          text: `“Understood, ${contactFirstName}. I’m evaluating two other owner-finance listings in this county right now and I have to jump on with the other listing agent in two minutes. Let me sit down with my partners tonight and run the numbers on yours alongside the other files. Can I give your cell a quick callback tomorrow at ${
            call1.callbackTime || '3:00 PM'
          } to let you know what we decide?”`,
        },
      ]
    : [
        {
          step: '01. Opening & Disarming',
          text: `“Hi ${contactFirstName}, my name is Alex with WeThree. I was reviewing your property on ${streetName} and saw that it was on the market for ${listing.dom} days. Before we talk about numbers—what happened? It looks like a great home; why didn't it sell?”`,
        },
        {
          step: '02. Condition Fact-Finding',
          text: `“Looking through the details, the finishes look well-kept. Are there any deferred maintenance items—like the roof, HVAC, plumbing, or foundation—that need immediate capital?”`,
        },
        {
          step: '03. Discovering Underlying Debt & Walkaway Cash',
          text: `“Got it. We acquire homes creatively across ${listing.state}. If we were to take this off your plate as-is without you paying traditional agent commissions or repair credits, what do you realistically need to walk away with in your pocket at closing? And what is the approximate remaining payoff balance on your current mortgage?”`,
        },
        {
          step: '04. Posturing Parallel Review & Firm Call 2 Callback',
          text: `“Understood, ${contactFirstName}. I’m reviewing two other properties in this area right now and for our partners it comes down to the terms. Let me run the math on your home tonight with our committee. Can I give you a quick callback tomorrow around ${
            call1.callbackTime || '3:00 PM'
          } to let you know if this works for us?”`,
        },
      ];

  // Live Call 2 Precedent Pitch dynamically bound to Right Pane Stack!
  const call2DynamicPitch = `“Hi ${contactFirstName}, Alex following up as promised on ${streetName}.

I ran through the numbers with our acquisition committee, and your property fits our portfolio criteria.

Your situation reminds me of a $400,000 transaction we structured recently where the seller wanted 10% down ($40,000), $1,500/month, and a 5-year balloon ($90,000 in payments = $130,000 total before balloon). Our fund brought in our private credit lines to wire that entire $130,000 upfront at closing on day one so the seller got all their liquidity immediately without waiting 5 years.

For ${streetName}, we structured our offer using that exact precedent:
• Purchase Price: $${stack.purchasePrice.toLocaleString()} (${stack.structure})
• Down Payment at Closing: $${stack.sellerDownPayment.toLocaleString()} (${Math.round(
    (stack.sellerDownPayment / Math.max(1, stack.purchasePrice)) * 100
  )}%)
• Upfront Precedent Liquidity Wire Option: $${stack.upfrontToSeller.toLocaleString()}
• Carried Note Balance: $${stack.carriedPrincipal.toLocaleString()} at ${stack.interestRate}% (${
    stack.monthlyPayment > 0 ? `$${stack.monthlyPayment.toLocaleString()}/mo` : 'Interest-Only'
  })
• Balloon Payoff: Month ${stack.balloonMonths} (${(stack.balloonMonths / 12).toFixed(1)} Years)

We have capital allocated to acquire one property in ${listing.city} this week between yours and two others we underwrote. Whichever owner signs the non-binding Letter of Intent first is the property we lock into escrow. I have the LOI ready right now—can I send it to ${
    listing.contactEmail || 'your email'
  } while we are on the line?”`;

  // Real-time ROI & Cash-on-Cash metrics for Right Pane
  const underwritingMetrics = useMemo(() => {
    const grossRent = stack.grossMonthlyRent || Math.round(stack.purchasePrice * 0.0085);
    const opExPct = stack.operatingExpensePercent ?? 28;
    const monthlyOpEx = Math.round(grossRent * (opExPct / 100));
    const noiMonthly = grossRent - monthlyOpEx;
    const monthlyDebtService = stack.monthlyPayment;
    const netMonthlyCashFlow = noiMonthly - monthlyDebtService;
    const annualCashFlow = netMonthlyCashFlow * 12;

    const closingCosts = Math.round(stack.purchasePrice * 0.02);
    const totalCashInvested = Math.max(
      5000,
      stack.sellerDownPayment + (stack.reinstatementArrears || 0) + closingCosts
    );
    const cashOnCashReturn = Number(((annualCashFlow / totalCashInvested) * 100).toFixed(1));

    // Seller Net Comparison: Creative Offer vs Traditional Retail Sale
    const retailCommission = Math.round(listing.askingPrice * 0.06);
    const retailClosingAndConcessions = Math.round(listing.askingPrice * 0.03);
    const traditionalSellerNet =
      listing.askingPrice -
      retailCommission -
      retailClosingAndConcessions -
      (listing.underlyingDebt || 0);

    const totalInterestOverTerm = Math.round(
      stack.carriedPrincipal * (stack.interestRate / 100) * (stack.balloonMonths / 12)
    );
    const creativeSellerNet =
      stack.purchasePrice + totalInterestOverTerm - (listing.underlyingDebt || 0);
    const sellerAdvantageDelta = creativeSellerNet - traditionalSellerNet;

    return {
      grossRent,
      noiMonthly,
      netMonthlyCashFlow,
      annualCashFlow,
      totalCashInvested,
      cashOnCashReturn,
      traditionalSellerNet,
      creativeSellerNet,
      sellerAdvantageDelta,
    };
  }, [stack, listing]);

  // Reverse Counter-Offer Solvers
  const handleMatchSellerBaseline = () => {
    const targetDown = call1.baselineDownPayment || Math.round(stack.purchasePrice * 0.1);
    const targetMonthly = call1.baselineMonthlyPayment || 1500;
    onUpdateStack({
      sellerDownPayment: targetDown,
      monthlyPayment: targetMonthly,
      carriedPrincipal: Math.max(
        0,
        stack.purchasePrice - (listing.underlyingDebt || 0) - targetDown
      ),
    });
  };

  const handleSolveFor12PercentCoC = () => {
    // Target 12% CoC: annualCashFlow >= 0.12 * (downPayment + closingCosts)
    const closingCosts = Math.round(stack.purchasePrice * 0.02);
    const targetDown = Math.round(stack.purchasePrice * 0.08); // 8% down payment
    const totalEntry = targetDown + closingCosts;
    const requiredAnnualCF = totalEntry * 0.125; // aim for 12.5% CoC
    const maxAffordableMonthlyPayment = Math.max(
      650,
      Math.round(underwritingMetrics.noiMonthly - requiredAnnualCF / 12)
    );
    onUpdateStack({
      sellerDownPayment: targetDown,
      monthlyPayment: maxAffordableMonthlyPayment,
      interestRate: 4.0,
      balloonMonths: 60,
    });
  };

  const handleApplyPrecedentAnchor = () => {
    const down10 = Math.round(stack.purchasePrice * 0.1);
    onUpdateStack({
      structure: 'Seller Carry',
      sellerDownPayment: down10,
      monthlyPayment: 1500,
      interestRate: 4.5,
      balloonMonths: 60,
    });
  };

  const handlePlayRehearsal = async (textToSpeak: string) => {
    setIsPlayingTts(true);
    try {
      const res = await fetch('/api/tts-rehearsal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textToSpeak.slice(0, 650) }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.audioBase64) {
          const audio = new Audio(
            `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`
          );
          audio.play();
        }
      }
    } catch (_) {
      // ignore
    } finally {
      setIsPlayingTts(false);
    }
  };

  const downPct = Math.round(
    (stack.sellerDownPayment / Math.max(1, stack.purchasePrice)) * 100
  );

  return (
    <div className="space-y-4">
      {/* Top Cockpit Command Strip */}
      {!hideHeader && (
      <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <PhoneCall className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-white">
                  Live Call Cockpit
                </span>
                <span className="text-xs font-mono text-slate-400">
                  · {listing.address}, {listing.city}, {listing.state}
                </span>
              </div>
              <div className="text-xs font-mono text-slate-400 tabular-nums">
                {listing.contactRole}: <strong className="text-slate-200">{listing.contactName}</strong> ·{' '}
                <strong className="text-amber-400">{listing.contactPhone}</strong> · Asking{' '}
                <strong className="text-white">${listing.askingPrice.toLocaleString()}</strong> ·{' '}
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
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isFlorida && (
            <div className="px-2.5 py-1 rounded-md bg-rose-950/60 border border-rose-500/70 text-rose-300 text-xs font-mono flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
              <span>FL 2-Party Consent: Recording Disabled</span>
            </div>
          )}

          <button
            onClick={onLockAndJumpToLoi}
            className="px-3.5 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shadow-sm"
          >
            <FileSignature className="w-3.5 h-3.5" />
            <span>Lock Stack & Jump to Stage 9 LOI</span>
          </button>

          <button
            onClick={onCloseCockpit}
            title="Exit Live Call Cockpit back to standard stage view"
            className="p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
      )}

      {/* Upstream AI Agent Handoff Brief Banner (if lead originated from an AI agent) */}
      {agentMetadata && (
        <div className="p-3.5 bg-slate-900/90 border border-slate-800 rounded-xl space-y-2 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono">
              <Bot className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="font-semibold text-white">
                AI Agent Handoff Brief ({agentMetadata.sourceAgentName})
              </span>
              <span className="text-slate-500">·</span>
              <span className="text-emerald-400">{agentMetadata.confidenceScore}% Confidence</span>
            </div>

            {agentMetadata.rawTranscript && (
              <button
                onClick={() => setShowAgentTranscript(!showAgentTranscript)}
                className="text-xs font-mono text-amber-400 hover:text-amber-300 flex items-center gap-1 self-start sm:self-auto"
              >
                {showAgentTranscript ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    <span>Hide Pre-Call Voice Transcript</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    <span>View Pre-Call Voice Transcript</span>
                  </>
                )}
              </button>
            )}
          </div>

          <p className="text-slate-300 leading-relaxed">{agentMetadata.transcriptSummary}</p>

          {showAgentTranscript && agentMetadata.rawTranscript && (
            <pre className="p-3 bg-slate-950 border border-slate-800 rounded-lg font-mono text-[11px] text-slate-300 whitespace-pre-wrap leading-relaxed max-h-40 overflow-y-auto">
              {agentMetadata.rawTranscript}
            </pre>
          )}
        </div>
      )}

      {/* Main Split-Screen Cockpit Grid (12 Columns: 6 Left Conversation Engine, 6 Right Live Underwriter) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* LEFT PANE: Script, Battlecards & Live Discovery Bar */}
        <div className="lg:col-span-6 bg-slate-900 border border-slate-800 rounded-xl flex flex-col overflow-hidden">
          {/* Left Pane Mode Selector Tabs */}
          <div className="p-2.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-2 overflow-x-auto">
            <div className="flex items-center gap-1">
              <button
                onClick={() => setLeftTab('call1')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  leftTab === 'call1'
                    ? 'bg-amber-400 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-900'
                }`}
              >
                1. Call 1 Fact-Finding
              </button>
              <button
                onClick={() => setLeftTab('battlecards')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  leftTab === 'battlecards'
                    ? 'bg-amber-400 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-900'
                }`}
              >
                2. Objection Battlecards ({allObjections.length})
              </button>
              <button
                onClick={() => setLeftTab('questionnaire')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  leftTab === 'questionnaire'
                    ? 'bg-amber-400 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-900'
                }`}
              >
                3. Questionnaire (8)
              </button>
              <button
                onClick={() => setLeftTab('call2')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  leftTab === 'call2'
                    ? 'bg-amber-400 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-900'
                }`}
              >
                4. Call 2 Pitch
              </button>
            </div>
          </div>

          {/* Left Pane Scrollable Content Area */}
          <div className="p-4 space-y-3 flex-1 max-h-[500px] overflow-y-auto">
            {/* SUB-TAB 1: CALL 1 FACT-FINDING SCRIPT */}
            {leftTab === 'call1' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-slate-400">
                    Role: <strong className="text-white">{isAgent ? 'Listing Agent Script' : 'Direct Owner Script'}</strong> · Diagnose Only (Never Pitch on Call 1)
                  </span>
                  <button
                    onClick={() =>
                      handlePlayRehearsal(call1Blocks.map((b) => b.text).join(' '))
                    }
                    disabled={isPlayingTts}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] font-mono flex items-center gap-1 border border-slate-700"
                  >
                    <Volume2 className="w-3 h-3 text-amber-400" />
                    <span>{isPlayingTts ? 'Playing...' : 'TTS Rehearsal'}</span>
                  </button>
                </div>

                {call1Blocks.map((block, i) => (
                  <div
                    key={i}
                    className="p-3.5 bg-slate-950 border border-slate-800 rounded-lg space-y-1.5"
                  >
                    <div className="text-xs font-mono font-semibold text-amber-400">
                      {block.step}
                    </div>
                    <p className="text-sm text-slate-200 leading-relaxed font-serif">
                      {block.text}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* SUB-TAB 2: OBJECTION BATTLECARDS */}
            {leftTab === 'battlecards' && (
              <div className="space-y-3">
                {/* Instant Filter Input & Quick Topic Tags */}
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={objectionQuery}
                      onChange={(e) => setObjectionQuery(e.target.value)}
                      placeholder="Filter battlecards (e.g., commission, proof of funds, bank loan, cash, default, tax)..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {['All', 'Proof of Funds', 'Commission', 'Assigning', 'Bank Loan', 'Cash', 'Default', 'Tax'].map(
                      (tag) => (
                        <button
                          key={tag}
                          onClick={() => setObjectionQuery(tag === 'All' ? '' : tag)}
                          className={`px-2 py-0.5 rounded text-[11px] font-mono border transition-colors ${
                            (tag === 'All' && !objectionQuery) ||
                            objectionQuery.toLowerCase() === tag.toLowerCase()
                              ? 'bg-amber-400 text-slate-950 border-amber-400 font-semibold'
                              : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                          }`}
                        >
                          {tag}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div className="space-y-2.5">
                  {filteredObjections.map((obj) => (
                    <div
                      key={obj.id}
                      className="p-3.5 bg-slate-950 border border-slate-800 rounded-lg space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">{obj.question}</span>
                        <span className="text-[10px] font-mono text-slate-400 shrink-0">
                          {obj.roleLabel}
                        </span>
                      </div>
                      <div className="text-[11px] text-amber-300/90 font-mono">
                        Concern: {obj.concern}
                      </div>
                      <p className="text-xs text-slate-200 leading-relaxed font-serif bg-slate-900/90 p-2.5 rounded border border-slate-800/80">
                        {obj.rebuttal}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SUB-TAB 3: STAGE 6 SELLER QUESTIONNAIRE */}
            {leftTab === 'questionnaire' && (
              <div className="space-y-3">
                <div className="text-xs text-slate-400 font-mono">
                  Complete 8 Seller Discovery Questions inline during the call:
                </div>
                {QUESTIONNAIRE_STEPS.map((qStep) => {
                  const currentAns =
                    questionnaire.find((q) => q.questionId === qStep.id)?.answer || '';
                  return (
                    <div
                      key={qStep.id}
                      className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-1.5"
                    >
                      <div className="text-xs font-semibold text-white">{qStep.title}</div>
                      <div className="text-[11px] text-slate-400">{qStep.question}</div>
                      {qStep.inputType === 'choice' && qStep.choices ? (
                        <select
                          value={currentAns}
                          onChange={(e) =>
                            onUpdateQuestionnaireAnswer(qStep.id, e.target.value)
                          }
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white font-mono"
                        >
                          <option value="">Select option...</option>
                          {qStep.choices.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={currentAns}
                          onChange={(e) =>
                            onUpdateQuestionnaireAnswer(qStep.id, e.target.value)
                          }
                          placeholder={qStep.placeholder}
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white font-mono"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* SUB-TAB 4: CALL 2 PRECEDENT PITCH */}
            {leftTab === 'call2' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-emerald-400">
                    Live Dynamic Script · Automatically updates as you move Stack Sliders on the right
                  </span>
                  <button
                    onClick={() => handlePlayRehearsal(call2DynamicPitch)}
                    disabled={isPlayingTts}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] font-mono flex items-center gap-1 border border-slate-700"
                  >
                    <Volume2 className="w-3 h-3 text-amber-400" />
                    <span>{isPlayingTts ? 'Playing...' : 'TTS Rehearsal'}</span>
                  </button>
                </div>

                <div className="p-4 bg-slate-950 border border-slate-800 rounded-lg font-serif text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                  {call2DynamicPitch}
                </div>
              </div>
            )}
          </div>

          {/* Pinned Live Call 1 Discovery Bar (Bottom of Left Pane) */}
          <div className="p-3.5 bg-slate-950 border-t border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-semibold text-amber-400">
                Live Call Discovery Inputs (Auto-Syncs Equity Score & Stack)
              </span>
              <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={call1.factFindingCompleted}
                  onChange={(e) =>
                    onUpdateCall1({ factFindingCompleted: e.target.checked })
                  }
                  className="rounded border-slate-700 bg-slate-900 text-amber-400 focus:ring-0"
                />
                <span>Call 1 Complete</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1 font-mono">
                  Discovered Debt ($)
                </label>
                <input
                  type="number"
                  value={call1.discoveredDebt ?? ''}
                  onChange={(e) =>
                    onUpdateCall1({
                      discoveredDebt: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  placeholder="0 if Free & Clear"
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-white font-mono tabular-nums focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-400 block mb-1 font-mono">
                  Seller Down Ask ($)
                </label>
                <input
                  type="number"
                  value={call1.baselineDownPayment || ''}
                  onChange={(e) =>
                    onUpdateCall1({ baselineDownPayment: Number(e.target.value) })
                  }
                  placeholder="e.g. 40000"
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-white font-mono tabular-nums focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-400 block mb-1 font-mono">
                  Seller Monthly Ask ($)
                </label>
                <input
                  type="number"
                  value={call1.baselineMonthlyPayment || ''}
                  onChange={(e) =>
                    onUpdateCall1({ baselineMonthlyPayment: Number(e.target.value) })
                  }
                  placeholder="e.g. 1500"
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-white font-mono tabular-nums focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1 font-mono">
                  Why Selling / Motivation
                </label>
                <input
                  type="text"
                  value={call1.sellerWhySold}
                  onChange={(e) => onUpdateCall1({ sellerWhySold: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200 text-xs focus:border-amber-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1 font-mono">
                  Property Condition Notes
                </label>
                <input
                  type="text"
                  value={call1.conditionNotes}
                  onChange={(e) => onUpdateCall1({ conditionNotes: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200 text-xs focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT PANE: Real-Time Capital Stack & Reverse Counter-Offer Underwriter */}
        <div className="lg:col-span-6 bg-slate-900 border border-slate-800 rounded-xl flex flex-col justify-between overflow-hidden">
          {/* Right Header & Structure Switcher */}
          <div className="p-3.5 bg-slate-950 border-b border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold text-white">
                  Real-Time Capital Stack & Counter-Offer Calculator
                </span>
              </div>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                Carried Note: <strong className="text-white">${stack.carriedPrincipal.toLocaleString()}</strong>
              </span>
            </div>

            {/* Creative Structure Selector */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {STRUCTURES.map((st) => (
                <button
                  key={st}
                  onClick={() => onUpdateStack({ structure: st })}
                  className={`px-2.5 py-1 rounded text-xs font-mono transition-colors whitespace-nowrap ${
                    stack.structure === st
                      ? 'bg-amber-400 text-slate-950 font-semibold'
                      : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Sliders & Reverse Counter-Offer Presets */}
          <div className="p-4 space-y-4 flex-1">
            {/* 1-Click Reverse Counter-Offer Solver Buttons */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono text-slate-400">
                Instant Counter-Offer Solvers:
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  onClick={handleApplyPrecedentAnchor}
                  className="px-2.5 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-lg text-[11px] font-mono text-amber-300 transition-colors text-center whitespace-nowrap"
                >
                  10% Down Precedent
                </button>
                <button
                  onClick={handleMatchSellerBaseline}
                  className="px-2.5 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-lg text-[11px] font-mono text-sky-300 transition-colors text-center whitespace-nowrap"
                >
                  Match Seller Call 1 Ask
                </button>
                <button
                  onClick={handleSolveFor12PercentCoC}
                  className="px-2.5 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-lg text-[11px] font-mono text-emerald-300 transition-colors text-center whitespace-nowrap"
                >
                  Solve 12% CoC Hurdle
                </button>
                <button
                  onClick={() => onUpdateStack({ balloonMonths: 84 })}
                  className="px-2.5 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-lg text-[11px] font-mono text-slate-200 transition-colors text-center whitespace-nowrap"
                >
                  Stretch 7-Yr Balloon
                </button>
              </div>
            </div>

            {/* Sliders Grid */}
            <div className="space-y-3 text-xs">
              {/* Purchase Price */}
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-1.5">
                <div className="flex items-center justify-between font-mono tabular-nums">
                  <span className="text-slate-400">Offer Purchase Price</span>
                  <span className="text-white font-bold text-sm">
                    ${stack.purchasePrice.toLocaleString()}{' '}
                    <span className="text-slate-500 text-xs">
                      ({Math.round((stack.purchasePrice / Math.max(1, listing.askingPrice)) * 100)}% of ask)
                    </span>
                  </span>
                </div>
                <input
                  type="range"
                  min={Math.round(listing.askingPrice * 0.6)}
                  max={Math.round(listing.askingPrice * 1.15)}
                  step={2500}
                  value={stack.purchasePrice}
                  onChange={(e) =>
                    onUpdateStack({ purchasePrice: Number(e.target.value) })
                  }
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>

              {/* Down Payment + Monthly Payment */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-1.5">
                  <div className="flex items-center justify-between font-mono tabular-nums">
                    <span className="text-slate-400">Down Payment ({downPct}%)</span>
                    <span className="text-amber-400 font-bold">
                      ${stack.sellerDownPayment.toLocaleString()}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.round(stack.purchasePrice * 0.35)}
                    step={2500}
                    value={stack.sellerDownPayment}
                    onChange={(e) =>
                      onUpdateStack({ sellerDownPayment: Number(e.target.value) })
                    }
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-1.5">
                  <div className="flex items-center justify-between font-mono tabular-nums">
                    <span className="text-slate-400">Monthly Payment</span>
                    <span className="text-emerald-400 font-bold">
                      ${stack.monthlyPayment.toLocaleString()}/mo
                    </span>
                  </div>
                  <input
                    type="range"
                    min={400}
                    max={4500}
                    step={50}
                    value={stack.monthlyPayment}
                    onChange={(e) =>
                      onUpdateStack({ monthlyPayment: Number(e.target.value) })
                    }
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>
              </div>

              {/* Interest Rate + Balloon Term */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-1.5">
                  <div className="flex items-center justify-between font-mono tabular-nums">
                    <span className="text-slate-400">Seller Note Rate</span>
                    <span className="text-white font-bold">{stack.interestRate}% APR</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={9}
                    step={0.25}
                    value={stack.interestRate}
                    onChange={(e) =>
                      onUpdateStack({ interestRate: Number(e.target.value) })
                    }
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-1.5">
                  <div className="flex items-center justify-between font-mono tabular-nums">
                    <span className="text-slate-400">Balloon Horizon</span>
                    <span className="text-white font-bold">
                      {stack.balloonMonths} mos ({(stack.balloonMonths / 12).toFixed(1)} yrs)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={24}
                    max={120}
                    step={12}
                    value={stack.balloonMonths}
                    onChange={(e) =>
                      onUpdateStack({ balloonMonths: Number(e.target.value) })
                    }
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Live Underwriting KPI Strip */}
            <div className="grid grid-cols-3 gap-2.5 text-xs font-mono tabular-nums">
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg">
                <div className="text-[10px] text-slate-400">Cash-on-Cash ROI</div>
                <div
                  className={`text-base font-bold mt-0.5 ${
                    underwritingMetrics.cashOnCashReturn >= 12
                      ? 'text-emerald-400'
                      : underwritingMetrics.cashOnCashReturn >= 8
                      ? 'text-amber-300'
                      : 'text-rose-400'
                  }`}
                >
                  {underwritingMetrics.cashOnCashReturn}%
                </div>
                <div className="text-[10px] text-slate-500">
                  {underwritingMetrics.cashOnCashReturn >= 12
                    ? 'Clears 12% Hurdle'
                    : 'Target: 12.0%+'}
                </div>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg">
                <div className="text-[10px] text-slate-400">Net Monthly Cash Flow</div>
                <div
                  className={`text-base font-bold mt-0.5 ${
                    underwritingMetrics.netMonthlyCashFlow >= 0
                      ? 'text-emerald-400'
                      : 'text-rose-400'
                  }`}
                >
                  ${underwritingMetrics.netMonthlyCashFlow.toLocaleString()}/mo
                </div>
                <div className="text-[10px] text-slate-500">
                  Rent Est: ${underwritingMetrics.grossRent.toLocaleString()}/mo
                </div>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg">
                <div className="text-[10px] text-slate-400">Upfront Precedent Wire</div>
                <div className="text-base font-bold text-amber-400 mt-0.5">
                  ${stack.upfrontToSeller.toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-500">
                  Down + {stack.balloonMonths}m payments
                </div>
              </div>
            </div>

            {/* Seller Net Advantage Talking Point Card */}
            <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-xs">
              <div className="flex items-center justify-between font-mono">
                <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                  <Calculator className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Phone Talking Point: Seller Net vs. Retail Agent Sale</span>
                </span>
                <span className="text-emerald-400 font-bold tabular-nums">
                  {underwritingMetrics.sellerAdvantageDelta >= 0 ? '+' : ''}$
                  {underwritingMetrics.sellerAdvantageDelta.toLocaleString()} to Seller
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1 font-mono tabular-nums text-[11px]">
                <div className="p-2.5 bg-slate-900 rounded border border-slate-800">
                  <div className="text-slate-400">Traditional Retail Net (Est.)</div>
                  <div className="text-sm font-bold text-slate-200 mt-0.5">
                    ${underwritingMetrics.traditionalSellerNet.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    After 6% comm, 3% concessions & debt
                  </div>
                </div>

                <div className="p-2.5 bg-slate-900 rounded border border-slate-800">
                  <div className="text-slate-400">WeThree Creative Net</div>
                  <div className="text-sm font-bold text-emerald-400 mt-0.5">
                    ${underwritingMetrics.creativeSellerNet.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Zero seller fees + {stack.interestRate}% note interest
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Footer Action Bar */}
          <div className="p-3.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-3">
            <div className="text-xs font-mono text-slate-400">
              Wholesale Fee Split: <strong className="text-emerald-400">$8,750 Rep (25%)</strong> · $26,250 Fund
            </div>
            <button
              onClick={onLockAndJumpToLoi}
              className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shadow-sm"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Approve Stack & Generate LOI</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
