import React, { useRef, useState } from 'react';
import { Loader2, Upload, X } from 'lucide-react';
import type { PortfolioInputEntry } from '../types/macro';

interface UploadPortfolioModalProps {
  isOpen: boolean;
  isProcessing: boolean;
  statusMessage: string;
  error: string | null;
  onClose: () => void;
  onSubmitEntries: (portfolioName: string, entries: PortfolioInputEntry[]) => Promise<void>;
}

const EXAMPLE_CSV = `Ticker,Type,Market Value
NVDA,Stock,18000
MSFT,Stock,14000
AAPL,Stock,10000
JPM,Stock,9000
XOM,Stock,7000
UNH,Stock,6000
VFIAX,Mutual Fund,18000
FBGRX,Mutual Fund,12000`;

export const UploadPortfolioModal: React.FC<UploadPortfolioModalProps> = ({
  isOpen,
  isProcessing,
  statusMessage,
  error,
  onClose,
  onSubmitEntries,
}) => {
  const [portfolioName, setPortfolioName] = useState('My Macro Portfolio');
  const [csvText, setCsvText] = useState(EXAMPLE_CSV);
  const [parsedEntries, setParsedEntries] = useState<PortfolioInputEntry[] | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parsing, setParsing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const parseFromText = async (text: string) => {
    setParsing(true);
    setParseError(null);
    try {
      const res = await fetch('/api/portfolio/parse-csv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csvText: text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to parse CSV');
      setParsedEntries(data.entries);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Unable to parse CSV.');
    } finally {
      setParsing(false);
    }
  };

  const handleFileChange = async (file: File) => {
    setParsing(true);
    setParseError(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/portfolio/parse-csv', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to parse uploaded CSV');
      setParsedEntries(data.entries);
      const text = await file.text();
      setCsvText(text.slice(0, 12000));
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Unable to parse uploaded CSV.');
    } finally {
      setParsing(false);
    }
  };

  const handleDownloadSample = () => {
    const blob = new Blob([EXAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'macroblocks_sample_portfolio.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleApply = async () => {
    if (!parsedEntries || parsedEntries.length === 0) {
      await parseFromText(csvText);
      return;
    }
    await onSubmitEntries(portfolioName.trim() || 'Uploaded Portfolio', parsedEntries);
  };

  const fundCount = (parsedEntries || []).filter((e) => e.type === 'Mutual Fund').length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-[1px]"
      onClick={!isProcessing ? onClose : undefined}
      role="dialog"
      aria-modal="true"
      aria-label="Upload or paste portfolio CSV"
    >
      <div
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Upload or Paste Portfolio</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Accepts Broker / Mutual Fund CSVs with Ticker or Scheme Name, Type (Stock or Mutual Fund), and Market Value or Weight %.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto thin-scroll space-y-5 flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pf-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                Portfolio Name
              </label>
              <input
                id="pf-name"
                type="text"
                value={portfolioName}
                onChange={(e) => setPortfolioName(e.target.value)}
                maxLength={100}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>

            <div className="flex items-end gap-2">
              <input
                ref={fileRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    handleFileChange(file);
                    e.target.value = '';
                  }
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={isProcessing || parsing}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-[#f8f9fb] border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload CSV File
              </button>
              <button
                type="button"
                onClick={handleDownloadSample}
                className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Template CSV
              </button>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="csv-paste" className="text-xs font-medium text-slate-700">
                Paste CSV Rows
              </label>
              <button
                type="button"
                onClick={() => parseFromText(csvText)}
                disabled={parsing || isProcessing}
                className="text-xs font-medium text-slate-900 underline decoration-slate-300 underline-offset-2 hover:decoration-slate-900 cursor-pointer"
              >
                {parsing ? 'Parsing...' : 'Preview Parsed Rows'}
              </button>
            </div>
            <textarea
              id="csv-paste"
              value={csvText}
              onChange={(e) => {
                setCsvText(e.target.value);
                setParsedEntries(null);
              }}
              rows={7}
              spellCheck={false}
              className="w-full p-3 text-xs font-mono border border-slate-300 rounded-lg bg-[#f8f9fb] focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
            />
          </div>

          {(parseError || error) && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800">
              {parseError || error}
            </div>
          )}

          {parsedEntries && parsedEntries.length > 0 && (
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-3 py-2 bg-[#f8f9fb] border-b border-slate-200 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800">
                  {parsedEntries.length} rows ready
                </span>
                <span className="text-slate-500">
                  {fundCount} mutual fund{fundCount === 1 ? '' : 's'} will unpack via Google Search grounding
                </span>
              </div>
              <div className="max-h-48 overflow-y-auto thin-scroll">
                <table className="w-full text-xs">
                  <thead className="bg-white border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="text-left px-3 py-2 font-medium">Ticker / Scheme</th>
                      <th className="text-left px-3 py-2 font-medium">Type</th>
                      <th className="text-right px-3 py-2 font-medium">Value / Weight</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsedEntries.map((row) => (
                      <tr key={row.id} className="border-b border-slate-100 last:border-b-0">
                        <td className="px-3 py-1.5 font-mono font-medium text-slate-900">{row.ticker}</td>
                        <td className="px-3 py-1.5 text-slate-600">{row.type}</td>
                        <td className="px-3 py-1.5 text-right font-mono tabular-nums text-slate-800">
                          {row.inputMode === 'weight'
                            ? `${row.value.toFixed(2)}%`
                            : `$${row.value.toLocaleString()}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {isProcessing && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-2.5 text-xs text-slate-700">
              <Loader2 className="w-4 h-4 animate-spin shrink-0 text-slate-900" />
              <span>{statusMessage || 'Unpacking mutual fund holdings and researching companies...'}</span>
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-[#f8f9fb] border-t border-slate-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="px-4 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={isProcessing || parsing}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {isProcessing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {parsedEntries ? 'Unpack & Analyze Portfolio' : 'Parse & Preview Rows'}
          </button>
        </div>
      </div>
    </div>
  );
};
