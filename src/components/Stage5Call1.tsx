import React, { useState } from 'react';
import { PropertyListing, Call1Data } from '../types/deal';
import { AGENT_OBJECTIONS, OWNER_OBJECTIONS } from '../data/callScripts';
import { Phone, Calendar, Volume2, ShieldAlert, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';

interface Stage5Call1Props {
  listing: PropertyListing;
  call1: Call1Data;
  onUpdateCall1: (updates: Partial<Call1Data>) => void;
  onProceedToNext: () => void;
  onLaunchCockpit?: () => void;
}

export const Stage5Call1: React.FC<Stage5Call1Props> = ({
  listing,
  call1,
  onUpdateCall1,
  onProceedToNext,
  onLaunchCockpit,
}) => {
  const isAgent = listing.contactRole === 'Agent';
  const isFlorida = listing.state?.toUpperCase() === 'FL';
  const objections = isAgent ? AGENT_OBJECTIONS : OWNER_OBJECTIONS;

  const [activeObjectionId, setActiveObjectionId] = useState<string | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  // Script customization
  const contactFirstName = listing.contactName ? listing.contactName.split(' ')[0] : (isAgent ? 'Agent' : 'Owner');
  const streetName = listing.address || 'the property';

  const scriptParts = isAgent
    ? [
        {
          title: '01. Opening & DOM Challenge',
          dialogue: `“Hi ${contactFirstName}, my name is Alex with WeThree. I’m calling regarding your listing on ${streetName}. Before we get into the weeds: I noticed you’re sitting at ${listing.dom} days on market. What's the story here? Have you had solid foot traffic, or what am I missing?”`,
        },
        {
          title: '02. Protecting Full Agent Commission',
          dialogue: `“I see from the remarks that your seller is open to terms. First and foremost: we are an institutional investment fund and we buy properties creatively. Your full professional brokerage commission is 100% protected and paid out on our side at the closing table on HUD-1 on day one. You do not wait for your fee.”`,
        },
        {
          title: '03. Extracting Seller Baseline Terms',
          dialogue: `“Before I let you go, what has your client told you they need to see to make this happen? What down payment are they expecting, what interest rate are they targeting, and are they looking at a 3-year or 5-year balloon on the balance?”`,
        },
        {
          title: '04. Posturing Parallel Reviews & Firm Callback Exit',
          dialogue: `“Understood, ${contactFirstName}. I’m actually evaluating two other owner-finance listings in this county right now and I have to jump on with the other listing agent in two minutes. For our investment committee, it really comes down to seller flexibility and terms.\n\nLet me sit down with my partners this evening and run the numbers on yours alongside the other files. Can I give your cell a quick callback tomorrow at ${call1.callbackTime || '3:20 PM'} to let you know what we decide?”`,
        },
      ]
    : [
        {
          title: '01. Opening & Disarming',
          dialogue: `“Hi ${contactFirstName}, my name is Alex with WeThree. I was reviewing your property on ${streetName} and saw that it was previously listed for sale. Before we talk about numbers or anything like that—what happened? It looks like a great home; why didn't it sell?”`,
        },
        {
          title: '02. Condition Fact-Finding',
          dialogue: `“I see. Looking through the photos, the finishes look well-kept. Did you handle the updates yourself, or was that done prior to your purchase? Are there any deferred maintenance items—like the roof, HVAC, plumbing, or electrical—that need immediate capital?”`,
        },
        {
          title: '03. Discovering Underlying Debt & Walkaway Cash',
          dialogue: `“Got it. We acquire homes creatively across the state. If we were to take this off your plate without you paying traditional agent commissions or repair credits, what do you realistically need to walk away with in your pocket at closing? And what is the approximate remaining payoff balance on your current mortgage?”`,
        },
        {
          title: '04. Posturing Parallel Review & Firm Call 2 Callback',
          dialogue: `“Understood, ${contactFirstName}. I’m actually reviewing another property in this area right now and I have to hop on that call in two minutes. We're looking at a couple of other houses too, and for our partners it really comes down to the terms.\n\nLet me run the math on your home tonight with our committee. Can I give you a quick callback tomorrow around ${call1.callbackTime || '3:00 PM'} to let you know if this works for us?”`,
        },
      ];

  const handlePlayRehearsalAudio = async () => {
    setIsPlayingAudio(true);
    setAudioError(null);
    try {
      const sampleText = scriptParts.map((p) => p.dialogue).join(' ');
      const res = await fetch('/api/tts-rehearsal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: sampleText.slice(0, 600) }),
      });

      if (!res.ok) {
        throw new Error('TTS rehearsal audio generation returned an error.');
      }

      const data = await res.json();
      if (data.audioBase64) {
        const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
        audio.play();
      }
    } catch (err: any) {
      setAudioError(err?.message || 'Could not play voice rehearsal.');
    } finally {
      setIsPlayingAudio(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Florida Compliance Warning Lockout */}
      {isFlorida && (
        <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-500/80 text-rose-200 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <span className="font-bold text-white uppercase font-mono tracking-wider">
              FLORIDA COMPLIANCE LOCK: TWO-PARTY CONSENT STATE
            </span>
            <p className="text-rose-200 leading-relaxed">
              Florida law requires all parties to consent to call recordings. Per WeThree compliance policy: <strong>Never record or transcribe calls about Florida properties.</strong> Audio recording features are locked out for this lead. Manual typed notes only.
            </p>
          </div>
        </div>
      )}

      {/* Call 1 Guardrail & Cockpit Launch Banners */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg flex items-center gap-2.5">
          <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
          <div>
            <div className="text-[10px] font-mono text-slate-400">Call 1 Philosophy</div>
            <div className="text-white font-medium">Diagnose Only · Never Pitch</div>
          </div>
        </div>

        <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg flex items-center gap-2.5">
          <Calendar className="w-4 h-4 text-amber-400 shrink-0" />
          <div>
            <div className="text-[10px] font-mono text-slate-400">Exit Directive</div>
            <div className="text-white font-medium">Set Firm Call 2 Callback</div>
          </div>
        </div>

        {onLaunchCockpit && (
          <button
            onClick={onLaunchCockpit}
            className="p-3 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/40 rounded-lg flex items-center justify-between gap-2 text-left transition-colors"
          >
            <div>
              <div className="text-[10px] font-mono text-emerald-300">Rep Effectiveness Mode</div>
              <div className="text-white font-semibold">Launch Split-Screen Call Cockpit</div>
            </div>
            <ArrowRight className="w-4 h-4 text-emerald-400 shrink-0" />
          </button>
        )}
      </div>

      {/* Script Section */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-800/40 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-white">
              {isAgent ? 'Listing Agent Fact-Finding Script' : 'Direct Property Owner Script'}
            </span>
            <span className="text-[11px] text-slate-400 font-mono">
              (Calling {listing.contactName})
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePlayRehearsalAudio}
              disabled={isPlayingAudio}
              className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 border border-slate-700"
            >
              <Volume2 className="w-3.5 h-3.5 text-amber-400" />
              <span>{isPlayingAudio ? 'Generating Rehearsal...' : 'Audio Rehearsal (TTS)'}</span>
            </button>
            <button
              onClick={onProceedToNext}
              className="px-3 py-1 bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs rounded-lg transition-colors flex items-center gap-1"
            >
              <span>Stage 6: Questionnaire</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {audioError && (
          <div className="px-5 py-2 bg-rose-950/20 text-rose-300 text-xs flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{audioError}</span>
          </div>
        )}

        <div className="p-5 space-y-4 text-xs">
          {scriptParts.map((part, idx) => (
            <div key={idx} className="space-y-1.5 p-3.5 bg-slate-950/60 rounded-lg border border-slate-800">
              <span className="font-mono text-amber-400 font-semibold text-[11px] block">
                {part.title}
              </span>
              <p className="text-slate-200 text-sm leading-relaxed whitespace-pre-line font-serif">
                {part.dialogue}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Discovered Numbers Post-Call Input */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-white uppercase tracking-wider font-mono">
            Discovered Baselines from Call 1 (Feed directly to Stack & LOI)
          </h2>
          <span className="text-[10px] text-slate-400 font-mono">Record accurately</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="text-slate-400 block mb-1">Discovered Debt Payoff ($)</label>
            <input
              type="number"
              value={call1.discoveredDebt ?? ''}
              onChange={(e) => onUpdateCall1({ discoveredDebt: e.target.value ? Number(e.target.value) : null })}
              placeholder="e.g. 48000"
              className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-white font-mono"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Seller Down Requirement ($)</label>
            <input
              type="number"
              value={call1.baselineDownPayment || ''}
              onChange={(e) => onUpdateCall1({ baselineDownPayment: Number(e.target.value) })}
              placeholder="e.g. 30000"
              className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-white font-mono"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Baseline Monthly Payment ($)</label>
            <input
              type="number"
              value={call1.baselineMonthlyPayment || ''}
              onChange={(e) => onUpdateCall1({ baselineMonthlyPayment: Number(e.target.value) })}
              placeholder="e.g. 1500"
              className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-white font-mono"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Call 2 Callback Time</label>
            <input
              type="text"
              value={call1.callbackTime}
              onChange={(e) => onUpdateCall1({ callbackTime: e.target.value })}
              placeholder="e.g. Tomorrow 3:20 PM"
              className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-white font-mono text-amber-300"
            />
          </div>
        </div>
      </div>

      {/* Objection Handling & Rebuttals Matrix */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-800/40 border-b border-slate-800 flex items-center justify-between">
          <span className="text-xs font-semibold text-white">
            Common {isAgent ? 'Listing Agent' : 'Property Owner'} Objections & Approved Rebuttals
          </span>
          <span className="text-[11px] text-slate-400 font-mono">Disarm and posture</span>
        </div>

        <div className="divide-y divide-slate-800 text-xs">
          {objections.map((obj) => {
            const isOpen = activeObjectionId === obj.id;
            return (
              <div key={obj.id} className="p-4 space-y-2">
                <button
                  onClick={() => setActiveObjectionId(isOpen ? null : obj.id)}
                  className="w-full flex items-center justify-between text-left font-medium text-slate-200 hover:text-amber-400 transition-colors"
                >
                  <span className="text-sm font-semibold">{obj.question}</span>
                  <span className="text-xs font-mono text-amber-400">
                    {isOpen ? 'Close' : 'View Rebuttal →'}
                  </span>
                </button>
                <div className="text-[11px] text-slate-400 italic">
                  Underlying concern: {obj.concern}
                </div>
                {isOpen && (
                  <div className="p-3 bg-slate-950 rounded-lg border border-slate-800/80 text-slate-300 leading-relaxed font-serif text-sm">
                    {obj.rebuttal}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
