import type {
  CompanyResearch,
  ConcentrationFlag,
  CounterWeightSuggestion,
  FundBreakdown,
  LookThroughHolding,
  MacroFactorKey,
  MacroShocks,
  PortfolioInputEntry,
} from '../types/macro';
import { MACRO_FACTORS } from '../types/macro';

export interface TreemapRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SectorTreemapNode {
  sector: string;
  weightPct: number;
  avgImpactPct: number;
  rect: TreemapRect;
  children: Array<{
    holding: LookThroughHolding;
    company?: CompanyResearch;
    impactPct: number;
    topTrigger: { key: MacroFactorKey; label: string; beta: number };
    rect: TreemapRect;
  }>;
}

/**
 * Pure squarified treemap layout returning percentage coordinates (0..100).
 * Keeps outer sector boxes and inner company blocks visually well-proportioned.
 */
function squarify<T extends { value: number }>(
  items: T[],
  rect: TreemapRect
): Array<T & { rect: TreemapRect }> {
  const sorted = [...items]
    .filter((i) => i.value > 0)
    .sort((a, b) => b.value - a.value);
  const total = sorted.reduce((acc, item) => acc + item.value, 0);
  if (sorted.length === 0 || total <= 0) return [];

  const result: Array<T & { rect: TreemapRect }> = [];
  let remaining = sorted.map((item) => ({
    item,
    area: (item.value / total) * rect.w * rect.h,
  }));
  let { x, y, w, h } = rect;

  function worstAspect(row: typeof remaining, side: number): number {
    if (row.length === 0 || side <= 0) return Infinity;
    const sum = row.reduce((s, r) => s + r.area, 0);
    const maxA = Math.max(...row.map((r) => r.area));
    const minA = Math.min(...row.map((r) => r.area));
    const s2 = side * side;
    const sum2 = sum * sum;
    return Math.max((s2 * maxA) / sum2, sum2 / (s2 * minA));
  }

  function layoutRow(row: typeof remaining) {
    const sum = row.reduce((s, r) => s + r.area, 0);
    const horizontal = w >= h;
    if (horizontal) {
      const colW = h > 0 ? sum / h : 0;
      let curY = y;
      for (const entry of row) {
        const boxH = colW > 0 ? entry.area / colW : 0;
        result.push({ ...entry.item, rect: { x, y: curY, w: colW, h: boxH } });
        curY += boxH;
      }
      x += colW;
      w = Math.max(0, w - colW);
    } else {
      const rowH = w > 0 ? sum / w : 0;
      let curX = x;
      for (const entry of row) {
        const boxW = rowH > 0 ? entry.area / rowH : 0;
        result.push({ ...entry.item, rect: { x: curX, y, w: boxW, h: rowH } });
        curX += boxW;
      }
      y += rowH;
      h = Math.max(0, h - rowH);
    }
  }

  while (remaining.length > 0) {
    const side = Math.min(w, h);
    let row: typeof remaining = [remaining[0]];
    remaining = remaining.slice(1);

    while (remaining.length > 0) {
      const candidate = [...row, remaining[0]];
      if (worstAspect(candidate, side) <= worstAspect(row, side)) {
        row = candidate;
        remaining = remaining.slice(1);
      } else {
        break;
      }
    }
    layoutRow(row);
  }

  return result;
}

/**
 * Estimates equity return impact (%) for a given set of macro shocks.
 * Each +1.0 beta with a +1.0 sigma shock maps to ~4.8% estimated equity re-pricing,
 * weighted lightly by the stock's macro attribution sensitivity.
 */
export function estimateCompanyShockImpact(
  company: CompanyResearch | undefined,
  shocks: MacroShocks
): number {
  if (!company) return 0;
  const macroTilt = 0.65 + (company.attribution.macroPct / 100) * 1.1; // ~0.9x - 1.3x
  let total = 0;
  for (const factor of MACRO_FACTORS) {
    const shock = shocks[factor.key];
    if (shock === 0) continue;
    const z = shock / factor.sigmaUnit;
    const beta = company.macroBetas[factor.key];
    total += beta * z * 4.5 * macroTilt;
  }
  return Number(Math.max(-35, Math.min(35, total)).toFixed(2));
}

