import React, { useState } from 'react';
import { FullDealSession, StageTransitionLog } from '../types/deal';
import { STAGE_NAMES } from '../services/dealStore';
import { User } from 'firebase/auth';
import {
  History,
  X,
  Plus,
  ShieldCheck,
  Clock,
  User as UserIcon,
  Copy,
  Check,
  Download,
  Filter,
  ArrowRight,
} from 'lucide-react';

interface StageAuditDrawerProps {
  session: FullDealSession;
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  onAddAuditEntry: (note: string, stageNum?: number) => void;
}

export const StageAuditDrawer: React.FC<StageAuditDrawerProps> = ({
  session,
  isOpen,
  onClose,
  currentUser,
  onAddAuditEntry,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'current'>('all');
  const [newNote, setNewNote] = useState('');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const transitions = session.stageTransitions || [];
  const currentStage = session.currentStage;

  const displayedTransitions =
    filterMode === 'current'
      ? transitions.filter((t) => t.toStage === currentStage || t.fromStage === currentStage)
      : transitions;

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    onAddAuditEntry(newNote.trim(), currentStage);
    setNewNote('');
  };

  const handleCopyLogs = () => {
    const jsonStr = JSON.stringify(transitions, null, 2);
    navigator.clipboard.writeText(jsonStr);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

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

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity"
      />

      {/* Slide-Over Drawer */}
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-slate-950 border-l border-slate-800 shadow-2xl flex flex-col">
          {/* Header */}
          <div className="p-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
                <History className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <span>Lifecycle Audit Trail</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-400 border border-sky-500/30">
                    {transitions.length} Events
                  </span>
                </h2>
                <p className="text-[11px] text-slate-400 font-mono truncate max-w-[240px]">
                  {session.listing.address}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={handleCopyLogs}
                title="Copy full audit history JSON"
                className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
              <button
                onClick={onClose}
                className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="px-4 py-2 bg-slate-900/60 border-b border-slate-800/80 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-500" />
              <button
                onClick={() => setFilterMode('all')}
                className={`px-2 py-0.5 rounded font-mono text-[11px] transition-colors ${
                  filterMode === 'all'
                    ? 'bg-sky-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                All Stages ({transitions.length})
              </button>
              <button
                onClick={() => setFilterMode('current')}
                className={`px-2 py-0.5 rounded font-mono text-[11px] transition-colors ${
                  filterMode === 'current'
                    ? 'bg-sky-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Stage {currentStage} Only
              </button>
            </div>

            <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              <span>Immutable Log</span>
            </span>
          </div>

          {/* Transitions Feed */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {displayedTransitions.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 font-mono">
                No transition records recorded for this filter.
              </div>
            ) : (
              displayedTransitions.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="p-3 bg-slate-900/80 border border-slate-800 rounded-lg space-y-2 hover:border-slate-700 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-white leading-snug">
                      {item.action}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500 whitespace-nowrap">
                      {getRelativeTime(item.timestamp)}
                    </span>
                  </div>

                  {item.notes && (
                    <p className="text-[11px] text-slate-300 font-mono bg-slate-950/80 p-2 rounded border border-slate-850 leading-relaxed">
                      {item.notes}
                    </p>
                  )}

                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 pt-1 border-t border-slate-850">
                    <div className="flex items-center gap-1.5 text-slate-300">
                      <UserIcon className="w-3 h-3 text-sky-400" />
                      <span>{item.userName}</span>
                      <span className="text-slate-600">·</span>
                      <span className="text-slate-400">{item.userRole || 'Desk Officer'}</span>
                    </div>

                    <span className="text-slate-500">{formatDate(item.timestamp)}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Quick Note Input Form */}
          <div className="p-4 bg-slate-900 border-t border-slate-800">
            <form onSubmit={handleAddNote} className="space-y-2">
              <label className="text-[11px] font-mono text-slate-400 flex items-center justify-between">
                <span>Append Verified Audit Note:</span>
                <span className="text-sky-400 font-bold">Stage {currentStage}</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Record underwriting note or verbal seller update..."
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-400 font-mono"
                />
                <button
                  type="submit"
                  disabled={!newNote.trim()}
                  className="px-3 py-1.5 bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-bold text-xs rounded-md transition-colors flex items-center gap-1 font-mono shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Log</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
