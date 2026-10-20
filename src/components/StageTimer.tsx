import React from 'react';
import { Clock, AlertTriangle, CheckCircle2, Plus, Minus } from 'lucide-react';
import { STANDARD_STAGE_CYCLE_DAYS } from '../services/dealStore';

interface StageTimerProps {
  stage: number;
  stageName: string;
  durationDays: number;
  onUpdateDuration?: (newDays: number) => void;
}

export const StageTimer: React.FC<StageTimerProps> = ({
  stage,
  stageName,
  durationDays,
  onUpdateDuration,
}) => {
  const standardCycle = STANDARD_STAGE_CYCLE_DAYS[stage] || 2;
  const isExceeded = durationDays > standardCycle;
  const isApproaching = durationDays === standardCycle;

  return (
    <div
      className={`px-3.5 py-2 rounded-xl border transition-all text-xs flex flex-wrap items-center justify-between gap-3 ${
        isExceeded
          ? 'bg-rose-950/30 border-rose-600/60 text-rose-200'
          : isApproaching
          ? 'bg-amber-950/20 border-amber-600/40 text-amber-200'
          : 'bg-slate-900/80 border-slate-800 text-slate-300'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <div
          className={`p-1.5 rounded-lg ${
            isExceeded
              ? 'bg-rose-500/20 text-rose-400'
              : isApproaching
              ? 'bg-amber-500/20 text-amber-400'
              : 'bg-slate-800 text-emerald-400'
          }`}
        >
          {isExceeded ? (
            <AlertTriangle className="w-3.5 h-3.5 animate-pulse" />
          ) : isApproaching ? (
            <Clock className="w-3.5 h-3.5" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5" />
          )}
        </div>

        <div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-white">Stage {stage} Cycle Timer:</span>
            <span className="font-mono font-bold text-amber-300">
              {durationDays} {durationDays === 1 ? 'day' : 'days'}
            </span>
            <span className="text-[11px] text-slate-400 font-mono">
              (Standard SLA: {standardCycle}d)
            </span>
          </div>

          <div className="text-[11px] text-slate-400">
            {isExceeded ? (
              <span className="text-rose-400 font-medium flex items-center gap-1">
                <span>⚠️ SLA Exceeded by {durationDays - standardCycle}d — Accelerate outreach to maintain transaction velocity.</span>
              </span>
            ) : isApproaching ? (
              <span className="text-amber-400">
                Approaching cycle limit ({standardCycle}d target).
              </span>
            ) : (
              <span className="text-emerald-400">
                Velocity on track · Within standard SLA cycle.
              </span>
            )}
          </div>
        </div>
      </div>

      {onUpdateDuration && (
        <div className="flex items-center gap-1.5 font-mono text-[11px] bg-slate-950/60 px-2 py-1 rounded-lg border border-slate-800/80">
          <span className="text-slate-400 text-[10px] uppercase mr-1">Adjust:</span>
          <button
            onClick={() => onUpdateDuration(Math.max(0, durationDays - 1))}
            title="Decrease 1 day"
            className="w-5 h-5 flex items-center justify-center rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
          >
            <Minus className="w-3 h-3" />
          </button>
          <span className="w-6 text-center text-white font-bold">{durationDays}d</span>
          <button
            onClick={() => onUpdateDuration(durationDays + 1)}
            title="Increase 1 day"
            className="w-5 h-5 flex items-center justify-center rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
};
