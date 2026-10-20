import React, { useState } from 'react';
import { PipelineRecord } from '../types/deal';
import { saveRecordToGoogleSheet } from '../services/workspaceService';
import { FileSpreadsheet, Download, Copy, Check, ArrowRight, ExternalLink, RefreshCw } from 'lucide-react';
import { User } from 'firebase/auth';

interface Stage3RecordProps {
  record: PipelineRecord;
  currentUser: User | null;
  onUpdateRecord: (record: PipelineRecord) => void;
  onProceedToNext: () => void;
}

export const Stage3Record: React.FC<Stage3RecordProps> = ({
  record,
  currentUser,
  onUpdateRecord,
  onProceedToNext,
}) => {
  const [isSyncing, setIsSyncing] = useState(false);
  const [sheetUrl, setSheetUrl] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const [hasCopied, setHasCopied] = useState(false);

  const handleSyncToSheets = async () => {
    setIsSyncing(true);
    setSyncStatus(null);
    try {
      const res = await saveRecordToGoogleSheet(record);
      setSheetUrl(res.url);
      setSyncStatus(`Successfully queued row in Google Sheet!`);
    } catch (err: any) {
      setSyncStatus(`Sync error: ${err?.message || 'Could not save to Google Sheet. Check Google Workspace connection.'}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleCopyTsv = () => {
    const headers = [
      'Lead ID', 'Date Queued', 'Address', 'Market State', 'Lead Channel',
      'Contact Role', 'Contact Name', 'Phone', 'Email', 'Asking Price',
      'Est. Value', 'Est. Debt Payoff', 'Equity %', 'DOM', 'Matrix Score',
      'Tier', 'Pipeline Stage', 'Callback', 'Notes'
    ].join('\t');

    const row = [
      record.leadId, record.dateQueued, record.address, record.marketState, record.leadChannel,
      record.contactRole, record.contactName, record.phone, record.email, record.askingPrice,
      record.estValue, record.estDebtPayoff ?? 'unknown', record.equityPercent, record.dom, record.matrixScore,
      record.tier, record.pipelineStage, record.callback, record.notes
    ].join('\t');

    navigator.clipboard.writeText(`${headers}\n${row}`);
    setHasCopied(true);
    setTimeout(() => setHasCopied(false), 2000);
  };

  const handleDownloadCsv = () => {
    const headers = [
      'Lead ID', 'Date Queued', 'Address', 'Market State', 'Lead Channel',
      'Contact Role', 'Contact Name', 'Phone', 'Email', 'Asking Price',
      'Est. Value', 'Est. Debt Payoff', 'Equity %', 'DOM', 'Matrix Score',
      'Tier', 'Pipeline Stage', 'Callback', 'Notes'
    ];

    const values = [
      record.leadId, record.dateQueued, `"${record.address}"`, record.marketState, `"${record.leadChannel}"`,
      record.contactRole, `"${record.contactName}"`, `"${record.phone}"`, record.email, record.askingPrice,
      record.estValue, record.estDebtPayoff ?? 'unknown', `"${record.equityPercent}"`, record.dom, record.matrixScore,
      record.tier, record.pipelineStage, `"${record.callback}"`, `"${record.notes.replace(/"/g, '""')}"`
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), values.join(',')].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${record.leadId}_pipeline_record.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Stage Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-amber-400">
            Stage 3 of 11 · Pipeline Record Generation
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white mt-1">
            Standardized Pipeline Row
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Generates the exact standardized pipeline row for WeThree. Save directly to your central Google Sheet or export as CSV for integration.
          </p>
        </div>

        <button
          onClick={onProceedToNext}
          className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs rounded-lg transition-colors flex items-center gap-2 self-start sm:self-auto shrink-0 shadow-sm"
        >
          <span>Proceed to Stage 4: Contact Routing</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-900 border border-slate-800 rounded-xl">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <span className="font-mono text-amber-400 font-bold">{record.leadId}</span>
          <span>·</span>
          <span>Queued: {record.dateQueued}</span>
          <span>·</span>
          <span className="text-emerald-400 font-semibold">{record.tier}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopyTsv}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 border border-slate-700"
          >
            {hasCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{hasCopied ? 'Copied TSV' : 'Copy Row'}</span>
          </button>

          <button
            onClick={handleDownloadCsv}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 border border-slate-700"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download CSV</span>
          </button>

          <button
            onClick={handleSyncToSheets}
            disabled={isSyncing || !currentUser}
            title={!currentUser ? 'Connect Google Workspace in top right first' : ''}
            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 shadow-sm"
          >
            {isSyncing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <FileSpreadsheet className="w-3.5 h-3.5" />}
            <span>{isSyncing ? 'Syncing...' : 'Save to Google Sheet'}</span>
          </button>
        </div>
      </div>

      {syncStatus && (
        <div className="p-3 bg-slate-900/90 border border-slate-800 rounded-lg text-xs flex items-center justify-between text-slate-200">
          <span>{syncStatus}</span>
          {sheetUrl && (
            <a
              href={sheetUrl}
              target="_blank"
              rel="noreferrer"
              className="text-emerald-400 hover:underline flex items-center gap-1 font-medium ml-4 shrink-0"
            >
              <span>Open Google Sheet</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      )}

      {/* Standardized 19-Column Data Grid */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-800/40 border-b border-slate-800 flex items-center justify-between">
          <span className="text-xs font-semibold text-white">Pipeline Master Schema (19 Columns)</span>
          <span className="text-[11px] font-mono text-slate-400">Google Sheets Sync Blueprint</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 font-mono text-[10px] uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3 whitespace-nowrap">Lead ID</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Date Queued</th>
                <th className="py-2.5 px-3 whitespace-nowrap min-w-[200px]">Address</th>
                <th className="py-2.5 px-3 whitespace-nowrap">State</th>
                <th className="py-2.5 px-3 whitespace-nowrap min-w-[140px]">Lead Channel</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Role</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Contact Name</th>
                <th className="py-2.5 px-3 whitespace-nowrap font-mono">Phone</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Email</th>
                <th className="py-2.5 px-3 whitespace-nowrap text-right font-mono">Asking Price</th>
                <th className="py-2.5 px-3 whitespace-nowrap text-right font-mono">Est. Value</th>
                <th className="py-2.5 px-3 whitespace-nowrap text-right font-mono">Est. Debt</th>
                <th className="py-2.5 px-3 whitespace-nowrap text-right font-mono">Equity %</th>
                <th className="py-2.5 px-3 whitespace-nowrap text-right font-mono">DOM</th>
                <th className="py-2.5 px-3 whitespace-nowrap text-center font-mono">Score</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Tier</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Stage</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Callback</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-200">
              <tr className="hover:bg-slate-800/30">
                <td className="py-3 px-3 font-mono font-bold text-amber-400">{record.leadId}</td>
                <td className="py-3 px-3 font-mono text-slate-400">{record.dateQueued}</td>
                <td className="py-3 px-3 font-medium text-white">{record.address}</td>
                <td className="py-3 px-3 font-mono text-slate-300">{record.marketState}</td>
                <td className="py-3 px-3 text-slate-300">{record.leadChannel}</td>
                <td className="py-3 px-3 text-slate-300">{record.contactRole}</td>
                <td className="py-3 px-3 text-slate-200">{record.contactName}</td>
                <td className="py-3 px-3 font-mono text-slate-300">{record.phone}</td>
                <td className="py-3 px-3 text-slate-400">{record.email}</td>
                <td className="py-3 px-3 text-right font-mono font-semibold">${record.askingPrice.toLocaleString()}</td>
                <td className="py-3 px-3 text-right font-mono">${record.estValue.toLocaleString()}</td>
                <td className="py-3 px-3 text-right font-mono text-slate-400">
                  {record.estDebtPayoff !== null ? `$${record.estDebtPayoff.toLocaleString()}` : 'unknown'}
                </td>
                <td className="py-3 px-3 text-right font-mono font-semibold text-emerald-400">{record.equityPercent}</td>
                <td className="py-3 px-3 text-right font-mono text-slate-300">{record.dom}</td>
                <td className="py-3 px-3 text-center font-mono font-bold text-amber-400">{record.matrixScore}/10</td>
                <td className="py-3 px-3 font-semibold text-emerald-400">{record.tier}</td>
                <td className="py-3 px-3 text-slate-300">{record.pipelineStage}</td>
                <td className="py-3 px-3 text-amber-300 font-mono">{record.callback}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Row Notes Editor */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
        <label className="text-xs font-medium text-slate-300 block">
          Pipeline Row Notes & Underwriting Log
        </label>
        <textarea
          rows={2}
          value={record.notes}
          onChange={(e) => onUpdateRecord({ ...record, notes: e.target.value })}
          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-violet-500"
        />
      </div>
    </div>
  );
};
