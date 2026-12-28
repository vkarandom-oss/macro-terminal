import React from 'react';
import { FileCheck2, Loader2 } from 'lucide-react';
import type { SectorTreemapNode } from '../lib/analytics';
import type { OutlookStance } from '../types/macro';

export type MapColorMode = 'outlook' | 'stress';

interface OrderBlockMapProps {
  sectors: SectorTreemapNode[];
  colorMode: MapColorMode;
  selectedTicker: string | null;
  loadingTickers: Set<string>;
  onSelectCompany: (ticker: string) => void;
  hasActiveShock: boolean;
}

function getOutlookStyle(stance?: OutlookStance): {
  bg: string;
  border: string;
  ink: string;
  subInk: string;
  label: string;
} {
  if (stance === 'TAILWIND') {
    return {
      bg: '#e8f5ee',
      border: '#b7dec7',
      ink: '#0d4a2d',
      subInk: '#1b6b43',
      label: 'Tailwind',
    };
  }
  if (stance === 'HEADWIND') {
    return {
      bg: '#fcebec',
      border: '#ebc0c3',
      ink: '#6e1920',
      subInk: '#93262f',
      label: 'Headwind',
    };
  }
  return {
    bg: '#eef1f5',
    border: '#d3d9e2',
    ink: '#1e293b',
    subInk: '#475569',
    label: 'Neutral',
  };
}

function getStressStyle(impactPct: number): {
  bg: string;
  border: string;
  ink: string;
  subInk: string;
} {
  if (impactPct >= 5) {
    return { bg: '#155e3b', border: '#0f472c', ink: '#ffffff', subInk: '#d1fae5' };
  }
  if (impactPct >= 2.2) {
    return { bg: '#b8e2cb', border: '#87c9a6', ink: '#0a3d24', subInk: '#135736' };
  }
  if (impactPct > 0.4) {
    return { bg: '#e3f3ea', border: '#b7dec7', ink: '#145334', subInk: '#1f6e47' };
  }
  if (impactPct <= -5) {
    return { bg: '#8f1d28', border: '#70151e', ink: '#ffffff', subInk: '#ffe4e6' };
  }
  if (impactPct <= -2.2) {
    return { bg: '#f2bfc4', border: '#df949b', ink: '#5e1118', subInk: '#7d1b24' };
  }
  if (impactPct < -0.4) {
    return { bg: '#fce8ea', border: '#e9c2c6', ink: '#701a22', subInk: '#8c2832' };
  }
  return { bg: '#eef1f5', border: '#d3d9e2', ink: '#1e293b', subInk: '#475569' };
}

