import React, { useState, useEffect } from 'react';
import {
  FullDealSession,
  Call1Data,
  Call2Data,
  LoiData,
  TcHandoffData,
  StickyNote,
} from '../types/deal';
import { User } from 'firebase/auth';
import { Stage5Call1 } from './Stage5Call1';
import { Stage8Call2 } from './Stage8Call2';
import { Stage9Loi } from './Stage9Loi';
import { Stage10TcHandoff } from './Stage10TcHandoff';
import { Stage11Disposition } from './Stage11Disposition';
import { saveRecordToGoogleSheet } from '../services/workspaceService';
import { resolveListingUrl } from '../services/dealStore';
import {
  Send,
  Phone,
  MessageSquare,
  Mail,
  FileText,
  Briefcase,
  X,
  ChevronLeft,
  Copy,
  Check,
  PhoneCall,
  StickyNote as StickyNoteIcon,
  Plus,
  Trash2,
  ShieldAlert,
  FileSpreadsheet,
  Printer,
  ExternalLink,
} from 'lucide-react';

export type RightDrawerTab = 'outreach' | 'scripts' | 'loi' | 'tc_dispo';

interface RightOutreachDrawerProps {
  isOpen: boolean;
  activeTab: RightDrawerTab;
  onChangeTab: (tab: RightDrawerTab) => void;
  onToggle: () => void;
  session: FullDealSession;
  currentUser: User | null;
  onUpdateCall1: (updates: Partial<Call1Data>) => void;
  onUpdateCall2: (updates: Partial<Call2Data>) => void;
  onUpdateLoi: (updates: Partial<LoiData>) => void;
  onUpdateTcHandoff: (updates: Partial<TcHandoffData>) => void;
  onAddStickyNote: (text: string, color?: StickyNote['color']) => void;
  onDeleteStickyNote: (id: string) => void;
  onLaunchCockpit: () => void;
  onOpenPrintModal: () => void;
}

