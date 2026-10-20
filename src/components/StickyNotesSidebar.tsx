import React, { useState } from 'react';
import { StickyNote } from '../types/deal';
import {
  StickyNote as NoteIcon,
  X,
  Plus,
  Pin,
  Trash2,
  ChevronRight,
  Sparkles,
  Check,
  Copy,
} from 'lucide-react';

interface StickyNotesSidebarProps {
  notes: StickyNote[];
  dealAddress: string;
  isOpen: boolean;
  onToggleOpen: () => void;
  onAddNote: (text: string, color: StickyNote['color']) => void;
  onDeleteNote: (id: string) => void;
  onTogglePin: (id: string) => void;
}

const COLOR_MAP: Record<StickyNote['color'], { bg: string; border: string; text: string; dot: string }> = {
  amber: {
    bg: 'bg-amber-950/30',
    border: 'border-amber-500/40',
    text: 'text-amber-200',
    dot: 'bg-amber-400',
  },
  emerald: {
    bg: 'bg-emerald-950/30',
    border: 'border-emerald-500/40',
    text: 'text-emerald-200',
    dot: 'bg-emerald-400',
  },
  sky: {
    bg: 'bg-sky-950/30',
    border: 'border-sky-500/40',
    text: 'text-sky-200',
    dot: 'bg-sky-400',
  },
  rose: {
    bg: 'bg-rose-950/30',
    border: 'border-rose-500/40',
    text: 'text-rose-200',
    dot: 'bg-rose-400',
  },
  violet: {
    bg: 'bg-violet-950/30',
    border: 'border-violet-500/40',
    text: 'text-violet-200',
    dot: 'bg-violet-400',
  },
};

const QUICK_PROMPTS = [
  'Verify underlying debt balance on Call 1',
  'Anchor to $400k precedent deal on Call 2',
  'Check Taney / county assessor tax records',
  'Agent commission 100% on HUD-1 day one',
  'Schedule escrow earnest money wire',
];

export const StickyNotesSidebar: React.FC<StickyNotesSidebarProps> = ({
  notes,
  dealAddress,
  isOpen,
  onToggleOpen,
  onAddNote,
  onDeleteNote,
  onTogglePin,
}) => {
  const [newText, setNewText] = useState('');
  const [selectedColor, setSelectedColor] = useState<StickyNote['color']>('amber');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newText.trim()) return;
    onAddNote(newText, selectedColor);
    setNewText('');
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const sortedNotes = [...notes].sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return 0;
  });

  return (
    <>
      {/* Backdrop overlay when open */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 z-40 backdrop-blur-xs transition-opacity"
          onClick={onToggleOpen}
        />
      )}

      {/* Drawer Overlay / Sidebar */}
      <aside
        className={`fixed top-0 right-0 h-full w-84 sm:w-96 bg-slate-950/95 border-l border-slate-800 shadow-2xl z-50 backdrop-blur-xl flex flex-col transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Drawer Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-400/10 text-amber-400 border border-amber-400/20">
              <NoteIcon className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold text-white uppercase font-mono tracking-wider">
                  Active Deal Sticky Notes
                </h3>
                <span className="px-1.5 py-0.2 bg-slate-800 text-slate-300 text-[10px] font-mono rounded">
                  {notes.length}
                </span>
              </div>
              <p className="text-[11px] text-amber-400 font-mono truncate max-w-[200px]" title={dealAddress}>
                {dealAddress}
              </p>
            </div>
          </div>

          <button
            onClick={onToggleOpen}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            title="Close Sidebar"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Input Box for New Note */}
        <div className="p-4 border-b border-slate-800/80 bg-slate-900/30 space-y-3">
          <form onSubmit={handleSubmit} className="space-y-2.5">
            <textarea
              rows={3}
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              placeholder="Jot quick thoughts, debts, objections, callback reminders..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 resize-none font-sans"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  handleSubmit();
                }
              }}
            />

            <div className="flex items-center justify-between gap-2">
              {/* Color Selector */}
              <div className="flex items-center gap-1.5">
                {(['amber', 'emerald', 'sky', 'rose', 'violet'] as StickyNote['color'][]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    className={`w-4 h-4 rounded-full transition-transform ${
                      COLOR_MAP[c].dot
                    } ${selectedColor === c ? 'scale-125 ring-2 ring-white ring-offset-1 ring-offset-slate-950' : 'opacity-60 hover:opacity-100'}`}
                    title={`${c} note tag`}
                  />
                ))}
              </div>

              <button
                type="submit"
                disabled={!newText.trim()}
                className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-semibold text-xs rounded-lg transition-colors flex items-center gap-1.5 shrink-0 shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Save Note</span>
              </button>
            </div>
          </form>

          {/* Quick Prompt Chips */}
          <div className="space-y-1.5 pt-1">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-400" />
              <span>Quick Thought Prompts:</span>
            </span>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((prompt, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onAddNote(prompt, selectedColor)}
                  className="text-[10px] px-2 py-0.5 rounded-md bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 transition-colors text-left"
                >
                  + {prompt}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Notes List (Scrollable) */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {sortedNotes.length === 0 ? (
            <div className="text-center py-12 px-4 space-y-2">
              <NoteIcon className="w-8 h-8 text-slate-700 mx-auto" />
              <div className="text-xs font-medium text-slate-400">No notes saved for this deal yet</div>
              <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
                Capture seller nuances, debt discoveries, or callback strategies. Notes remain persistent across stage navigation.
              </p>
            </div>
          ) : (
            sortedNotes.map((note) => {
              const style = COLOR_MAP[note.color] || COLOR_MAP.amber;
              const isCopied = copiedId === note.id;

              return (
                <div
                  key={note.id}
                  className={`p-3 rounded-xl border transition-all text-xs space-y-2 relative group ${style.bg} ${style.border}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${style.dot}`} />
                      <span className="text-[10px] font-mono text-slate-400">{note.createdAt}</span>
                    </div>

                    <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => handleCopy(note.id, note.text)}
                        title="Copy note text"
                        className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-900 transition-colors"
                      >
                        {isCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      </button>

                      <button
                        onClick={() => onTogglePin(note.id)}
                        title={note.isPinned ? 'Unpin note' : 'Pin note to top'}
                        className={`p-1 rounded transition-colors ${
                          note.isPinned ? 'text-amber-400 bg-amber-400/20' : 'text-slate-400 hover:text-amber-400 hover:bg-slate-900'
                        }`}
                      >
                        <Pin className="w-3 h-3" />
                      </button>

                      <button
                        onClick={() => onDeleteNote(note.id)}
                        title="Delete note"
                        className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-slate-900 transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <p className={`whitespace-pre-wrap leading-relaxed ${style.text}`}>
                    {note.text}
                  </p>
                </div>
              );
            })
          )}
        </div>

        {/* Drawer Footer */}
        <div className="p-3 border-t border-slate-800 bg-slate-900/60 text-[11px] font-mono text-slate-400 flex items-center justify-between">
          <span>Synced locally & per active session</span>
          <button
            onClick={onToggleOpen}
            className="text-amber-400 hover:underline"
          >
            Hide Sidebar
          </button>
        </div>
      </aside>
    </>
  );
};
