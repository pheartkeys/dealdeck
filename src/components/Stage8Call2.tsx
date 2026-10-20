import React, { useState } from 'react';
import { PropertyListing, StackData, Call2Data, ScoreBreakdown } from '../types/deal';
import { SECONDARY_OUTREACH_TEMPLATES } from '../data/callScripts';
import { Volume2, PhoneCall, Mail, MessageSquare, ArrowRight, ShieldCheck, AlertCircle, Sparkles } from 'lucide-react';

interface Stage8Call2Props {
  listing: PropertyListing;
  stack: StackData;
  call2: Call2Data;
  scoring: ScoreBreakdown;
  onUpdateCall2: (updates: Partial<Call2Data>) => void;
  onProceedToNext: () => void;
  onLaunchCockpit?: () => void;
}

export const Stage8Call2: React.FC<Stage8Call2Props> = ({
  listing,
  stack,
  call2,
  scoring,
  onUpdateCall2,
  onProceedToNext,
  onLaunchCockpit,
}) => {
  const isTier1 = scoring.tier === 'Tier 1';
  const isSecondary = scoring.tier === 'Secondary';
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  const contactFirstName = listing.contactName ? listing.contactName.split(' ')[0] : 'Seller';
  const streetName = listing.address || 'your property';

  // Format templates with real property values
  const formattedEmailBody = SECONDARY_OUTREACH_TEMPLATES.email.body
    .replace('{contact_name}', listing.contactName || 'Property Owner')
    .replace('{address}', listing.address)
    .replace('{city}', listing.city)
    .replace('{state}', listing.state)
    .replace('{dom}', String(listing.dom))
    .replace(/\{acquisition_manager\}/g, 'Gary / Pete');

  const formattedEmailSubject = SECONDARY_OUTREACH_TEMPLATES.email.subject
    .replace('{address}', listing.address);

  const formattedSmsBody = SECONDARY_OUTREACH_TEMPLATES.sms.body
    .replace('{contact_name}', contactFirstName)
    .replace('{address}', streetName)
    .replace('{acquisition_manager}', 'Alex');

  // Tier 1 Pitch Script (Anchored to $400k precedent)
  const precedentPitchText = `“Hi ${contactFirstName}, Alex following up as promised on ${streetName}.

I had a chance to run through the numbers with our acquisition committee last night, and your property is right down our alley.

Your situation reminds me a lot of a transaction we structured a couple of months back. Similar purchase price, similar equity. On that deal—it was a $400,000 home—the seller wanted 10% down ($40,000), $1,500 a month in payments, and a 5-year balloon.

So on that precedent deal, over the 5 years, between the $40,000 down payment and the 60 monthly payments of $1,500 ($90,000), that was $130,000 in total capital paid to the seller before the final balloon.

What we wound up doing—which worked out better for both of us—is our fund brought in our private institutional credit facilities to pay that entire $130,000 as a single cash wire at the closing table on day one.

The seller got all their liquidity upfront without credit risk, without waiting 5 years, and without chasing monthly checks. And at the end of the 5-year term, our fund executes a standard refinance or resale to cash out the remaining balance in full.

For ${streetName}, we have structured an offer using that exact precedent:
• Purchase Price: $${stack.purchasePrice.toLocaleString()}
• Upfront Cash Disbursement at Closing: $${stack.upfrontToSeller.toLocaleString()}
• Remaining Balance Carried by Fund: $${stack.carriedPrincipal.toLocaleString()} at ${stack.interestRate}%
• 5-Year Balloon Payoff at Month ${stack.balloonMonths}

Now, as I mentioned yesterday, we have capital budgeted to acquire just one property this week between yours and two other creative listings we evaluated in this market.

Our investment rule is simple: whichever property owner agrees to the structure first is the contract we execute and fund with our earnest money.

I'm emailing you our standard, non-binding Letter of Intent right now. If this structure works for you, let’s lock it up today.”`;

  const handlePlayPitchAudio = async () => {
    setIsPlayingAudio(true);
    setAudioError(null);
    try {
      const res = await fetch('/api/tts-rehearsal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: precedentPitchText.slice(0, 600) }),
      });

      if (!res.ok) {
        throw new Error('TTS rehearsal failed');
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
      {/* Strict Draft-Only Compliance & Cockpit Launcher Bar */}
      <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Strict Operating Rule: Draft Only. Never sends automated outbound calls, texts, or emails without human review.</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {onLaunchCockpit && (
            <button
              onClick={onLaunchCockpit}
              className="px-3 py-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 font-semibold rounded-lg transition-colors flex items-center gap-1.5"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Open Split-Screen Call Cockpit</span>
            </button>
          )}
          {isTier1 && (
            <button
              onClick={onProceedToNext}
              className="px-3.5 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold rounded-lg transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <span>Stage 9: Generate LOI</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Secondary Tier Halt Notice */}
      {isSecondary && (
        <div className="p-4 bg-violet-950/30 border border-violet-800/60 rounded-xl space-y-2 text-xs text-violet-200">
          <div className="font-semibold text-white uppercase font-mono">
            SECONDARY TIER HALT POINT (Rule: Stop after Stage 8)
          </div>
          <p className="leading-relaxed text-violet-300">
            Per WeThree Operating Procedures, Secondary Tier leads (Score 5–7) stop after Stage 8. Use the approved drafts below for bulk SMS and email nurture. Live contracts and LOIs are reserved for Tier 1 unless the seller responds with affirmative creative terms.
          </p>
        </div>
      )}

      {/* TIER 1 PITCH CARD */}
      {isTier1 && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 bg-slate-800/40 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-semibold text-white">
                Call 2 Live Pitch (Precedent Formula + Scarcity Close)
              </span>
            </div>

            <button
              onClick={handlePlayPitchAudio}
              disabled={isPlayingAudio}
              className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 border border-slate-700"
            >
              <Volume2 className="w-3.5 h-3.5 text-amber-400" />
              <span>{isPlayingAudio ? 'Generating Speech...' : 'Audio Pitch Rehearsal (TTS)'}</span>
            </button>
          </div>

          {audioError && (
            <div className="px-5 py-2 bg-rose-950/20 text-rose-300 text-xs flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{audioError}</span>
            </div>
          )}

          <div className="p-5 space-y-4 text-xs">
            {/* The 4-Step Structural Pitch Box */}
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800/80 font-serif text-sm text-slate-200 leading-relaxed whitespace-pre-line space-y-3">
              {precedentPitchText}
            </div>

            {/* Strategic Tenets Checklist */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
              <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                <span className="font-semibold text-amber-400 block">1. Precedent Anchoring</span>
                <span className="text-slate-400 text-[11px] mt-0.5 block">
                  Grounds the deal in Gary & Pete's benchmark ($400k with $130k upfront cash payout).
                </span>
              </div>

              <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                <span className="font-semibold text-emerald-400 block">2. Upfront Liquidity</span>
                <span className="text-slate-400 text-[11px] mt-0.5 block">
                  Seller gets $${stack.upfrontToSeller.toLocaleString()} at closing rather than chasing small monthly checks.
                </span>
              </div>

              <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                <span className="font-semibold text-violet-400 block">3. Manufactured Scarcity</span>
                <span className="text-slate-400 text-[11px] mt-0.5 block">
                  "We have budget for 1 house between yours and 2 others; first signed agreement wins."
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECONDARY OUTREACH TEMPLATES (Approved, polite, draft-only) */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-800/40 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-violet-400" />
            <span className="text-xs font-semibold text-white">
              Approved Secondary Outreach Templates (Polite · Opt-Out Mandatory)
            </span>
          </div>
          <span className="text-[11px] font-mono text-slate-400">WeThree Standard</span>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          {/* Email Template */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="font-semibold text-white flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-violet-400" />
                <span>Short Polite Email Draft</span>
              </span>
              <span className="font-mono text-[10px]">No Pressure</span>
            </div>

            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 font-mono text-[11px] text-amber-300">
              Subject: {formattedEmailSubject}
            </div>

            <textarea
              rows={11}
              readOnly
              value={formattedEmailBody}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-300 font-sans leading-relaxed focus:outline-none"
            />
          </div>

          {/* SMS Template */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="font-semibold text-white flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                <span>Short SMS / Text Draft</span>
              </span>
              <span className="font-mono text-[10px]">Opt-Out Mandatory</span>
            </div>

            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 font-mono text-[11px] text-slate-400">
              Recipient: {listing.contactPhone || 'Phone on file'} ({listing.contactName})
            </div>

            <textarea
              rows={5}
              readOnly
              value={formattedSmsBody}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-300 font-sans leading-relaxed focus:outline-none"
            />

            <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-lg text-slate-400 text-[11px]">
              Rule: All outbound texts must include opt-out language ("Reply STOP to opt out") and identify WeThree.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