export const RightOutreachDrawer: React.FC<RightOutreachDrawerProps> = ({
  isOpen,
  activeTab,
  onChangeTab,
  onToggle,
  session,
  currentUser,
  onUpdateCall1,
  onUpdateCall2,
  onUpdateLoi,
  onUpdateTcHandoff,
  onAddStickyNote,
  onDeleteStickyNote,
  onLaunchCockpit,
  onOpenPrintModal,
}) => {
  const [scriptStage, setScriptStage] = useState<'call1' | 'call2'>('call1');
  const [smsTemplateIdx, setSmsTemplateIdx] = useState<number>(0);
  const [smsText, setSmsText] = useState<string>('');
  const [emailSubject, setEmailSubject] = useState<string>('');
  const [emailBody, setEmailBody] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [newNoteText, setNewNoteText] = useState<string>('');
  const [sheetStatus, setSheetStatus] = useState<string | null>(null);

  const { listing, stack } = session;
  const isFlorida = listing.state?.toUpperCase() === 'FL';
  const firstName = listing.contactName?.split(' ')[0] || 'there';

  const smsPresets = [
    {
      label: '01. Initial Terms Inquiry',
      body: `Hi ${firstName}, this is Alex with WeThree Acquisitions regarding ${listing.address} in ${listing.city}. Saw it at ${listing.dom}d DOM—if we can cover closing costs + commission and structure a clean ${stack.structure} around $${listing.askingPrice.toLocaleString()} with $${stack.sellerDownPayment.toLocaleString()} down, do you have 3 mins to chat?`,
    },
    {
      label: '02. Post-Call 1 Stack Follow-Up',
      body: `Hi ${firstName}, following up on our call regarding ${listing.address}. Our underwriting desk modeled a $${stack.purchasePrice.toLocaleString()} offer with $${stack.sellerDownPayment.toLocaleString()} cash at close and $${stack.monthlyPayment.toLocaleString()}/mo. Ready to send the non-binding LOI whenever you're free.`,
    },
    {
      label: '03. Secondary Nurture Check-In',
      body: `Hi ${firstName}, checking back in on ${listing.address} (${listing.city}, ${listing.state}). We are still buying in the area on creative seller terms if your timeline has shifted. Reply STOP to opt out.`,
    },
  ];

  useEffect(() => {
    setSmsText(smsPresets[smsTemplateIdx]?.body || smsPresets[0].body);
  }, [session.id, smsTemplateIdx, listing.address, stack.purchasePrice, stack.sellerDownPayment]);

  useEffect(() => {
    setEmailSubject(
      `WeThree Creative Acquisition Proposal — ${listing.address}, ${listing.city}, ${listing.state}`
    );
    setEmailBody(
      `Hi ${firstName},\n\nI'm reaching out from the WeThree Acquisitions Desk regarding ${listing.address} in ${listing.city}, ${listing.state}.\n\nBased on our underwriting, we can offer $${stack.purchasePrice.toLocaleString()} utilizing a ${stack.structure} structure:\n• Upfront Cash Down Payment: $${stack.sellerDownPayment.toLocaleString()}\n• Carried Note Principal: $${stack.carriedPrincipal.toLocaleString()} @ ${stack.interestRate}% interest\n• Monthly Payment: $${stack.monthlyPayment.toLocaleString()}/month\n• Balloon Term: ${Math.round(stack.balloonMonths / 12)} Years\n• Buyer pays all closing costs and protects full brokerage commission on HUD-1.\n\nLet me know if we can hop on a brief 5-minute call today to review the formal Letter of Intent.\n\nBest regards,\nWeThree Acquisitions Desk`
    );
  }, [session.id, listing.address, stack.purchasePrice, stack.sellerDownPayment]);

  const copyToClipboard = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleSyncToGoogleSheet = async () => {
    setSheetStatus('Syncing to Google Sheet...');
    try {
      const res = await saveRecordToGoogleSheet(session.pipelineRecord);
      setSheetStatus(`Synced to Sheet (${res.url ? 'Open' : 'Done'})`);
    } catch (err: any) {
      setSheetStatus(err?.message || 'Connect Google Workspace in top bar first.');
    }
  };

  return (
    <>
      {/* Persistent Right Edge Trigger Handle (Always visible when drawer is closed) */}
      {!isOpen && (
        <button
          type="button"
          onClick={onToggle}
          title="Open Right Drawer: Outreach, Calls, SMS, Scripts & LOI [Shortcut: ] ]"
          className="fixed right-0 top-1/2 -translate-y-1/2 z-30 bg-[#11151d] hover:bg-slate-800 border border-r-0 border-sky-400/40 rounded-l-xl py-3.5 px-2 shadow-xl flex flex-col items-center gap-2 text-sky-300 transition-all group cursor-pointer"
        >
          <Send className="w-4 h-4 text-sky-400 group-hover:scale-110 transition-transform" />
          <span
            className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-200"
            style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}
          >
            Outreach & LOI
          </span>
          <ChevronLeft className="w-3.5 h-3.5 text-slate-400" />
        </button>
      )}

      {/* Backdrop & Slide-Over Right Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <div
            onClick={onToggle}
            className="fixed inset-0 bg-black/65 backdrop-blur-xs transition-opacity"
          />

          {/* Right Drawer Panel */}
          <aside
            aria-label="Right Drawer: Outreach, Calls, SMS, Scripts and LOI"
            className="relative z-10 w-full max-w-3xl bg-[#0b0d11] border-l border-slate-800 h-full flex flex-col shadow-2xl overflow-hidden"
          >
            {/* Sticky Drawer Header */}
            <div className="px-5 py-3.5 bg-[#11151d] border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 shrink-0">
                  <Send className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-white truncate">
                      Outreach, Scripts, LOI & Closing
                    </h2>
                    <span className="px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-500/30 text-[10px] font-mono font-bold text-sky-300">
                      Right Drawer
                    </span>
                  </div>
                  <p className="text-xs font-mono text-slate-400 truncate">
                    {listing.contactName} ({listing.contactRole}) · {listing.contactPhone} ·{' '}
                    {listing.address}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={resolveListingUrl(listing).url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Open original property listing"
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-amber-300 text-xs font-mono flex items-center gap-1.5 transition-colors"
                >
                  <span>{resolveListingUrl(listing).label}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={onLaunchCockpit}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>Live Call Cockpit</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenPrintModal}
                  title="Print / Export Deal Dossier PDF"
                  className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onToggle}
                  className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 4 Constant Purpose Tabs */}
            <div className="px-5 py-2.5 bg-[#0e1218] border-b border-slate-800/90 flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onChangeTab('outreach')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                  activeTab === 'outreach'
                    ? 'bg-sky-500/15 text-sky-300 border border-sky-500/40 font-semibold'
                    : 'text-slate-400 hover:text-slate-200 bg-slate-900/60 border border-transparent'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Calls, SMS & Notes</span>
              </button>

              <button
                type="button"
                onClick={() => onChangeTab('scripts')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                  activeTab === 'scripts'
                    ? 'bg-sky-500/15 text-sky-300 border border-sky-500/40 font-semibold'
                    : 'text-slate-400 hover:text-slate-200 bg-slate-900/60 border border-transparent'
                }`}
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Call 1 & Call 2 Scripts</span>
              </button>

              <button
                type="button"
                onClick={() => onChangeTab('loi')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                  activeTab === 'loi'
                    ? 'bg-amber-400/15 text-amber-300 border border-amber-400/40 font-semibold'
                    : 'text-slate-400 hover:text-slate-200 bg-slate-900/60 border border-transparent'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>LOI Generator</span>
              </button>

              <button
                type="button"
                onClick={() => onChangeTab('tc_dispo')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                  activeTab === 'tc_dispo'
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 font-semibold'
                    : 'text-slate-400 hover:text-slate-200 bg-slate-900/60 border border-transparent'
                }`}
              >
                <Briefcase className="w-3.5 h-3.5" />
                <span>TC Handoff & Dispo</span>
              </button>
            </div>

            {/* Scrollable Drawer Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {/* TAB 1: OUTREACH (CALLS, SMS/TEXT, EMAIL, CRM LOG & NOTES) */}
              {activeTab === 'outreach' && (
                <div className="space-y-5">
                  {isFlorida && (
                    <div className="p-3 rounded-lg bg-rose-950/50 border border-rose-700/60 flex items-center gap-2.5 text-xs text-rose-200">
                      <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>
                        <strong>FLORIDA TWO-PARTY CONSENT GUARD:</strong> Property is in FL. Call recording is automatically locked; use manual call notes below.
                      </span>
                    </div>
                  )}

                  {/* Direct Contact Action Card */}
                  <div className="p-4 rounded-xl bg-[#11151d] border border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400">
                          Primary Decision Contact ({listing.contactRole})
                        </span>
                        <h3 className="text-base font-bold text-white mt-0.5">
                          {listing.contactName || 'Property Contact'}
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {listing.contactPhone && listing.contactPhone !== 'unknown' && (
                          <a
                            href={`tel:${listing.contactPhone}`}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition-colors"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span className="font-mono">{listing.contactPhone}</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => copyToClipboard('phone', listing.contactPhone)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-mono text-slate-300 flex items-center gap-1 cursor-pointer"
                        >
                          {copiedKey === 'phone' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>Copy Phone</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleSyncToGoogleSheet}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-mono text-emerald-300 flex items-center gap-1.5 cursor-pointer"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                          <span>{sheetStatus || 'Log to Pipeline Sheet'}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* SMS / Text Composer */}
                  <div className="p-4 rounded-xl bg-[#11151d] border border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 text-sky-400" />
                        <span>SMS / Text Outreach Composer</span>
                      </span>
                      <div className="flex flex-wrap items-center gap-1">
                        {smsPresets.map((preset, idx) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => setSmsTemplateIdx(idx)}
                            className={`px-2 py-1 rounded text-[10px] font-mono transition-colors cursor-pointer ${
                              smsTemplateIdx === idx
                                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                                : 'bg-[#0b0d11] text-slate-400 hover:text-slate-200 border border-slate-800'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <textarea
                      rows={3}
                      value={smsText}
                      onChange={(e) => setSmsText(e.target.value)}
                      className="w-full bg-[#0b0d11] border border-slate-800 rounded-lg p-3 text-xs text-slate-100 focus:outline-none focus:border-sky-400"
                    />

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono text-slate-500 tabular-nums">
                        {smsText.length} chars · Auto-interpolated with active stack
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => copyToClipboard('sms', smsText)}
                          className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-mono text-slate-200 flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedKey === 'sms' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedKey === 'sms' ? 'Copied SMS' : 'Copy SMS'}</span>
                        </button>
                        <a
                          href={`sms:${listing.contactPhone}?&body=${encodeURIComponent(smsText)}`}
                          className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition-colors"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Send via Messages</span>
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Email Outreach Composer */}
                  <div className="p-4 rounded-xl bg-[#11151d] border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-amber-400" />
                        <span>Email Proposal Composer</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            copyToClipboard('email', `Subject: ${emailSubject}\n\n${emailBody}`)
                          }
                          className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-mono text-slate-200 flex items-center gap-1 cursor-pointer"
                        >
                          {copiedKey === 'email' ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>{copiedKey === 'email' ? 'Copied' : 'Copy Email'}</span>
                        </button>
                        <a
                          href={`mailto:${listing.contactEmail}?subject=${encodeURIComponent(
                            emailSubject
                          )}&body=${encodeURIComponent(emailBody)}`}
                          className="px-2.5 py-1 rounded bg-[#e5a93c] hover:bg-amber-300 text-slate-950 font-semibold text-[11px] flex items-center gap-1"
                        >
                          <Mail className="w-3 h-3" />
                          <span>Open Mail App</span>
                        </a>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={emailSubject}
                      onChange={(e) => setEmailSubject(e.target.value)}
                      className="w-full bg-[#0b0d11] border border-slate-800 rounded-lg px-3 py-1.5 text-xs font-medium text-white focus:outline-none focus:border-amber-400"
                    />
                    <textarea
                      rows={5}
                      value={emailBody}
                      onChange={(e) => setEmailBody(e.target.value)}
                      className="w-full bg-[#0b0d11] border border-slate-800 rounded-lg p-3 text-xs text-slate-200 font-mono leading-relaxed focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  {/* Deal Notes & Call Log Scratchpad */}
                  <div className="p-4 rounded-xl bg-[#11151d] border border-slate-800 space-y-3">
                    <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <StickyNoteIcon className="w-3.5 h-3.5 text-amber-400" />
                      <span>Deal Call Notes & AI Intake Log ({session.stickyNotes?.length || 0})</span>
                    </span>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!newNoteText.trim()) return;
                        onAddStickyNote(newNoteText, 'amber');
                        setNewNoteText('');
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={newNoteText}
                        onChange={(e) => setNewNoteText(e.target.value)}
                        placeholder="Log call outcome, seller motivation, or payoff note..."
                        className="flex-1 bg-[#0b0d11] border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Note</span>
                      </button>
                    </form>

                    <div className="space-y-2 max-h-56 overflow-y-auto">
                      {(session.stickyNotes || []).map((note) => (
                        <div
                          key={note.id}
                          className="p-2.5 rounded-lg bg-[#0b0d11] border border-slate-800/90 flex items-start justify-between gap-2 text-xs"
                        >
                          <div className="space-y-1">
                            <p className="text-slate-200 leading-relaxed">{note.text}</p>
                            <span className="text-[10px] font-mono text-slate-500">
                              {note.createdAt}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onDeleteStickyNote(note.id)}
                            className="text-slate-500 hover:text-rose-400 p-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: CALL 1 & CALL 2 SCRIPTS */}
              {activeTab === 'scripts' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between bg-[#11151d] p-2.5 rounded-lg border border-slate-800">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setScriptStage('call1')}
                        className={`px-3 py-1.5 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                          scriptStage === 'call1'
                            ? 'bg-amber-400 text-slate-950 font-bold'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        Stage 5: Call 1 Discovery Script
                      </button>
                      <button
                        type="button"
                        onClick={() => setScriptStage('call2')}
                        className={`px-3 py-1.5 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                          scriptStage === 'call2'
                            ? 'bg-amber-400 text-slate-950 font-bold'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        Stage 8: Call 2 Pitch Script
                      </button>
                    </div>
                  </div>

                  {scriptStage === 'call1' ? (
                    <Stage5Call1
                      listing={session.listing}
                      call1={session.call1}
                      onUpdateCall1={onUpdateCall1}
                      onProceedToNext={() => setScriptStage('call2')}
                      onLaunchCockpit={onLaunchCockpit}
                    />
                  ) : (
                    <Stage8Call2
                      listing={session.listing}
                      stack={session.stack}
                      call2={session.call2}
                      scoring={session.scoring}
                      onUpdateCall2={onUpdateCall2}
                      onProceedToNext={() => onChangeTab('loi')}
                      onLaunchCockpit={onLaunchCockpit}
                    />
                  )}
                </div>
              )}

              {/* TAB 3: LOI GENERATOR (STAGE 9) */}
              {activeTab === 'loi' && (
                <Stage9Loi
                  listing={session.listing}
                  stack={session.stack}
                  loi={session.loi}
                  currentUser={currentUser}
                  onUpdateLoi={onUpdateLoi}
                  onProceedToNext={() => onChangeTab('tc_dispo')}
                />
              )}

              {/* TAB 4: TC HANDOFF & DISPOSITION PACKET (STAGES 10-11) */}
              {activeTab === 'tc_dispo' && (
                <div className="space-y-8">
                  <Stage10TcHandoff
                    listing={session.listing}
                    stack={session.stack}
                    loi={session.loi}
                    call1={session.call1}
                    questionnaire={session.questionnaire}
                    tcHandoff={session.tcHandoff}
                    currentUser={currentUser}
                    onUpdateTcHandoff={onUpdateTcHandoff}
                    onProceedToNext={() => {}}
                  />
                  <div className="border-t border-slate-800 pt-6">
                    <Stage11Disposition
                      listing={session.listing}
                      stack={session.stack}
                      scoring={session.scoring}
                      record={session.pipelineRecord}
                      disposition={session.disposition}
                      onJumpToStage={() => onChangeTab('loi')}
                    />
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
