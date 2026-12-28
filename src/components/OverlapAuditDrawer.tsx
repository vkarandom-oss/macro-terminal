import React from 'react';
import { ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import type { FundBreakdown, LookThroughHolding } from '../types/macro';
import { sanitizeExternalUrl } from '../lib/analytics';

interface OverlapAuditDrawerProps {
  lookThrough: LookThroughHolding[];
  fundBreakdowns: FundBreakdown[];
  refreshingFund: string | null;
  onRefreshFund: (fundTicker: string, fundName: string) => void;
  onSelectTicker: (ticker: string) => void;
}

export const OverlapAuditDrawer: React.FC<OverlapAuditDrawerProps> = ({
  lookThrough,
  fundBreakdowns,
  refreshingFund,
  onRefreshFund,
  onSelectTicker,
}) => {
  const totalWeight = lookThrough.reduce((s, h) => s + h.totalWeightPct, 0);
  const overlappingCount = lookThrough.filter(
    (h) => h.directWeightPct > 0.05 && h.indirectWeightPct > 0.05
  ).length;
  const totalIndirectShare = lookThrough.reduce((s, h) => s + h.indirectWeightPct, 0);

  return (
    <div className="space-y-6">
      {/* Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white border border-slate-200 rounded-xl p-5">
        <div>
          <div className="text-xs text-slate-500">Normalized Total Equity</div>
          <div className="mt-1 text-2xl font-mono font-semibold text-slate-900 tabular-nums">
            {totalWeight.toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {lookThrough.length} unique look-through companies
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Mutual Fund Look-Through Share</div>
          <div className="mt-1 text-2xl font-mono font-semibold text-slate-900 tabular-nums">
            {totalIndirectShare.toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Across {fundBreakdowns.length} mutual fund{fundBreakdowns.length === 1 ? '' : 's'}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Overlapping Direct + Indirect Stocks</div>
          <div className="mt-1 text-2xl font-mono font-semibold text-slate-900 tabular-nums">
            {overlappingCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Held both directly and inside funds
          </div>
        </div>
      </div>

      {/* Combined Look-Through Audit Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Combined Direct + Indirect Weight Audit
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Proves how direct stock allocations merge with underlying mutual fund disclosures to sum to 100.0%.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto thin-scroll">
          <table className="w-full text-xs">
            <thead className="bg-[#f8f9fb] border-b border-slate-200 text-slate-500">
              <tr>
                <th className="text-left px-5 py-2.5 font-medium">Company</th>
                <th className="text-left px-4 py-2.5 font-medium">Sector</th>
                <th className="text-right px-4 py-2.5 font-medium">Direct %</th>
                <th className="text-right px-4 py-2.5 font-medium">Via Funds %</th>
                <th className="text-left px-4 py-2.5 font-medium">Fund Breakdown</th>
                <th className="text-right px-5 py-2.5 font-medium">Total Look-Through</th>
              </tr>
            </thead>
            <tbody>
              {lookThrough.map((h) => {
                const isOverlap = h.directWeightPct > 0.05 && h.indirectWeightPct > 0.05;
                return (
                  <tr
                    key={h.ticker}
                    className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="px-5 py-2.5">
                      <button
                        type="button"
                        onClick={() => onSelectTicker(h.ticker)}
                        className="flex items-baseline gap-2 text-left hover:underline cursor-pointer"
                      >
                        <span className="font-mono font-semibold text-slate-900">{h.ticker}</span>
                        <span className="text-slate-500 truncate max-w-[160px]">{h.name}</span>
                      </button>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{h.sector}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {h.directWeightPct.toFixed(2)}%
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {h.indirectWeightPct.toFixed(2)}%
                    </td>
                    <td className="px-4 py-2.5 text-slate-500 font-mono text-[11px] tabular-nums">
                      {h.fundSources.length > 0 ? (
                        <div className="flex flex-wrap gap-x-2.5 gap-y-0.5">
                          {h.fundSources.map((fs) => (
                            <span key={fs.fundTicker}>
                              {fs.fundTicker}: +{fs.contributionPct.toFixed(2)}%
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span>Direct only</span>
                      )}
                    </td>
                    <td className="px-5 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                      {h.totalWeightPct.toFixed(2)}%
                      {isOverlap && (
                        <span className="ml-2 text-[10px] font-medium text-amber-700">
                          Overlap
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Individual Mutual Fund Disclosed Sleeves */}
      {fundBreakdowns.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {fundBreakdowns.map((fb) => {
            const isRefreshing = refreshingFund === fb.fundTicker;
            return (
              <div
                key={fb.fundTicker}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono font-semibold text-sm text-slate-900">
                        {fb.fundTicker}
                      </span>
                      <span className="text-xs font-mono text-slate-500 tabular-nums">
                        {fb.portfolioWeightPct.toFixed(1)}% of portfolio
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 truncate mt-0.5">{fb.fundName}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{fb.asOfDate}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRefreshFund(fb.fundTicker, fb.fundName)}
                    disabled={isRefreshing}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isRefreshing ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3 h-3" />
                    )}
                    {isRefreshing ? 'Refreshing...' : 'Refresh Fund'}
                  </button>
                </div>

                <p className="text-[11px] text-slate-500 leading-relaxed">{fb.note}</p>

                <div className="border-t border-slate-100 pt-2 max-h-56 overflow-y-auto thin-scroll">
                  <table className="w-full text-[11px]">
                    <thead className="text-slate-400">
                      <tr>
                        <th className="text-left py-1 font-medium">Ticker</th>
                        <th className="text-left py-1 font-medium">Sector</th>
                        <th className="text-right py-1 font-medium">Fund Wt</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fb.holdings.map((ch) => (
                        <tr key={ch.ticker} className="border-t border-slate-100">
                          <td className="py-1.5 font-mono font-medium text-slate-800">{ch.ticker}</td>
                          <td className="py-1.5 text-slate-500">{ch.sector}</td>
                          <td className="py-1.5 text-right font-mono tabular-nums text-slate-700">
                            {ch.weightInFundPct.toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {fb.sources.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-3">
                    {fb.sources.map((src, i) => {
                      const safe = sanitizeExternalUrl(src.url);
                      if (!safe) return null;
                      return (
                        <a
                          key={i}
                          href={safe}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-slate-600 hover:text-slate-900 underline decoration-slate-300 underline-offset-2"
                        >
                          <ExternalLink className="w-3 h-3 text-slate-400" />
                          <span>{src.title}</span>
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
