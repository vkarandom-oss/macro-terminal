import React from 'react';
import { RotateCcw } from 'lucide-react';
import type { MacroFactorKey, MacroShocks } from '../types/macro';
import { MACRO_FACTORS, SCENARIO_PRESETS } from '../types/macro';

interface MacroSimulatorBarProps {
  shocks: MacroShocks;
  activePresetId: string | null;
  portfolioImpactPct: number;
  balancedImpactPct: number;
  previewBalanced: boolean;
  worstContributors: Array<{ ticker: string; weightPct: number; impactPct: number; contributionPct: number }>;
  bestContributors: Array<{ ticker: string; weightPct: number; impactPct: number; contributionPct: number }>;
  onSelectPreset: (id: string, shocks: MacroShocks) => void;
  onChangeFactor: (key: MacroFactorKey, val: number) => void;
  onReset: () => void;
  expanded?: boolean;
}

export const MacroSimulatorBar: React.FC<MacroSimulatorBarProps> = ({
  shocks,
  activePresetId,
  portfolioImpactPct,
  balancedImpactPct,
  previewBalanced,
  worstContributors,
  bestContributors,
  onSelectPreset,
  onChangeFactor,
  onReset,
  expanded = false,
}) => {
  const hasShock = Object.values(shocks).some((v) => v !== 0);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      {/* Top row: Preset buttons + Live portfolio impact */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="space-y-2 min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-900 text-sm">Macro Shock Simulator</span>
            <span aria-hidden="true">·</span>
            <span>Select a stress scenario or move any factor slider</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {SCENARIO_PRESETS.map((preset) => {
              const isActive = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset.id, preset.shocks)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-[#f8f9fb] text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
            {hasShock && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Live Impact Readout */}
        <div className="flex items-center gap-6 shrink-0">
          <div>
            <div className="text-[11px] text-slate-500">
              {previewBalanced ? 'Balanced Est. Impact' : 'Portfolio Est. Impact'}
            </div>
            <div
              className={`text-2xl font-mono font-semibold tabular-nums leading-tight ${
                (previewBalanced ? balancedImpactPct : portfolioImpactPct) > 0.1
                  ? 'text-emerald-700'
                  : (previewBalanced ? balancedImpactPct : portfolioImpactPct) < -0.1
                  ? 'text-rose-700'
                  : 'text-slate-900'
              }`}
            >
              {(previewBalanced ? balancedImpactPct : portfolioImpactPct) > 0 ? '+' : ''}
              {(previewBalanced ? balancedImpactPct : portfolioImpactPct).toFixed(2)}%
            </div>
          </div>

          {previewBalanced && hasShock && (
            <div className="pl-5 border-l border-slate-200">
              <div className="text-[11px] text-slate-500">vs. Current</div>
              <div className="text-sm font-mono font-medium text-slate-700 tabular-nums">
                {portfolioImpactPct > 0 ? '+' : ''}
                {portfolioImpactPct.toFixed(2)}%
                <span className="ml-2 text-xs text-slate-500">
                  ({balancedImpactPct - portfolioImpactPct >= 0 ? '+' : ''}
                  {(balancedImpactPct - portfolioImpactPct).toFixed(2)} pts)
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 6 Custom Macro Sliders */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-4">
        {MACRO_FACTORS.map((f) => {
          const val = shocks[f.key];
          return (
            <div key={f.key} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor={`slider-${f.key}`} className="font-medium text-slate-700">
                  {f.label}
                </label>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    val > 0 ? 'text-slate-900' : val < 0 ? 'text-slate-900' : 'text-slate-400'
                  }`}
                >
                  {val > 0 ? '+' : ''}
                  {val} {f.unit}
                </span>
              </div>
              <input
                id={`slider-${f.key}`}
                type="range"
                min={f.min}
                max={f.max}
                step={f.step}
                value={val}
                onChange={(e) => onChangeFactor(f.key, Number(e.target.value))}
                className="w-full macro-slider cursor-pointer"
              />
              {expanded ? (
                <p className="text-[11px] text-slate-500 leading-snug">{f.description}</p>
              ) : (
                <div className="flex justify-between text-[10px] font-mono text-slate-400 tabular-nums">
                  <span>
                    {f.min > 0 ? '+' : ''}
                    {f.min} {f.unit}
                  </span>
                  <span>
                    +{f.max} {f.unit}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Top winners & losers strip when shock active or expanded */}
      {(hasShock || expanded) && (
        <div className="mt-5 pt-4 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <div className="text-xs font-semibold text-slate-800 mb-2">Largest Portfolio Drags</div>
            <div className="space-y-1.5">
              {worstContributors.map((c) => (
                <div key={c.ticker} className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-b-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono font-semibold text-slate-900 w-14 shrink-0">{c.ticker}</span>
                    <span className="text-slate-500 font-mono tabular-nums text-[11px]">
                      {c.weightPct.toFixed(1)}% wt
                    </span>
                  </div>
                  <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                    <span className="text-slate-500">
                      {c.impactPct > 0 ? '+' : ''}
                      {c.impactPct.toFixed(1)}% stk
                    </span>
                    <span className={c.contributionPct < 0 ? 'text-rose-700 font-semibold' : 'text-slate-600'}>
                      {c.contributionPct > 0 ? '+' : ''}
                      {c.contributionPct.toFixed(2)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-800 mb-2">Largest Offsets / Gainers</div>
            <div className="space-y-1.5">
              {bestContributors.map((c) => (
                <div key={c.ticker} className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-b-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono font-semibold text-slate-900 w-14 shrink-0">{c.ticker}</span>
                    <span className="text-slate-500 font-mono tabular-nums text-[11px]">
                      {c.weightPct.toFixed(1)}% wt
                    </span>
                  </div>
                  <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                    <span className="text-slate-500">
                      {c.impactPct > 0 ? '+' : ''}
                      {c.impactPct.toFixed(1)}% stk
                    </span>
                    <span className={c.contributionPct > 0 ? 'text-emerald-700 font-semibold' : 'text-slate-600'}>
                      {c.contributionPct > 0 ? '+' : ''}
                      {c.contributionPct.toFixed(2)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
