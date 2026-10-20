import React, { useState } from 'react';
import { FullDealSession, StageTransitionLog } from '../types/deal';
import { STAGE_NAMES } from '../services/dealStore';
import { User } from 'firebase/auth';
import {
  History,
  ShieldCheck,
  Clock,
  User as UserIcon,
  ChevronDown,
  ChevronUp,
  Plus,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Sparkles,
  Copy,
  Check,
  FileText,
} from 'lucide-react';

interface StageTimelineLogProps {
  session: FullDealSession;
  currentStage: number;
  currentUser: User | null;
  onAddAuditEntry: (note: string, stageNum?: number) => void;
}

export const StageTimelineLog: React.FC<StageTimelineLogProps> = ({
  session,
  currentStage,
  currentUser,
  onAddAuditEntry,
}) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [filterMode, setFilterMode] = useState<'all' | 'current'>('all');
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [customNote, setCustomNote] = useState('');
  const [copySuccess, setCopySuccess] = useState(false);

  const transitions = session.stageTransitions || [];

  // Filter based on selected view mode
  const displayedTransitions =
    filterMode === 'current'
      ? transitions.filter((t) => t.toStage === currentStage || t.fromStage === currentStage)
      : transitions;

  // Most recent transition
  const latestTransition = transitions[0];

  // Active user display info
  const activeUserName = currentUser?.displayName || (currentUser?.email ? currentUser.email.split('@')[0] : 'Alex Vance');
  const activeUserEmail = currentUser?.email || 'alex.vance@wethree.com';
  const activeUserRole = currentUser ? 'Verified Authenticated Signer' : 'Acquisitions Manager';

  // Format date helper
  const formatDate = (isoString?: string) => {
    if (!isoString) return 'Just now';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
    } catch (_) {
      return isoString;
    }
  };

  const getRelativeTime = (isoString?: string) => {
    if (!isoString) return 'recently';
    try {
      const diffMs = Date.now() - new Date(isoString).getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return 'just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      const diffDays = Math.floor(diffHours / 24);
      return `${diffDays}d ago`;
    } catch (_) {
      return 'recently';
    }
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customNote.trim()) return;
    onAddAuditEntry(customNote.trim(), currentStage);
    setCustomNote('');
    setIsAddingNote(false);
  };

  const handleQuickTagNote = (tag: string) => {
    onAddAuditEntry(tag, currentStage);
    setIsAddingNote(false);
  };

  const handleCopyAuditTrail = () => {
    const textLines = [
      `=======================================================`,
      `WETHREE DEAL DESK // AUDIT TRAIL LOG`,
      `Property: ${session.listing.address}, ${session.listing.city}, ${session.listing.state}`,
      `Lead ID: ${session.pipelineRecord.leadId || session.id}`,
      `Current Stage: Stage ${currentStage} (${STAGE_NAMES[currentStage]})`,
      `Generated At: ${new Date().toLocaleString()}`,
      `=======================================================`,
      ``,
      ...transitions.map((t, idx) => {
        return `[#${transitions.length - idx}] ${formatDate(t.timestamp)} (${getRelativeTime(t.timestamp)})
Action: ${t.action}
User: ${t.userName} <${t.userId}> (${t.userRole || 'Acquisitions Desk'})
From: ${t.fromStage ? `Stage ${t.fromStage}` : 'Ingestion'} → To: Stage ${t.toStage}
${t.durationInPrevStageDays !== undefined ? `Prior Stage Dwell: ${t.durationInPrevStageDays} day(s)` : ''}
${t.notes ? `Note: ${t.notes}` : ''}
-------------------------------------------------------`;
      }),
    ];

    navigator.clipboard.writeText(textLines.join('\n'));
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2500);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg transition-all">
      {/* Top Banner & Header Bar */}
      <div className="px-5 py-3.5 bg-slate-950/80 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-violet-500/10 border border-violet-500/30 text-violet-400">
            <History className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-white font-mono tracking-wide uppercase">
                Stage Transition Timeline & Audit Trail
              </h2>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                <span>Verified Audit Trail ({transitions.length} logged)</span>
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Lifecycle chronology for {session.listing.address}: records timestamps, dwell velocity, and user sign-off identity for every transition.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            onClick={handleCopyAuditTrail}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors flex items-center gap-1.5 border border-slate-700 font-mono text-[11px]"
            title="Copy audit log to clipboard"
          >
            {copySuccess ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-400" />
                <span>Copy Audit Log</span>
              </>
            )}
          </button>

          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors flex items-center gap-1 border border-slate-700 font-mono text-[11px]"
          >
            <span>{isExpanded ? 'Collapse Log' : 'Expand Log'}</span>
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Collapsed Brief View */}
      {!isExpanded && latestTransition && (
        <div className="px-5 py-2.5 bg-slate-900 flex flex-wrap items-center justify-between gap-3 text-xs border-t border-slate-800/40">
          <div className="flex items-center gap-2 text-slate-300">
            <span className="text-amber-400 font-mono font-semibold">Latest Transition:</span>
            <span className="text-white font-medium">{latestTransition.action}</span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-400 flex items-center gap-1">
              <UserIcon className="w-3 h-3 text-slate-500" />
              {latestTransition.userName} ({latestTransition.userRole || 'Acquisitions'})
            </span>
          </div>
          <div className="flex items-center gap-2 text-slate-400 font-mono text-[11px]">
            <Clock className="w-3 h-3 text-slate-500" />
            <span>{formatDate(latestTransition.timestamp)}</span>
            <span className="text-slate-500">({getRelativeTime(latestTransition.timestamp)})</span>
          </div>
        </div>
      )}

      {/* Expanded Timeline View */}
      {isExpanded && (
        <div className="p-5 space-y-5">
          {/* Active Stage & User Context Banner */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/80 text-xs">
            <div className="space-y-0.5">
              <div className="text-[11px] font-mono text-slate-500 uppercase tracking-wider">
                Current Active Stage
              </div>
              <div className="font-semibold text-amber-400 text-sm">
                Stage {currentStage}: {STAGE_NAMES[currentStage] || 'Active'}
              </div>
              <div className="text-[11px] text-slate-400">
                Entered: {formatDate(session.stageEnteredAt?.[currentStage])} ({getRelativeTime(session.stageEnteredAt?.[currentStage])})
              </div>
            </div>

            <div className="space-y-0.5">
              <div className="text-[11px] font-mono text-slate-500 uppercase tracking-wider">
                Active Desk Operator
              </div>
              <div className="font-semibold text-white flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>{activeUserName}</span>
              </div>
              <div className="text-[11px] text-slate-400 font-mono truncate">
                {activeUserRole} · {activeUserEmail}
              </div>
            </div>

            <div className="flex items-center justify-start md:justify-end gap-2">
              <button
                onClick={() => setIsAddingNote(!isAddingNote)}
                className="px-3 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold rounded-lg transition-colors flex items-center gap-1.5 text-xs font-mono shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isAddingNote ? 'Cancel Audit Note' : 'Log Audit Note / Sign-Off'}</span>
              </button>
            </div>
          </div>

          {/* Inline Audit Note / Sign-Off Form */}
          {isAddingNote && (
            <div className="p-4 rounded-xl bg-slate-950 border border-amber-500/40 space-y-3 animate-fadeIn">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-bold text-white font-mono uppercase">
                    Record Stage {currentStage} Audit Verification & Note
                  </span>
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                  Signed as: {activeUserName} ({activeUserRole})
                </span>
              </div>

              {/* Quick Preset Tags */}
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                <span className="text-slate-400 self-center mr-1">Quick Tags:</span>
                {[
                  `✓ Verified Stage ${currentStage} data compliance`,
                  `Seller confirmed terms on Call`,
                  `Senior debt payoff verified`,
                  `LOI draft approved for Gary/Pete`,
                  `Cleared for escrow handoff`,
                ].map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleQuickTagNote(tag)}
                    className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 transition-colors"
                  >
                    {tag}
                  </button>
                ))}
              </div>

              {/* Custom Input */}
              <form onSubmit={handleSaveNote} className="flex gap-2">
                <input
                  type="text"
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder={`Enter specific underwriting note or milestone verification for Stage ${currentStage}...`}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 font-sans"
                  autoFocus
                />
                <button
                  type="submit"
                  disabled={!customNote.trim()}
                  className="px-4 py-2 bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-semibold rounded-lg text-xs font-mono transition-colors shrink-0"
                >
                  Save to Audit Trail
                </button>
              </form>
            </div>
          )}

          {/* Filter Bar */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 text-xs">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1 rounded-md font-mono text-[11px] transition-colors ${
                  filterMode === 'all'
                    ? 'bg-slate-800 text-white font-semibold border border-slate-700'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                All Lifecycle Transitions ({transitions.length})
              </button>
              <button
                onClick={() => setFilterMode('current')}
                className={`px-3 py-1 rounded-md font-mono text-[11px] transition-colors ${
                  filterMode === 'current'
                    ? 'bg-slate-800 text-amber-400 font-semibold border border-amber-500/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Stage {currentStage} Events ({transitions.filter((t) => t.toStage === currentStage || t.fromStage === currentStage).length})
              </button>
            </div>

            <span className="text-[11px] font-mono text-slate-500">
              Ordered chronological (Newest first)
            </span>
          </div>

          {/* Vertical Timeline List */}
          <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-800">
            {displayedTransitions.map((t, idx) => {
              const isCurrent = t.toStage === currentStage;
              const isAdvance = t.fromStage !== null && t.toStage > (t.fromStage || 0);
              const isNoteOnly = t.fromStage === t.toStage;

              return (
                <div key={t.id || idx} className="relative group">
                  {/* Timeline Node Dot */}
                  <div
                    className={`absolute -left-6 top-1.5 w-5 h-5 rounded-full flex items-center justify-center border-2 ${
                      isCurrent
                        ? 'bg-amber-500 border-amber-300 text-slate-950 shadow-md shadow-amber-500/20'
                        : isNoteOnly
                        ? 'bg-violet-600 border-violet-400 text-white'
                        : isAdvance
                        ? 'bg-emerald-600 border-emerald-400 text-white'
                        : 'bg-slate-800 border-slate-600 text-slate-300'
                    }`}
                  >
                    {isCurrent ? (
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-950" />
                    ) : isNoteOnly ? (
                      <FileText className="w-2.5 h-2.5" />
                    ) : (
                      <CheckCircle2 className="w-2.5 h-2.5" />
                    )}
                  </div>

                  {/* Transition Card */}
                  <div
                    className={`p-3.5 rounded-xl border transition-all ${
                      isCurrent
                        ? 'bg-slate-950 border-amber-500/30 shadow-sm'
                        : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Stage Transition Badge */}
                        <span className="text-xs font-bold font-mono text-white">
                          {t.action}
                        </span>

                        {t.fromStage !== null && t.fromStage !== t.toStage && (
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300 flex items-center gap-1">
                            <span>Stage {t.fromStage}</span>
                            <ArrowRight className="w-3 h-3 text-amber-400" />
                            <span className="text-amber-400 font-semibold">Stage {t.toStage}</span>
                          </span>
                        )}

                        {t.durationInPrevStageDays !== undefined && t.durationInPrevStageDays > 0 && (
                          <span className="text-[10px] font-mono text-slate-400">
                            (Dwell: {t.durationInPrevStageDays}d)
                          </span>
                        )}
                      </div>

                      {/* Timestamp */}
                      <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400 shrink-0">
                        <Clock className="w-3 h-3 text-slate-500" />
                        <span>{formatDate(t.timestamp)}</span>
                        <span className="text-slate-500 font-sans">· {getRelativeTime(t.timestamp)}</span>
                      </div>
                    </div>

                    {/* User Identity Row */}
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-300">
                      <div className="flex items-center gap-1.5">
                        <div className="w-5 h-5 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-[10px] font-bold text-amber-400 uppercase">
                          {t.userName?.slice(0, 2) || 'AV'}
                        </div>
                        <span className="font-semibold text-white">{t.userName}</span>
                      </div>

                      <span className="text-slate-600">/</span>

                      <span className="text-slate-400 font-mono text-[11px]">
                        {t.userRole || 'Acquisitions Specialist'}
                      </span>

                      <span className="text-slate-600">/</span>

                      <span className="text-slate-500 font-mono text-[11px] truncate max-w-[200px]">
                        {t.userId}
                      </span>
                    </div>

                    {/* Notes & Audit commentary */}
                    {t.notes && (
                      <div className="mt-2.5 p-2.5 rounded-lg bg-slate-900/90 border border-slate-800/80 text-xs text-slate-300 font-sans leading-relaxed">
                        <span className="text-[10px] font-mono uppercase text-slate-500 block mb-0.5">
                          Audit Log Notes:
                        </span>
                        {t.notes}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {displayedTransitions.length === 0 && (
              <div className="text-center py-6 text-xs text-slate-500">
                No transitions logged under the selected filter.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
