import React, { useRef } from 'react';
import {
  ArrowRight,
  ExternalLink,
  FileCheck2,
  Loader2,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import type { CompanyResearch, LookThroughHolding, MacroShocks } from '../types/macro';
import { MACRO_FACTORS } from '../types/macro';
import { estimateCompanyShockImpact, sanitizeExternalUrl } from '../lib/analytics';

interface CompanyInspectorProps {
  holding: LookThroughHolding;
  company: CompanyResearch | undefined;
  shocks: MacroShocks;
  isResearching: boolean;
  isUploadingPdf: boolean;
  researchError: string | null;
  onClose: () => void;
  onRefreshResearch: (ticker: string, name: string) => void;
  onUploadPdf: (ticker: string, name: string, file: File) => void;
  isSignedIn: boolean;
}

const STANCE_MAP = {
  TAILWIND: { text: 'text-emerald-800', bg: 'bg-emerald-50 border-emerald-200', label: 'Tailwind' },
  NEUTRAL: { text: 'text-slate-700', bg: 'bg-slate-100 border-slate-200', label: 'Neutral' },
  HEADWIND: { text: 'text-rose-800', bg: 'bg-rose-50 border-rose-200', label: 'Headwind' },
};

export const CompanyInspector: React.FC<CompanyInspectorProps> = ({
  holding,
  company,
  shocks,
  isResearching,
  isUploadingPdf,
  researchError,
  onClose,
  onRefreshResearch,
  onUploadPdf,
  isSignedIn,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const impactPct = estimateCompanyShockImpact(company, shocks);
  const hasShock = Object.values(shocks).some((v) => v !== 0);

  const stages = company
    ? [
        { step: '01', title: 'Upstream Inputs & COGS', data: company.valueChain.upstream },
        { step: '02', title: 'Operations & Bottlenecks', data: company.valueChain.operations },
        { step: '03', title: 'Downstream Demand', data: company.valueChain.downstream },
        { step: '04', title: 'Regulatory & Balance Sheet / FX', data: company.valueChain.regulatoryFx },
      ]
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/25 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${holding.ticker} value chain inspector`}
    >
      <div
        className="w-full max-w-2xl h-full bg-white border-l border-slate-200 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-xl font-semibold tracking-tight text-slate-900 font-mono">
                {holding.ticker}
              </h2>
              <span className="text-base font-medium text-slate-700 truncate">
                {company?.name || holding.name}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 flex-wrap">
              <span>{company?.sector || holding.sector}</span>
              {company?.subIndustry && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{company.subIndustry}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-slate-700">
                {holding.totalWeightPct.toFixed(2)}% weight
              </span>
              {company?.annualReportVerified && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                    <FileCheck2 className="w-3.5 h-3.5" />
                    Annual Report Verified
                  </span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Strip */}
        <div className="px-6 py-3 bg-[#f8f9fb] border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => onRefreshResearch(holding.ticker, company?.name || holding.name)}
              disabled={isResearching}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isResearching ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              {isResearching ? 'Researching...' : 'Refresh Concall & Filing Research'}
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onUploadPdf(holding.ticker, company?.name || holding.name, file);
                  e.target.value = '';
                }
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploadingPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isUploadingPdf ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              {isUploadingPdf ? 'Parsing PDF...' : 'Upload Annual Report PDF'}
            </button>
          </div>

          <div className="text-[11px] text-slate-500">
            {isSignedIn ? 'Saves to Firestore cache' : 'Sign in to persist cache'}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto thin-scroll px-6 py-5 space-y-7">
          {researchError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800">
              {researchError}
            </div>
          )}

          {/* Exposure Breakdown */}
          <section>
            <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
              <span className="font-semibold text-slate-900 text-sm">Portfolio Look-Through</span>
              {hasShock && (
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    impactPct > 0 ? 'text-emerald-700' : impactPct < 0 ? 'text-rose-700' : 'text-slate-600'
                  }`}
                >
                  Simulated Shock: {impactPct > 0 ? '+' : ''}
                  {impactPct.toFixed(2)}%
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-4 py-3 border-y border-slate-200 text-xs">
              <div>
                <div className="text-slate-500">Direct Stock</div>
                <div className="mt-1 text-base font-mono font-semibold text-slate-900 tabular-nums">
                  {holding.directWeightPct.toFixed(2)}%
                </div>
              </div>
              <div>
                <div className="text-slate-500">Via Mutual Funds</div>
                <div className="mt-1 text-base font-mono font-semibold text-slate-900 tabular-nums">
                  {holding.indirectWeightPct.toFixed(2)}%
                </div>
              </div>
              <div>
                <div className="text-slate-500">Combined Weight</div>
                <div className="mt-1 text-base font-mono font-semibold text-slate-900 tabular-nums">
                  {holding.totalWeightPct.toFixed(2)}%
                </div>
              </div>
            </div>
            {holding.fundSources.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                <span>Indirect sources:</span>
                {holding.fundSources.map((fs) => (
                  <span key={fs.fundTicker} className="font-mono text-slate-700 tabular-nums">
                    {fs.fundTicker} (+{fs.contributionPct.toFixed(2)}%)
                  </span>
                ))}
              </div>
            )}
          </section>

          {!company && !isResearching && (
            <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl text-center">
              <p className="text-sm text-slate-700 font-medium">
                No cached value-chain research yet for {holding.ticker}.
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Click "Refresh Concall &amp; Filing Research" above to analyze filings, macro betas, and recent earnings concalls.
              </p>
            </div>
          )}

          {!company && isResearching && (
            <div className="space-y-3 py-6">
              <div className="h-4 bg-slate-200 rounded w-1/3 animate-pulse" />
              <div className="h-24 bg-slate-100 rounded-lg animate-pulse" />
              <div className="h-24 bg-slate-100 rounded-lg animate-pulse" />
            </div>
          )}

          {company && (
            <>
              {/* Variance Attribution (50/25/25 baseline) */}
              <section>
                <div className="flex items-baseline justify-between mb-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Variance Attribution Split
                  </h3>
                  <span className="text-xs text-slate-500">Baseline model: 50 / 25 / 25</span>
                </div>
                <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-slate-100">
                  <div
                    className="h-full bg-slate-800 transition-all duration-300"
                    style={{ width: `${company.attribution.sectorPct}%` }}
                    title={`Sector: ${company.attribution.sectorPct}%`}
                  />
                  <div
                    className="h-full bg-amber-600 transition-all duration-300"
                    style={{ width: `${company.attribution.macroPct}%` }}
                    title={`Macro Environment: ${company.attribution.macroPct}%`}
                  />
                  <div
                    className="h-full bg-emerald-600 transition-all duration-300"
                    style={{ width: `${company.attribution.stockQualityPct}%` }}
                    title={`Idiosyncratic Stock Quality: ${company.attribution.stockQualityPct}%`}
                  />
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-[2px] bg-slate-800" />
                    Sector <strong className="font-mono tabular-nums">{company.attribution.sectorPct}%</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-[2px] bg-amber-600" />
                    Macro <strong className="font-mono tabular-nums">{company.attribution.macroPct}%</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-[2px] bg-emerald-600" />
                    Stock Quality{' '}
                    <strong className="font-mono tabular-nums">{company.attribution.stockQualityPct}%</strong>
                  </span>
                </div>
              </section>

              {/* 4-Stage Value Chain Flow */}
              <section>
                <div className="flex items-baseline justify-between mb-3">
                  <h3 className="text-sm font-semibold text-slate-900">
                    4-Stage Value Chain Architecture
                  </h3>
                  <span className="text-xs text-slate-500">
                    Upstream → Operations → Downstream → Regulatory / FX
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {stages.map((st) => (
                    <div
                      key={st.step}
                      className="p-4 bg-[#f8f9fb] border border-slate-200 rounded-lg flex flex-col justify-between"
                    >
                      <div>
                        <div className="text-[11px] font-medium text-slate-500">
                          {st.step}. {st.title}
                        </div>
                        <div className="mt-1 text-sm font-semibold text-slate-900 leading-snug">
                          {st.data.headline}
                        </div>
                        <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                          {st.data.summary}
                        </p>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-slate-200/80 space-y-2">
                        {st.data.metrics.length > 0 && (
                          <div className="grid grid-cols-2 gap-2 text-[11px]">
                            {st.data.metrics.slice(0, 2).map((m, idx) => (
                              <div key={idx}>
                                <div className="text-slate-500 truncate">{m.label}</div>
                                <div className="font-mono font-medium text-slate-900 truncate">
                                  {m.value}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        <p className="text-[11px] text-slate-500 leading-snug italic">
                          {st.data.filingEvidence}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Macro Sensitivity Betas (-1.0 to +1.0) */}
              <section>
                <div className="flex items-baseline justify-between mb-3">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Macro Sensitivity Betas
                  </h3>
                  <span className="text-xs text-slate-500">Impact when factor rises (-1.0 to +1.0)</span>
                </div>
                <div className="space-y-2.5">
                  {MACRO_FACTORS.map((f) => {
                    const beta = company.macroBetas[f.key];
                    const widthPct = Math.abs(beta) * 50;
                    const isPositive = beta >= 0;
                    return (
                      <div key={f.key} className="grid grid-cols-[140px_1fr_54px] items-center gap-3 text-xs">
                        <span className="text-slate-700 font-medium truncate">{f.label}</span>
                        <div className="relative h-2.5 bg-slate-100 rounded-full overflow-hidden">
                          <div className="absolute left-1/2 top-0 bottom-0 w-px bg-slate-300" />
                          <div
                            className={`absolute top-0 bottom-0 transition-all duration-300 ${
                              isPositive ? 'bg-emerald-600 rounded-r-full' : 'bg-rose-600 rounded-l-full'
                            }`}
                            style={{
                              left: isPositive ? '50%' : `${50 - widthPct}%`,
                              width: `${widthPct}%`,
                            }}
                          />
                        </div>
                        <span
                          className={`font-mono font-medium tabular-nums text-right ${
                            beta > 0.05
                              ? 'text-emerald-700'
                              : beta < -0.05
                              ? 'text-rose-700'
                              : 'text-slate-500'
                          }`}
                        >
                          {beta > 0 ? '+' : ''}
                          {beta.toFixed(2)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Forward 6-12 Month Concall Outlook */}
              <section>
                <div className="flex items-center justify-between gap-3 mb-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Forward {company.outlook.horizon} Outlook
                  </h3>
                  <span
                    className={`px-2 py-0.5 text-[11px] font-semibold border rounded ${
                      STANCE_MAP[company.outlook.stance].bg
                    } ${STANCE_MAP[company.outlook.stance].text}`}
                  >
                    {STANCE_MAP[company.outlook.stance].label}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mb-2">
                  {company.outlook.lastQuarterLabel}
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  Source:{' '}
                  {company.researchSource === 'annual_report_pdf'
                    ? 'Annual Report PDF + Search'
                    : company.researchSource === 'gemini_search'
                    ? 'Live Web Grounding'
                    : 'Preloaded Baseline'}
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {company.outlook.guidanceSummary}
                </p>

                {/* 3 Explicit Causal Chains */}
                <div className="mt-4 space-y-2.5">
                  <div className="text-xs font-semibold text-slate-800">
                    Causal Margin &amp; Earnings Triggers
                  </div>
                  {company.outlook.causalChains.map((chain, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 bg-white border border-slate-200 rounded-lg text-xs space-y-1.5"
                    >
                      <div className="font-semibold text-slate-900">{chain.macroEvent}</div>
                      <div className="flex items-start gap-1.5 text-slate-600">
                        <ArrowRight className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" />
                        <span>{chain.transmission}</span>
                      </div>
                      <div className="flex items-start gap-1.5 font-medium text-slate-800">
                        <ArrowRight className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" />
                        <span>{chain.impact}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Clickable Grounding Sources */}
                {company.outlook.sources.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-slate-200">
                    <div className="text-xs font-medium text-slate-500 mb-2">
                      Grounding Sources &amp; Filings
                    </div>
                    <div className="flex flex-col gap-1.5">
                      {company.outlook.sources.map((src, idx) => {
                        const safe = sanitizeExternalUrl(src.url);
                        if (!safe) return null;
                        return (
                          <a
                            key={idx}
                            href={safe}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs text-slate-700 hover:text-slate-950 underline decoration-slate-300 underline-offset-2 w-fit"
                          >
                            <ExternalLink className="w-3 h-3 shrink-0 text-slate-400" />
                            <span>{src.title}</span>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>

              {/* Annual Report PDF Verified Highlights */}
              {company.annualReportHighlights && company.annualReportHighlights.length > 0 && (
                <section className="pt-4 border-t border-slate-200">
                  <div className="flex items-center gap-2 mb-3">
                    <FileCheck2 className="w-4 h-4 text-emerald-700" />
                    <h3 className="text-sm font-semibold text-slate-900">
                      Annual Report PDF Verified Quotes
                    </h3>
                  </div>
                  <div className="space-y-2.5">
                    {company.annualReportHighlights.map((hl, idx) => (
                      <div key={idx} className="p-3 bg-emerald-50/50 border border-emerald-200 rounded-lg text-xs">
                        <div className="flex items-center justify-between gap-2 text-emerald-900 font-semibold">
                          <span>{hl.section}</span>
                          <span className="font-mono tabular-nums">{hl.metric}</span>
                        </div>
                        <p className="mt-1 text-slate-700 leading-relaxed">"{hl.quote}"</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
