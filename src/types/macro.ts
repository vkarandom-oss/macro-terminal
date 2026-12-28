export type MacroFactorKey =
  | 'usRates'
  | 'brentCrude'
  | 'usdLocalFx'
  | 'tradeTariffs'
  | 'domesticCapex'
  | 'cpiInflation';

export interface MacroFactorMeta {
  key: MacroFactorKey;
  label: string;
  shortLabel: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  /** Shock magnitude representing +1.0 standardized move for beta multiplication */
  sigmaUnit: number;
  positiveMeaning: string;
  description: string;
}

export const MACRO_FACTORS: MacroFactorMeta[] = [
  {
    key: 'usRates',
    label: 'US Interest Rates',
    shortLabel: 'Rates',
    unit: 'bps',
    min: -200,
    max: 200,
    step: 5,
    defaultValue: 0,
    sigmaUnit: 50,
    positiveMeaning: 'Yields rise',
    description: '10Y Treasury / Fed Funds parallel shift impacting discount rates & borrowing costs.',
  },
  {
    key: 'brentCrude',
    label: 'Brent Crude Oil',
    shortLabel: 'Crude Oil',
    unit: '$/bbl',
    min: -30,
    max: 40,
    step: 1,
    defaultValue: 0,
    sigmaUnit: 15,
    positiveMeaning: 'Oil rises',
    description: 'Energy & petrochemical feedstock shock impacting freight, plastics, and producers.',
  },
  {
    key: 'usdLocalFx',
    label: 'USD / Local FX',
    shortLabel: 'USD/FX',
    unit: '%',
    min: -10,
    max: 10,
    step: 0.5,
    defaultValue: 0,
    sigmaUnit: 4,
    positiveMeaning: 'USD strengthens',
    description: 'Dollar index shift affecting export translation, overseas revenue, and FX-linked COGS.',
  },
  {
    key: 'tradeTariffs',
    label: 'Global Trade Tariffs',
    shortLabel: 'Tariffs',
    unit: '%',
    min: -5,
    max: 25,
    step: 1,
    defaultValue: 0,
    sigmaUnit: 10,
    positiveMeaning: 'Tariffs rise',
    description: 'Effective cross-border duty hikes on semiconductors, autos, equipment, and retail goods.',
  },
  {
    key: 'domesticCapex',
    label: 'Domestic Capex Cycle',
    shortLabel: 'Capex',
    unit: '%',
    min: -10,
    max: 15,
    step: 0.5,
    defaultValue: 0,
    sigmaUnit: 5,
    positiveMeaning: 'Capex accelerates',
    description: 'Industrial, data center, power grid, and public infrastructure spending growth.',
  },
  {
    key: 'cpiInflation',
    label: 'CPI / Input Inflation',
    shortLabel: 'CPI',
    unit: '%',
    min: -2,
    max: 4,
    step: 0.2,
    defaultValue: 0,
    sigmaUnit: 1.5,
    positiveMeaning: 'Inflation rises',
    description: 'Headline wage, freight, and raw material inflation testing pricing power.',
  },
];

export type MacroShocks = Record<MacroFactorKey, number>;

export const ZERO_SHOCKS: MacroShocks = {
  usRates: 0,
  brentCrude: 0,
  usdLocalFx: 0,
  tradeTariffs: 0,
  domesticCapex: 0,
  cpiInflation: 0,
};

export interface MacroScenarioPreset {
  id: string;
  label: string;
  subtitle: string;
  shocks: MacroShocks;
}

export const SCENARIO_PRESETS: MacroScenarioPreset[] = [
  {
    id: 'fed-cuts',
    label: 'US Fed Cuts Rates -50 bps',
    subtitle: 'Easing yields, softer dollar, modest capex lift',
    shocks: {
      usRates: -50,
      brentCrude: 2,
      usdLocalFx: -1.5,
      tradeTariffs: 0,
      domesticCapex: 1.5,
      cpiInflation: 0.2,
    },
  },
  {
    id: 'oil-spike',
    label: 'Crude Oil Spikes +$20/bbl',
    subtitle: 'Supply crunch lifting energy and input inflation',
    shocks: {
      usRates: 20,
      brentCrude: 20,
      usdLocalFx: 1.0,
      tradeTariffs: 0,
      domesticCapex: -1.0,
      cpiInflation: 1.4,
    },
  },
  {
    id: 'tariffs-escalate',
    label: 'Trade Tariffs Escalate',
    subtitle: '+15% cross-border duties, supply-chain inflation',
    shocks: {
      usRates: 15,
      brentCrude: -3,
      usdLocalFx: 2.5,
      tradeTariffs: 15,
      domesticCapex: -2.0,
      cpiInflation: 1.2,
    },
  },
  {
    id: 'usd-weakens',
    label: 'USD Weakens -4%',
    subtitle: 'Export translation tailwind, commodity reflation',
    shocks: {
      usRates: -25,
      brentCrude: 5,
      usdLocalFx: -4,
      tradeTariffs: 0,
      domesticCapex: 1.0,
      cpiInflation: 0.6,
    },
  },
];