export function getTopMacroTrigger(company: CompanyResearch | undefined): {
  key: MacroFactorKey;
  label: string;
  beta: number;
} {
  if (!company) return { key: 'usRates', label: 'Rates', beta: 0 };
  let bestKey: MacroFactorKey = 'usRates';
  let bestAbs = -1;
  for (const f of MACRO_FACTORS) {
    const abs = Math.abs(company.macroBetas[f.key]);
    if (abs > bestAbs) {
      bestAbs = abs;
      bestKey = f.key;
    }
  }
  const meta = MACRO_FACTORS.find((f) => f.key === bestKey)!;
  return {
    key: bestKey,
    label: meta.shortLabel,
    beta: company.macroBetas[bestKey],
  };
}

export function buildOrderBlockTree(
  holdings: LookThroughHolding[],
  companies: Record<string, CompanyResearch>,
  shocks: MacroShocks
): SectorTreemapNode[] {
  const grouped = new Map<string, LookThroughHolding[]>();
  for (const h of holdings) {
    const sector = companies[h.ticker]?.sector || h.sector || 'Diversified';
    const arr = grouped.get(sector) || [];
    arr.push({ ...h, sector });
    grouped.set(sector, arr);
  }

  const sectorItems = Array.from(grouped.entries()).map(([sector, members]) => {
    const weightPct = members.reduce((s, m) => s + m.totalWeightPct, 0);
    return { sector, members, value: weightPct };
  });

  const laidOutSectors = squarify(sectorItems, { x: 0, y: 0, w: 100, h: 100 });

  return laidOutSectors.map((sec) => {
    const childItems = sec.members.map((m) => ({
      holding: m,
      value: m.totalWeightPct,
    }));
    const childRects = squarify(childItems, { x: 0, y: 0, w: 100, h: 100 });
    let weightedImpact = 0;

    const children = childRects.map((c) => {
      const comp = companies[c.holding.ticker];
      const impactPct = estimateCompanyShockImpact(comp, shocks);
      weightedImpact += impactPct * c.holding.totalWeightPct;
      return {
        holding: c.holding,
        company: comp,
        impactPct,
        topTrigger: getTopMacroTrigger(comp),
        rect: c.rect,
      };
    });

    return {
      sector: sec.sector,
      weightPct: Number(sec.value.toFixed(1)),
      avgImpactPct: sec.value > 0 ? Number((weightedImpact / sec.value).toFixed(2)) : 0,
      rect: sec.rect,
      children,
    };
  });
}

export function computePortfolioShockSummary(
  holdings: LookThroughHolding[],
  companies: Record<string, CompanyResearch>,
  shocks: MacroShocks
) {
  let portfolioImpactPct = 0;
  let totalWeight = 0;
  const rows = holdings.map((h) => {
    const company = companies[h.ticker];
    const impactPct = estimateCompanyShockImpact(company, shocks);
    const contributionPct = (impactPct * h.totalWeightPct) / 100;
    portfolioImpactPct += contributionPct;
    totalWeight += h.totalWeightPct;
    return {
      ticker: h.ticker,
      name: company?.name || h.name,
      sector: company?.sector || h.sector,
      weightPct: h.totalWeightPct,
      impactPct,
      contributionPct,
    };
  });

  const sortedByImpact = [...rows].sort((a, b) => a.contributionPct - b.contributionPct);
  return {
    portfolioImpactPct: totalWeight > 0 ? Number(portfolioImpactPct.toFixed(2)) : 0,
    totalWeight: Number(totalWeight.toFixed(1)),
    worstContributors: sortedByImpact.slice(0, 4),
    bestContributors: [...sortedByImpact].reverse().slice(0, 4),
    rows,
  };
}

/**
 * Flags any single sector OR macro factor (in either direction) where >35% of
 * look-through portfolio weight suffers simultaneously.
 */
