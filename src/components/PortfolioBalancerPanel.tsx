import React from 'react';
import { AlertTriangle, CheckCircle2, Scale } from 'lucide-react';
import type { ConcentrationFlag, CounterWeightSuggestion } from '../types/macro';

interface PortfolioBalancerPanelProps {
  flags: ConcentrationFlag[];
  suggestions: CounterWeightSuggestion[];
  previewBalanced: boolean;
  onTogglePreviewBalanced: () => void;
  currentShockPct: number;
  balancedShockPct: number;
  hasActiveShock: boolean;
  onSelectTicker: (ticker: string) => void;
  compact?: boolean;
}

export const PortfolioBalancerPanel: React.FC<PortfolioBalancerPanelProps> = ({
  flags,
  suggestions,
  previewBalanced,
  onTogglePreviewBalanced,
  currentShockPct,
  balancedShockPct,
  hasActiveShock,
  onSelectTicker,
  compact = false,
}) => {
  const improvement = balancedShockPct - currentShockPct;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Diversification &amp; Counter-Weight Audit
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Flags any sector or macro factor where &gt;35% of look-through weight suffers simultaneously.
          </p>
        </div>

        <button
          type="button"
          onClick={onTogglePreviewBalanced}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            previewBalanced
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
          }`}
        >
          <Scale className="w-3.5 h-3.5" />
          {previewBalanced ? 'Showing Balanced Weights' : 'Preview Balanced Weights'}
        </button>
      </div>

      {hasActiveShock && (
        <div className="grid grid-cols-3 gap-3 py-3 border-y border-slate-200 text-xs">
          <div>
            <div className="text-slate-500">Current Est. Move</div>
            <div
              className={`mt-1 font-mono font-semibold text-sm tabular-nums ${
                currentShockPct < 0 ? 'text-rose-700' : 'text-emerald-700'
              }`}
            >
              {currentShockPct > 0 ? '+' : ''}
              {currentShockPct.toFixed(2)}%
            </div>
          </div>
          <div>
            <div className="text-slate-500">Balanced Est. Move</div>
            <div
              className={`mt-1 font-mono font-semibold text-sm tabular-nums ${
                balancedShockPct < 0 ? 'text-rose-700' : 'text-emerald-700'
              }`}
            >
              {balancedShockPct > 0 ? '+' : ''}
              {balancedShockPct.toFixed(2)}%
            </div>
          </div>
          <div>
            <div className="text-slate-500">Shock Cushion</div>
            <div className="mt-1 font-mono font-semibold text-sm text-slate-900 tabular-nums">
              {improvement >= 0 ? '+' : ''}
              {improvement.toFixed(2)} pts
            </div>
          </div>
        </div>
      )}

      {/* Flagged >35% vulnerabilities */}
      <div className="space-y-2.5">
        <div className="text-xs font-semibold text-slate-800">
          {flags.length > 0
            ? `${flags.length} Simultaneous Exposure Flag${flags.length > 1 ? 's' : ''} (>35% Weight)`
            : 'No Single-Factor Concentration Over 35%'}
        </div>

        {flags.length === 0 ? (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg flex items-start gap-2.5 text-xs text-emerald-900">
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-700" />
            <span>
              Under current weights, no single sector or macro shock impairs more than 35% of look-through equity simultaneously.
            </span>
          </div>
        ) : (
          <div className="space-y-2">
            {(compact ? flags.slice(0, 4) : flags).map((flag) => (
              <div
                key={flag.id}
                className="p-3 bg-[#f8f9fb] border border-slate-200 rounded-lg space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    <AlertTriangle
                      className={`w-3.5 h-3.5 shrink-0 ${
                        flag.severity === 'critical' ? 'text-rose-600' : 'text-amber-600'
                      }`}
                    />
                    <span>{flag.title}</span>
                  </div>
                  <span className="font-mono font-semibold text-xs text-rose-700 tabular-nums shrink-0">
                    {flag.affectedWeightPct.toFixed(1)}% wt
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">{flag.summary}</p>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5 text-[11px]">
                  <span className="text-slate-500">Exposed:</span>
                  {flag.exposedTickers.slice(0, 6).map((tk) => (
                    <button
                      key={tk}
                      type="button"
                      onClick={() => onSelectTicker(tk)}
                      className="font-mono font-medium text-slate-800 hover:underline cursor-pointer"
                    >
                      {tk}
                    </button>
                  ))}
                  {flag.exposedTickers.length > 6 && (
                    <span className="text-slate-400">+{flag.exposedTickers.length - 6} more</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Counter-Weight Recommendations */}
      <div className="space-y-2.5 pt-2 border-t border-slate-200">
        <div className="text-xs font-semibold text-slate-800">
          Recommended Counter-Weight Profiles
        </div>
        <div className="grid grid-cols-1 gap-2.5">
          {(compact ? suggestions.slice(0, 3) : suggestions).map((cw) => (
            <div
              key={cw.id}
              className="p-3 bg-white border border-slate-200 rounded-lg text-xs space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900">{cw.sector}</span>
                <span className="font-mono text-[11px] font-medium text-emerald-700 tabular-nums">
                  +{cw.suggestedWeightPct}% target sleeve
                </span>
              </div>
              <p className="text-slate-600 leading-snug">{cw.valueChainProfile}</p>
              <div className="text-[11px] text-slate-500 pt-1">
                <span>Rationale: {cw.rationale}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className="font-mono text-slate-700">
                  Examples: {cw.exampleTickers.join(', ')}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