export type OutlookStance = 'TAILWIND' | 'NEUTRAL' | 'HEADWIND';

export interface GroundingSource {
  title: string;
  url: string;
}

export interface CausalChain {
  macroEvent: string;
  transmission: string;
  impact: string;
}

export interface ValueChainStage {
  headline: string;
  summary: string;
  metrics: Array<{ label: string; value: string }>;
  filingEvidence: string;
}

export interface CompanyResearch {
  ticker: string;
  name: string;
  sector: string;
  subIndustry: string;
  currency: string;
  attribution: {
    sectorPct: number;
    macroPct: number;
    stockQualityPct: number;
  };
  valueChain: {
    upstream: ValueChainStage;
    operations: ValueChainStage;
    downstream: ValueChainStage;
    regulatoryFx: ValueChainStage;
  };
  macroBetas: MacroShocks;
  outlook: {
    stance: OutlookStance;
    horizon: string;
    guidanceSummary: string;
    sources: GroundingSource[];
    causalChains: CausalChain[];
    lastQuarterLabel: string;
  };
  annualReportVerified: boolean;
  annualReportHighlights: Array<{
    section: string;
    quote: string;
    metric: string;
  }>;
  researchSource: 'seed' | 'gemini_search' | 'annual_report_pdf';
  researchedAt: string;
}

export interface PortfolioInputEntry {
  id: string;
  name: string;
  ticker: string;
  type: 'Stock' | 'Mutual Fund';
  value: number;
  inputMode: 'value' | 'weight';
}

export interface FundHoldingComponent {
  ticker: string;
  name: string;
  sector: string;
  weightInFundPct: number;
}

export interface FundBreakdown {
  fundTicker: string;
  fundName: string;
  portfolioWeightPct: number;
  asOfDate: string;
  holdings: FundHoldingComponent[];
  sources: GroundingSource[];
  note: string;
}

export interface LookThroughHolding {
  ticker: string;
  name: string;
  sector: string;
  directWeightPct: number;
  indirectWeightPct: number;
  totalWeightPct: number;
  fundSources: Array<{
    fundTicker: string;
    fundName: string;
    contributionPct: number;
  }>;
}

export interface SavedPortfolio {
  id: string;
  name: string;
  rawEntries: PortfolioInputEntry[];
  lookThrough: LookThroughHolding[];
  fundBreakdowns: FundBreakdown[];
  updatedAt: string;
}

export interface ConcentrationFlag {
  id: string;
  kind: 'sector' | 'macro';
  title: string;
  factorKey?: MacroFactorKey;
  direction?: 'rises' | 'falls';
  affectedWeightPct: number;
  estimatedDragPct: number;
  exposedTickers: string[];
  severity: 'critical' | 'elevated';
  summary: string;
}

export interface CounterWeightSuggestion {
  id: string;
  targetIssue: string;
  sector: string;
  valueChainProfile: string;
  exampleTickers: string[];
  suggestedWeightPct: number;
  rationale: string;
  inverseFactor: MacroFactorKey;
}

export const FACTOR_LABELS: Record<MacroFactorKey, { label: string; short: string; unit: string }> = {
  usRates: { label: 'US Interest Rates', short: 'Rates', unit: 'bps' },
  brentCrude: { label: 'Brent Crude Oil', short: 'Crude Oil', unit: '$/bbl' },
  usdLocalFx: { label: 'USD / Local FX', short: 'USD/FX', unit: '%' },
  tradeTariffs: { label: 'Global Trade Tariffs', short: 'Tariffs', unit: '%' },
  domesticCapex: { label: 'Domestic Capex Cycle', short: 'Capex', unit: '%' },
  cpiInflation: { label: 'CPI / Input Inflation', short: 'CPI', unit: '%' },
};
