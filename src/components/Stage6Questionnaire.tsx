import React, { useState } from 'react';
import { QuestionnaireAnswer, PropertyListing } from '../types/deal';
import { QUESTIONNAIRE_STEPS } from '../data/callScripts';
import { createGoogleFormQuestionnaire } from '../services/workspaceService';
import { User } from 'firebase/auth';
import { ChevronLeft, ChevronRight, FileSpreadsheet, ExternalLink, ArrowRight, CheckCircle2, HelpCircle } from 'lucide-react';

interface Stage6QuestionnaireProps {
  listing: PropertyListing;
  questionnaire: QuestionnaireAnswer[];
  currentUser: User | null;
  onUpdateAnswer: (questionId: string, answer: string) => void;
  onProceedToNext: () => void;
}

export const Stage6Questionnaire: React.FC<Stage6QuestionnaireProps> = ({
  listing,
  questionnaire,
  currentUser,
  onUpdateAnswer,
  onProceedToNext,
}) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [formLinks, setFormLinks] = useState<{ formUrl: string; responderUrl: string } | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const step = QUESTIONNAIRE_STEPS[currentStepIndex];
  const totalSteps = QUESTIONNAIRE_STEPS.length;
  const currentAnswer = questionnaire.find((q) => q.questionId === step.id)?.answer || '';

  const handleExportToGoogleForm = async () => {
    setIsExporting(true);
    setExportError(null);
    try {
      const res = await createGoogleFormQuestionnaire(listing.address, questionnaire);
      setFormLinks({ formUrl: res.formUrl, responderUrl: res.responderUrl });
    } catch (err: any) {
      setExportError(err?.message || 'Could not export Google Form. Connect Workspace first.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Stage Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-amber-400">
            Stage 6 of 11 · Seller & Agent Questionnaire (1 Question per Screen)
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white mt-1">
            Seller Creative Finance Questionnaire
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Structured 8-step interview flow starting with Underlying Debt. Includes plain-English explainers for listing agents to understand why seller carry protects their client.
          </p>
        </div>

        <button
          onClick={onProceedToNext}
          className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs rounded-lg transition-colors flex items-center gap-2 self-start sm:self-auto shrink-0 shadow-sm"
        >
          <span>Proceed to Stage 7: The Stack</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Google Form Export Control */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-900 border border-slate-800 rounded-xl">
        <div className="text-xs text-slate-300">
          <span className="font-semibold text-white">Google Form Output:</span>
          <span className="text-slate-400 ml-1.5">
            Turn this questionnaire directly into a Google Form to share with out-of-town owners or listing brokers.
          </span>
        </div>

        <button
          onClick={handleExportToGoogleForm}
          disabled={isExporting || !currentUser}
          title={!currentUser ? 'Connect Google Workspace first' : ''}
          className="px-3.5 py-1.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 shrink-0"
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>{isExporting ? 'Generating Form...' : 'Export to Google Form'}</span>
        </button>
      </div>

      {formLinks && (
        <div className="p-3.5 bg-emerald-950/30 border border-emerald-600/40 rounded-xl text-xs flex flex-wrap items-center justify-between gap-3 text-emerald-200">
          <span>Google Form generated successfully for {listing.address}!</span>
          <div className="flex gap-4">
            <a
              href={formLinks.responderUrl}
              target="_blank"
              rel="noreferrer"
              className="text-emerald-400 hover:underline flex items-center gap-1 font-medium"
            >
              <span>Public Form Link</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href={formLinks.formUrl}
              target="_blank"
              rel="noreferrer"
              className="text-emerald-400 hover:underline flex items-center gap-1 font-medium"
            >
              <span>Edit Form in Google</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      )}

      {exportError && (
        <div className="p-3 bg-rose-950/20 border border-rose-800/40 text-rose-300 text-xs rounded-lg">
          {exportError}
        </div>
      )}

      {/* ONE QUESTION PER SCREEN CAROUSEL */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
        {/* Step Progress Dots */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <span className="text-xs font-mono text-amber-400 uppercase tracking-wider">
            Question {currentStepIndex + 1} of {totalSteps}
          </span>
          <div className="flex gap-1.5">
            {QUESTIONNAIRE_STEPS.map((s, idx) => (
              <button
                key={s.id}
                onClick={() => setCurrentStepIndex(idx)}
                className={`w-6 h-1.5 rounded-full transition-colors ${
                  idx === currentStepIndex
                    ? 'bg-amber-400'
                    : idx < currentStepIndex
                    ? 'bg-emerald-500'
                    : 'bg-slate-800'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Current Question */}
        <div className="space-y-4 max-w-3xl">
          <div className="text-xs font-mono text-slate-500">{step.title}</div>
          <h2 className="text-xl sm:text-2xl font-semibold text-white leading-snug">
            {step.question}
          </h2>

          {/* Plain-English Explainer for Agent */}
          <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl flex items-start gap-2.5 text-xs text-slate-300">
            <HelpCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-amber-400 block mb-0.5">
                Plain-English Explainer for the Listing Agent / Owner:
              </span>
              <p className="text-slate-400 leading-relaxed">{step.explainerForAgent}</p>
            </div>
          </div>

          {/* Response Input */}
          <div className="pt-2">
            {step.inputType === 'choice' && step.choices ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {step.choices.map((choice) => (
                  <button
                    key={choice}
                    onClick={() => onUpdateAnswer(step.id, choice)}
                    className={`p-3 rounded-lg border text-left text-xs font-medium transition-all ${
                      currentAnswer === choice
                        ? 'bg-amber-400/10 border-amber-400 text-amber-300'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {choice}
                  </button>
                ))}
              </div>
            ) : (
              <input
                type="text"
                value={currentAnswer}
                onChange={(e) => onUpdateAnswer(step.id, e.target.value)}
                placeholder={step.placeholder}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 font-mono"
              />
            )}
          </div>
        </div>

        {/* Carousel Pagination Buttons */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-800">
          <button
            onClick={() => setCurrentStepIndex((prev) => Math.max(0, prev - 1))}
            disabled={currentStepIndex === 0}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous Question</span>
          </button>

          {currentStepIndex < totalSteps - 1 ? (
            <button
              onClick={() => setCurrentStepIndex((prev) => Math.min(totalSteps - 1, prev + 1))}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5"
            >
              <span>Next Question</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={onProceedToNext}
              className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5"
            >
              <span>All 8 Completed · Build The Stack</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Answer Summary Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
        <h2 className="text-xs font-semibold text-white uppercase tracking-wider font-mono">
          Questionnaire Summary Ledger
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {questionnaire.map((item, idx) => (
            <div key={item.questionId} className="p-3 bg-slate-950 rounded-lg border border-slate-800/80">
              <span className="text-[11px] text-slate-400 block">
                {idx + 1}. {item.question}
              </span>
              <span className="font-mono text-white mt-1 block font-medium">
                {item.answer || <span className="text-slate-600 italic">Not answered yet</span>}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