export function detectConcentrationFlags(
  holdings: LookThroughHolding[],
  companies: Record<string, CompanyResearch>
): ConcentrationFlag[] {
  const flags: ConcentrationFlag[] = [];
  const sectorTotals = new Map<string, { weight: number; tickers: string[] }>();

  for (const h of holdings) {
    const sec = companies[h.ticker]?.sector || h.sector || 'Diversified';
    const cur = sectorTotals.get(sec) || { weight: 0, tickers: [] };
    cur.weight += h.totalWeightPct;
    cur.tickers.push(h.ticker);
    sectorTotals.set(sec, cur);
  }

  for (const [sector, info] of sectorTotals.entries()) {
    if (info.weight >= 35) {
      flags.push({
        id: `sec-${sector}`,
        kind: 'sector',
        title: `${sector} sector concentration`,
        affectedWeightPct: Number(info.weight.toFixed(1)),
        estimatedDragPct: Number((info.weight * 0.14).toFixed(1)),
        exposedTickers: info.tickers,
        severity: info.weight >= 45 ? 'critical' : 'elevated',
        summary: `${info.weight.toFixed(1)}% of look-through equity sits inside ${sector}, amplifying sector-specific valuation and cycle drawdowns.`,
      });
    }
  }

  for (const factor of MACRO_FACTORS) {
    const risingHurt: Array<{ ticker: string; weight: number; beta: number }> = [];
    const fallingHurt: Array<{ ticker: string; weight: number; beta: number }> = [];

    for (const h of holdings) {
      const comp = companies[h.ticker];
      if (!comp) continue;
      const beta = comp.macroBetas[factor.key];
      if (beta <= -0.22) {
        risingHurt.push({ ticker: h.ticker, weight: h.totalWeightPct, beta });
      } else if (beta >= 0.22) {
        fallingHurt.push({ ticker: h.ticker, weight: h.totalWeightPct, beta });
      }
    }

    const risingWeight = risingHurt.reduce((s, r) => s + r.weight, 0);
    if (risingWeight > 35) {
      const avgDrag =
        risingHurt.reduce((s, r) => s + (r.weight / 100) * Math.abs(r.beta) * 4.5, 0);
      flags.push({
        id: `macro-${factor.key}-rise`,
        kind: 'macro',
        factorKey: factor.key,
        direction: 'rises',
        title: `Vulnerable when ${factor.label} rises`,
        affectedWeightPct: Number(risingWeight.toFixed(1)),
        estimatedDragPct: Number(avgDrag.toFixed(2)),
        exposedTickers: risingHurt.sort((a, b) => b.weight - a.weight).map((r) => r.ticker),
        severity: risingWeight >= 55 ? 'critical' : 'elevated',
        summary: `${risingWeight.toFixed(1)}% of the portfolio carries negative beta (<= -0.22) to rising ${factor.label} (+1σ move).`,
      });
    }

    const fallingWeight = fallingHurt.reduce((s, r) => s + r.weight, 0);
    if (fallingWeight > 35) {
      const avgDrag =
        fallingHurt.reduce((s, r) => s + (r.weight / 100) * Math.abs(r.beta) * 4.5, 0);
      flags.push({
        id: `macro-${factor.key}-fall`,
        kind: 'macro',
        factorKey: factor.key,
        direction: 'falls',
        title: `Vulnerable when ${factor.label} falls`,
        affectedWeightPct: Number(fallingWeight.toFixed(1)),
        estimatedDragPct: Number(avgDrag.toFixed(2)),
        exposedTickers: fallingHurt.sort((a, b) => b.weight - a.weight).map((r) => r.ticker),
        severity: fallingWeight >= 55 ? 'critical' : 'elevated',
        summary: `${fallingWeight.toFixed(1)}% of the portfolio depends on rising ${factor.label} and pulls back if it reverses (-1σ move).`,
      });
    }
  }

  return flags.sort((a, b) => b.affectedWeightPct - a.affectedWeightPct);
}