export const OrderBlockMap: React.FC<OrderBlockMapProps> = ({
  sectors,
  colorMode,
  selectedTicker,
  loadingTickers,
  onSelectCompany,
  hasActiveShock,
}) => {
  if (sectors.length === 0) {
    return (
      <div className="h-[520px] flex items-center justify-center bg-white border border-slate-200 rounded-xl text-sm text-slate-500">
        No equity holdings loaded. Upload a portfolio CSV to build the Order-Block Map.
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-3">
      <div className="relative w-full h-[520px] sm:h-[560px]">
        {sectors.map((sec) => {
          const isNarrowSector = sec.rect.w < 16 || sec.rect.h < 18;
          return (
            <div
              key={sec.sector}
              className="absolute p-1 box-border"
              style={{
                left: `${sec.rect.x}%`,
                top: `${sec.rect.y}%`,
                width: `${sec.rect.w}%`,
                height: `${sec.rect.h}%`,
              }}
            >
              <div className="w-full h-full bg-[#f8f9fb] border border-slate-300/90 rounded-lg flex flex-col overflow-hidden">
                {/* Outer Sector Order-Block Header */}
                <div className="px-2.5 py-1.5 border-b border-slate-200/90 flex items-center justify-between gap-2 shrink-0 bg-white/80">
                  <span className="text-[11px] font-semibold tracking-tight text-slate-800 truncate">
                    {sec.sector}
                  </span>
                  {!isNarrowSector && (
                    <div className="flex items-center gap-1.5 shrink-0 text-[11px] font-mono tabular-nums">
                      <span className="text-slate-600">{sec.weightPct.toFixed(1)}%</span>
                      {(colorMode === 'stress' || hasActiveShock) && (
                        <>
                          <span className="text-slate-300" aria-hidden="true">·</span>
                          <span
                            className={
                              sec.avgImpactPct > 0.2
                                ? 'text-emerald-700 font-medium'
                                : sec.avgImpactPct < -0.2
                                ? 'text-rose-700 font-medium'
                                : 'text-slate-500'
                            }
                          >
                            {sec.avgImpactPct > 0 ? '+' : ''}
                            {sec.avgImpactPct.toFixed(1)}%
                          </span>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Inner Proportional Company Blocks */}
                <div className="relative flex-1 min-h-0 m-1">
                  {sec.children.map((item) => {
                    const { holding, company, impactPct, topTrigger, rect } = item;
                    const isSelected = selectedTicker === holding.ticker;
                    const isLoading = loadingTickers.has(holding.ticker);
                    const hasMfOverlap = holding.indirectWeightPct > 0.05;
                    const hasBoth = holding.directWeightPct > 0.05 && hasMfOverlap;

                    const outlookStyle = getOutlookStyle(company?.outlook.stance);
                    const stressStyle = getStressStyle(impactPct);
                    const useStress = colorMode === 'stress';

                    const bg = useStress ? stressStyle.bg : outlookStyle.bg;
                    const border = isSelected
                      ? '#0f172a'
                      : useStress
                      ? stressStyle.border
                      : outlookStyle.border;
                    const ink = useStress ? stressStyle.ink : outlookStyle.ink;
                    const subInk = useStress ? stressStyle.subInk : outlookStyle.subInk;

                    const approxArea = (sec.rect.w * sec.rect.h * rect.w * rect.h) / 10000;
                    const isTiny = approxArea < 2.2;
                    const isCompact = approxArea < 6.5;

                    return (
                      <div
                        key={holding.ticker}
                        className="absolute p-[2px] box-border"
                        style={{
                          left: `${rect.x}%`,
                          top: `${rect.y}%`,
                          width: `${rect.w}%`,
                          height: `${rect.h}%`,
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectCompany(holding.ticker)}
                          title={`${holding.ticker} (${holding.name}) — ${holding.totalWeightPct.toFixed(
                            1
                          )}% look-through weight · Top trigger: ${topTrigger.label} (${
                            topTrigger.beta >= 0 ? '+' : ''
                          }${topTrigger.beta.toFixed(2)})`}
                          className={`w-full h-full rounded-[6px] text-left flex flex-col justify-between transition-[transform,filter] duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900 hover:brightness-[0.97] active:scale-[0.99] overflow-hidden cursor-pointer ${
                            isCompact ? 'p-1.5' : 'p-2.5'
                          }`}
                          style={{
                            backgroundColor: bg,
                            border: isSelected ? `2px solid ${border}` : `1px solid ${border}`,
                            color: ink,
                          }}
                        >
                          <div className="flex items-start justify-between gap-1 min-w-0">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1 min-w-0">
                                <span
                                  className={`font-mono font-semibold tracking-tight leading-none truncate ${
                                    isTiny ? 'text-[10px]' : isCompact ? 'text-[11px]' : 'text-[13px]'
                                  }`}
                                >
                                  {holding.ticker}
                                </span>
                                {company?.annualReportVerified && !isTiny && (
                                  <FileCheck2 className="w-3 h-3 shrink-0 opacity-80" aria-label="Annual Report Verified" />
                                )}
                                {isLoading && (
                                  <Loader2 className="w-3 h-3 shrink-0 animate-spin opacity-80" />
                                )}
                              </div>
                              {!isCompact && (
                                <div
                                  className="text-[11px] mt-1 leading-tight truncate opacity-85"
                                  style={{ color: subInk }}
                                >
                                  {company?.name || holding.name}
                                </div>
                              )}
                            </div>

                            {!isTiny && (
                              <span
                                className="font-mono font-medium tabular-nums text-[11px] leading-none shrink-0"
                                style={{ color: ink }}
                              >
                                {holding.totalWeightPct.toFixed(1)}%
                              </span>
                            )}
                          </div>

                          {!isTiny && (
                            <div
                              className="flex items-center justify-between gap-1 min-w-0 text-[10px] leading-none mt-auto pt-1"
                              style={{ color: subInk }}
                            >
                              <span className="font-medium truncate">
                                {useStress
                                  ? `${impactPct > 0 ? '+' : ''}${impactPct.toFixed(1)}%`
                                  : outlookStyle.label}
                              </span>
                              {!isCompact && (
                                <div className="flex items-center gap-1.5 shrink-0 font-mono tabular-nums">
                                  <span>{topTrigger.label}</span>
                                  {hasMfOverlap && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-semibold">
                                        {hasBoth ? 'D+MF' : 'MF'}
                                      </span>
                                    </>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quiet inline legend */}
      <div className="mt-2.5 px-1 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
        {colorMode === 'outlook' ? (
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#e8f5ee] border border-[#b7dec7]" />
              Tailwind (6–12m concall)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#eef1f5] border border-[#d3d9e2]" />
              Neutral
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#fcebec] border border-[#ebc0c3]" />
              Headwind
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#155e3b]" />
              &ge; +5% gain
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#b8e2cb] border border-[#87c9a6]" />
              +2% to +5%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#eef1f5] border border-[#d3d9e2]" />
              Flat
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#f2bfc4] border border-[#df949b]" />
              -2% to -5%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#8f1d28]" />
              &le; -5% drag
            </span>
          </div>
        )}
        <div className="flex items-center gap-2 font-mono text-[11px] text-slate-500">
          <span>D+MF = Direct + Mutual Fund overlap</span>
          <span aria-hidden="true">·</span>
          <span>Click any block to inspect value chain</span>
        </div>
      </div>
    </div>
  );
};