export function buildCounterWeightSuggestions(
  flags: ConcentrationFlag[]
): CounterWeightSuggestion[] {
  const suggestions: CounterWeightSuggestion[] = [];
  const seenSectors = new Set<string>();

  for (const flag of flags) {
    if (flag.factorKey === 'usRates' && !seenSectors.has('Energy & Real Assets')) {
      seenSectors.add('Energy & Real Assets');
      suggestions.push({
        id: 'cw-rates',
        targetIssue: flag.title,
        sector: 'Financials & Energy',
        valueChainProfile: 'Short-duration cash flows, floating-rate net interest margins, and real-asset producers with low equity duration.',
        exampleTickers: ['XOM', 'JPM', 'CB'],
        suggestedWeightPct: 12,
        rationale: 'Offsets long-duration technology multiple compression when Treasury yields move +50 bps higher.',
        inverseFactor: 'usRates',
      });
    } else if (flag.factorKey === 'brentCrude' && !seenSectors.has('Integrated Energy')) {
      seenSectors.add('Integrated Energy');
      suggestions.push({
        id: 'cw-oil',
        targetIssue: flag.title,
        sector: 'Integrated Energy',
        valueChainProfile: 'Upstream oil & gas extraction with operating leverage directly tied to realized Brent barrel prices.',
        exampleTickers: ['XOM', 'CVX', 'COP'],
        suggestedWeightPct: 10,
        rationale: 'Creates a direct revenue hedge against +$20/bbl supply spikes that squeeze freight, consumer, and industrial margins.',
        inverseFactor: 'brentCrude',
      });
    } else if (flag.factorKey === 'tradeTariffs' && !seenSectors.has('Domestic Healthcare & Utilities')) {
      seenSectors.add('Domestic Healthcare & Utilities');
      suggestions.push({
        id: 'cw-tariffs',
        targetIssue: flag.title,
        sector: 'Healthcare & Consumer Staples',
        valueChainProfile: 'DOM-centric recurring service revenue, localized supply chains, and inelastic pricing power insulated from cross-border duties.',
        exampleTickers: ['UNH', 'PG', 'DUK'],
        suggestedWeightPct: 12,
        rationale: 'Reduces cross-border semiconductor and hardware tariff drag by shifting weight toward domestic regulated demand.',
        inverseFactor: 'tradeTariffs',
      });
    } else if (flag.factorKey === 'cpiInflation' && !seenSectors.has('Staples Pricing Power')) {
      seenSectors.add('Staples Pricing Power');
      suggestions.push({
        id: 'cw-cpi',
        targetIssue: flag.title,
        sector: 'Consumer Staples & Energy',
        valueChainProfile: 'Branded household essentials and commodity royalty cash flows that pass through input inflation within 1–2 quarters.',
        exampleTickers: ['PG', 'COST', 'XOM'],
        suggestedWeightPct: 10,
        rationale: 'Protects portfolio real earnings margin during sticky wage and input-cost inflation regimes.',
        inverseFactor: 'cpiInflation',
      });
    } else if (flag.factorKey === 'usdLocalFx' && !seenSectors.has('Domestic Small/Mid Services')) {
      seenSectors.add('Domestic Small/Mid Services');
      suggestions.push({
        id: 'cw-fx',
        targetIssue: flag.title,
        sector: 'Domestic Financials & Care',
        valueChainProfile: 'High share of local-currency revenue matching local operating expenses with minimal overseas translation drag.',
        exampleTickers: ['JPM', 'UNH', 'VMC'],
        suggestedWeightPct: 10,
        rationale: 'Balances export-heavy tech firms when a stronger US dollar creates foreign-currency revenue headwinds.',
        inverseFactor: 'usdLocalFx',
      });
    }
  }

  if (suggestions.length === 0) {
    suggestions.push({
      id: 'cw-default',
      targetIssue: 'Balanced core posture',
      sector: 'Defensive Healthcare & Energy',
      valueChainProfile: 'Mix domestic regulated cash flows with commodity-linked inflation protection.',
      exampleTickers: ['UNH', 'XOM', 'PG'],
      suggestedWeightPct: 8,
      rationale: 'Maintains drawdown resilience across simultaneous rate, oil, and tariff regimes.',
      inverseFactor: 'cpiInflation',
    });
  }

  return suggestions.slice(0, 4);
}

/**
 * Produces an illustrative balanced portfolio normalized to 100.0%:
 * caps dominant sector weight below ~32% and redistributes excess into
 * defensive Healthcare, Consumer Staples, Energy, and Financials holdings.
 */
export function computeBalancedWeights(
  holdings: LookThroughHolding[],
  companies: Record<string, CompanyResearch>
): LookThroughHolding[] {
  if (holdings.length === 0) return [];
  const capTickers = new Set(['XOM', 'UNH', 'PG', 'JPM', 'COST', 'NEE', 'CVX', 'DUK']);
  const cloned = holdings.map((h) => ({ ...h }));

  const sectorSum = new Map<string, number>();
  for (const h of cloned) {
    const sec = companies[h.ticker]?.sector || h.sector;
    sectorSum.set(sec, (sectorSum.get(sec) || 0) + h.totalWeightPct);
  }

  let freed = 0;
  for (const h of cloned) {
    const sec = companies[h.ticker]?.sector || h.sector;
    const totalSec = sectorSum.get(sec) || 0;
    if (totalSec > 32) {
      const targetScale = 31 / totalSec;
      const newWeight = h.totalWeightPct * targetScale;
      freed += h.totalWeightPct - newWeight;
      h.totalWeightPct = newWeight;
    }
  }

  if (freed <= 0.1) return cloned;

  const recipients = cloned.filter((h) => {
    const sec = companies[h.ticker]?.sector || h.sector;
    return (
      capTickers.has(h.ticker) ||
      sec.includes('Energy') ||
      sec.includes('Health') ||
      sec.includes('Staple') ||
      sec.includes('Financial') ||
      sec.includes('Utilit')
    );
  });

  if (recipients.length > 0) {
    const addEach = freed / recipients.length;
    for (const r of recipients) {
      r.totalWeightPct += addEach;
    }
  } else {
    const addEach = freed / cloned.length;
    for (const h of cloned) {
      h.totalWeightPct += addEach;
    }
  }

  const finalSum = cloned.reduce((s, h) => s + h.totalWeightPct, 0);
  return cloned
    .map((h) => ({
      ...h,
      totalWeightPct: Number(((h.totalWeightPct / finalSum) * 100).toFixed(2)),
    }))
    .sort((a, b) => b.totalWeightPct - a.totalWeightPct);
}

/**
 * Merges direct stock holdings with mutual fund look-through equity components
 * and normalizes total equity weights to sum to exactly 100.0%.
 */
export function buildLookThroughFromEntries(
  rawEntries: PortfolioInputEntry[],
  fundBreakdowns: FundBreakdown[],
  companyCatalog: Record<string, { name: string; sector: string }>
): LookThroughHolding[] {
  const totalInput = rawEntries.reduce((s, e) => s + Math.max(0, e.value), 0);
  if (totalInput <= 0) return [];

  const breakdownMap = new Map<string, FundBreakdown>();
  for (const fb of fundBreakdowns) {
    breakdownMap.set(fb.fundTicker.toUpperCase(), fb);
  }

  const acc = new Map<string, LookThroughHolding>();

  const ensure = (ticker: string, name: string, sector: string): LookThroughHolding => {
    const key = ticker.toUpperCase().replace(/[^A-Z0-9._-]/g, '');
    let cur = acc.get(key);
    if (!cur) {
      const cat = companyCatalog[key];
      cur = {
        ticker: key,
        name: cat?.name || name || key,
        sector: cat?.sector || sector || 'Diversified',
        directWeightPct: 0,
        indirectWeightPct: 0,
        totalWeightPct: 0,
        fundSources: [],
      };
      acc.set(key, cur);
    }
    return cur;
  };

  for (const entry of rawEntries) {
    const normalizedPct = (Math.max(0, entry.value) / totalInput) * 100;
    const tk = entry.ticker.toUpperCase().trim();
    if (entry.type === 'Stock') {
      const row = ensure(tk, entry.name, 'Diversified');
      row.directWeightPct += normalizedPct;
    } else {
      const fb = breakdownMap.get(tk);
      if (!fb || fb.holdings.length === 0) {
        const row = ensure(tk, entry.name, 'Diversified');
        row.directWeightPct += normalizedPct;
      } else {
        const sumInside = fb.holdings.reduce((s, h) => s + Math.max(0, h.weightInFundPct), 0) || 100;
        for (const h of fb.holdings) {
          const shareInFund = Math.max(0, h.weightInFundPct) / sumInside;
          const contribution = normalizedPct * shareInFund;
          const row = ensure(h.ticker, h.name, h.sector);
          row.indirectWeightPct += contribution;
          row.fundSources.push({
            fundTicker: fb.fundTicker,
            fundName: fb.fundName,
            contributionPct: contribution,
          });
        }
      }
    }
  }

  const rows = Array.from(acc.values());
  const rawTotal = rows.reduce((s, r) => s + r.directWeightPct + r.indirectWeightPct, 0) || 1;

  return rows
    .map((r) => {
      const direct = (r.directWeightPct / rawTotal) * 100;
      const indirect = (r.indirectWeightPct / rawTotal) * 100;
      return {
        ...r,
        directWeightPct: Number(direct.toFixed(2)),
        indirectWeightPct: Number(indirect.toFixed(2)),
        totalWeightPct: Number((direct + indirect).toFixed(2)),
        fundSources: r.fundSources
          .map((fs) => ({
            ...fs,
            contributionPct: Number(((fs.contributionPct / rawTotal) * 100).toFixed(2)),
          }))
          .sort((a, b) => b.contributionPct - a.contributionPct),
      };
    })
    .sort((a, b) => b.totalWeightPct - a.totalWeightPct);
}

export function sanitizeExternalUrl(url: string | undefined): string | null {
  if (!url || typeof url !== 'string') return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
