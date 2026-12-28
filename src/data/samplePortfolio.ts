import type {
  CompanyResearch,
  FundBreakdown,
  PortfolioInputEntry,
} from '../types/macro';
import { buildLookThroughFromEntries } from '../lib/analytics';

export const SAMPLE_PORTFOLIO_NAME = 'Core Growth & Index (Sample)';

export const SAMPLE_RAW_ENTRIES: PortfolioInputEntry[] = [
  { id: 'e1', ticker: 'NVDA', name: 'NVIDIA Corp', type: 'Stock', value: 18500, inputMode: 'value' },
  { id: 'e2', ticker: 'MSFT', name: 'Microsoft Corp', type: 'Stock', value: 14000, inputMode: 'value' },
  { id: 'e3', ticker: 'AAPL', name: 'Apple Inc', type: 'Stock', value: 11500, inputMode: 'value' },
  { id: 'e4', ticker: 'AVGO', name: 'Broadcom Inc', type: 'Stock', value: 8000, inputMode: 'value' },
  { id: 'e5', ticker: 'JPM', name: 'JPMorgan Chase & Co', type: 'Stock', value: 9500, inputMode: 'value' },
  { id: 'e6', ticker: 'XOM', name: 'Exxon Mobil Corp', type: 'Stock', value: 6500, inputMode: 'value' },
  { id: 'e7', ticker: 'CAT', name: 'Caterpillar Inc', type: 'Stock', value: 6000, inputMode: 'value' },
  { id: 'e8', ticker: 'UNH', name: 'UnitedHealth Group', type: 'Stock', value: 6000, inputMode: 'value' },
  { id: 'e9', ticker: 'PG', name: 'Procter & Gamble Co', type: 'Stock', value: 5000, inputMode: 'value' },
  { id: 'e10', ticker: 'TSLA', name: 'Tesla Inc', type: 'Stock', value: 4500, inputMode: 'value' },
  {
    id: 'e11',
    ticker: 'VFIAX',
    name: 'Vanguard 500 Index Fund Admiral',
    type: 'Mutual Fund',
    value: 16500,
    inputMode: 'value',
  },
  {
    id: 'e12',
    ticker: 'FBGRX',
    name: 'Fidelity Blue Chip Growth Fund',
    type: 'Mutual Fund',
    value: 14000,
    inputMode: 'value',
  },
];

export const SAMPLE_FUND_BREAKDOWNS: FundBreakdown[] = [
  {
    fundTicker: 'VFIAX',
    fundName: 'Vanguard 500 Index Fund Admiral',
    portfolioWeightPct: 13.75,
    asOfDate: 'Illustrative top-holdings baseline',
    note: 'Top disclosed equity sleeve normalized across fund equity exposure for overlap audit. Click "Refresh Fund" to re-ground via Google Search.',
    sources: [
      {
        title: 'Vanguard VFIAX Portfolio Profile',
        url: 'https://investor.vanguard.com/investment-products/mutual-funds/profile/vfiax',
      },
    ],
    holdings: [
      { ticker: 'AAPL', name: 'Apple Inc', sector: 'Technology', weightInFundPct: 17.5 },
      { ticker: 'MSFT', name: 'Microsoft Corp', sector: 'Technology', weightInFundPct: 17.0 },
      { ticker: 'NVDA', name: 'NVIDIA Corp', sector: 'Technology', weightInFundPct: 16.5 },
      { ticker: 'AMZN', name: 'Amazon.com Inc', sector: 'Consumer Discretionary', weightInFundPct: 10.5 },
      { ticker: 'AVGO', name: 'Broadcom Inc', sector: 'Technology', weightInFundPct: 5.8 },
      { ticker: 'JPM', name: 'JPMorgan Chase & Co', sector: 'Financials', weightInFundPct: 6.2 },
      { ticker: 'UNH', name: 'UnitedHealth Group', sector: 'Healthcare', weightInFundPct: 5.5 },
      { ticker: 'XOM', name: 'Exxon Mobil Corp', sector: 'Energy', weightInFundPct: 4.5 },
      { ticker: 'PG', name: 'Procter & Gamble Co', sector: 'Consumer Staples', weightInFundPct: 4.0 },
      { ticker: 'TSLA', name: 'Tesla Inc', sector: 'Consumer Discretionary', weightInFundPct: 4.5 },
      { ticker: 'CAT', name: 'Caterpillar Inc', sector: 'Industrials', weightInFundPct: 3.0 },
      { ticker: 'LLY', name: 'Eli Lilly & Co', sector: 'Healthcare', weightInFundPct: 5.0 },
    ],
  },
  {
    fundTicker: 'FBGRX',
    fundName: 'Fidelity Blue Chip Growth Fund',
    portfolioWeightPct: 11.67,
    asOfDate: 'Illustrative top-holdings baseline',
    note: 'Concentrated large-cap growth sleeve showing overlapping AI/megacap tech exposure with direct holdings.',
    sources: [
      {
        title: 'Fidelity FBGRX Fund Research',
        url: 'https://fundresearch.fidelity.com/mutual-funds/summary/316389303',
      },
    ],
    holdings: [
      { ticker: 'NVDA', name: 'NVIDIA Corp', sector: 'Technology', weightInFundPct: 24.0 },
      { ticker: 'AAPL', name: 'Apple Inc', sector: 'Technology', weightInFundPct: 16.5 },
      { ticker: 'MSFT', name: 'Microsoft Corp', sector: 'Technology', weightInFundPct: 15.0 },
      { ticker: 'AMZN', name: 'Amazon.com Inc', sector: 'Consumer Discretionary', weightInFundPct: 14.0 },
      { ticker: 'TSLA', name: 'Tesla Inc', sector: 'Consumer Discretionary', weightInFundPct: 9.0 },
      { ticker: 'AVGO', name: 'Broadcom Inc', sector: 'Technology', weightInFundPct: 8.5 },
      { ticker: 'LLY', name: 'Eli Lilly & Co', sector: 'Healthcare', weightInFundPct: 8.0 },
      { ticker: 'META', name: 'Meta Platforms Inc', sector: 'Communication Services', weightInFundPct: 5.0 },
    ],
  },
];

export const SEED_COMPANIES: Record<string, CompanyResearch> = {
  NVDA: {
    ticker: 'NVDA',
    name: 'NVIDIA Corp',
    sector: 'Technology',
    subIndustry: 'Semiconductors & AI Compute',
    currency: 'USD',
    attribution: { sectorPct: 44, macroPct: 24, stockQualityPct: 32 },
    valueChain: {
      upstream: {
        headline: 'Leading-Edge Foundry & HBM Memory',
        summary: 'Fabless design relies heavily on TSMC 4nm/3nm wafer starts, CoWoS advanced packaging, and SK Hynix/Micron HBM3e stacks.',
        metrics: [
          { label: 'Foundry & HBM COGS', value: '~68% of COGS' },
          { label: 'R&D / OpEx', value: '~11% of Rev' },
        ],
        filingEvidence: '10-K highlights single-region foundry concentration in Taiwan and multi-billion non-cancelable supply commitments.',
      },
      operations: {
        headline: 'Packaging Bottlenecks & Rack Integration',
        summary: 'Shipment velocity governed by CoWoS interposer capacity, liquid-cooling readiness, and hyperscaler data center power permits.',
        metrics: [
          { label: 'Gross Margin', value: '~73–75%' },
          { label: 'Foundry Lead Time', value: '26–38 weeks' },
        ],
        filingEvidence: 'Annual filing notes transition ramp from Hopper to Blackwell increases rack assembly complexity and working capital.',
      },
      downstream: {
        headline: 'Hyperscaler & Sovereign AI Capex',
        summary: 'Data Center segment drives >85% of revenue across cloud titans, enterprise AI clusters, and sovereign buildouts.',
        metrics: [
          { label: 'Top 4 Customers', value: '~42% of Rev' },
          { label: 'US / Non-US Split', value: '47% / 53%' },
        ],
        filingEvidence: 'Revenue concentrated in North America, Singapore billing hub, Taiwan ODM partners, and Europe.',
      },
      regulatoryFx: {
        headline: 'Export Controls & Duration Sensitivity',
        summary: 'US BIS licensing curbs restrict frontier GPU shipments to China; equity valuation multiple is highly sensitive to long-end rates.',
        metrics: [
          { label: 'China Direct Cap', value: 'Restricted' },
          { label: 'USD Billing Share', value: '~98% USD' },
        ],
        filingEvidence: 'Risk factors emphasize evolving export rules, bilateral semiconductor tariffs, and IP litigation exposure.',
      },
    },
    macroBetas: {
      usRates: -0.62,
      brentCrude: -0.14,
      usdLocalFx: -0.22,
      tradeTariffs: -0.68,
      domesticCapex: 0.85,
      cpiInflation: -0.26,
    },
    outlook: {
      stance: 'TAILWIND',
      horizon: '6–12 Months',
      lastQuarterLabel: 'Recent Concall Baseline',
      guidanceSummary: 'Hyperscaler AI infrastructure capex remains elevated with strong multi-quarter rack demand, though gross margins face mild mix pressure during next-gen platform ramps and export rule scrutiny.',
      sources: [
        { title: 'NVIDIA Investor Relations', url: 'https://investor.nvidia.com' },
        { title: 'SEC EDGAR 10-K Filings', url: 'https://www.sec.gov/edgar/browse/?CIK=0001045810' },
      ],
      causalChains: [
        {
          macroEvent: 'IF US semiconductor & Taiwan tariffs escalate +15%',
          transmission: 'Higher landed cost on imported wafers/assemblies squeezes OEM system budgets and pressures pass-through',
          impact: 'Estimated -250 to -400 bps gross margin / order timing risk',
        },
        {
          macroEvent: 'IF hyperscaler & domestic data center capex accelerates +5%',
          transmission: 'Accelerated cluster upgrades sustain pricing power and full CoWoS packaging utilization',
          impact: 'Estimated +8% to +12% revenue upside to forward consensus',
        },
        {
          macroEvent: 'IF US 10Y Treasury yields rise +50 bps',
          transmission: 'Long-duration equity multiple compresses despite resilient near-term earnings visibility',
          impact: 'Estimated -4% to -6% valuation multiple headwind',
        },
      ],
    },
    annualReportVerified: false,
    annualReportHighlights: [],
    researchSource: 'seed',
    researchedAt: '2026-12-01T00:00:00Z',
  },
  MSFT: {
    ticker: 'MSFT',
    name: 'Microsoft Corp',
    sector: 'Technology',
    subIndustry: 'Cloud Infrastructure & Enterprise Software',
    currency: 'USD',
    attribution: { sectorPct: 48, macroPct: 26, stockQualityPct: 26 },
    valueChain: {
      upstream: {
        headline: 'Data Center Energy, GPUs & Engineering Talent',
        summary: 'COGS dominated by cloud hardware depreciation, renewable/nuclear power contracts, and global engineering compensation.',
        metrics: [
          { label: 'Cloud Infra & Dep.', value: '~52% of COGS' },
          { label: 'Engineering & Sales', value: '~22% of Rev' },
        ],
        filingEvidence: '10-K notes sharply rising property & equipment depreciation tied to multi-year AI server life cycles.',
      },
      operations: {
        headline: 'Azure Region Power & Fiber Capacity',
        summary: 'Global availability zones constrained near-term by grid interconnection queues and custom silicon availability.',
        metrics: [
          { label: 'Operating Margin', value: '~44%' },
          { label: 'Capex Intensity', value: '~21% of Rev' },
        ],
        filingEvidence: 'Capex allocation skewed toward long-lived data center shells and short-lived GPU servers.',
      },
      downstream: {
        headline: 'Enterprise Recurring Licenses & Azure AI',
        summary: 'Diversified Fortune 500 SaaS seat base, commercial cloud contracts, and SMB productivity subscriptions.',
        metrics: [
          { label: 'Recurring Annuity', value: '>90% of Cloud' },
          { label: 'US / Non-US Split', value: '51% / 49%' },
        ],
        filingEvidence: 'Nearly half of revenue generated outside the United States creating moderate FX translation sensitivity.',
      },
      regulatoryFx: {
        headline: 'FX Translation & Antitrust Oversight',
        summary: 'Stronger USD trims reported international cloud growth; EU DMA and US FTC scrutiny on cloud bundling.',
        metrics: [
          { label: 'FX Impact / +4% USD', value: '~-1.8% Rev' },
          { label: 'Net Debt / Cash', value: 'Net Cash' },
        ],
        filingEvidence: 'Foreign exchange hedges cover only short-term rolling cash flows, leaving structural translation risk.',
      },
    },
    macroBetas: {
      usRates: -0.48,
      brentCrude: -0.10,
      usdLocalFx: -0.44,
      tradeTariffs: -0.25,
      domesticCapex: 0.65,
      cpiInflation: -0.15,
    },
    outlook: {
      stance: 'TAILWIND',
      horizon: '6–12 Months',
      lastQuarterLabel: 'Recent Concall Baseline',
      guidanceSummary: 'Azure cloud demand remains supply-constrained rather than demand-constrained, while enterprise software pricing power cushions modest depreciation headwinds from elevated data center capex.',
      sources: [
        { title: 'Microsoft Investor Relations', url: 'https://www.microsoft.com/en-us/Investor' },
        { title: 'SEC EDGAR 10-K Filings', url: 'https://www.sec.gov/edgar/browse/?CIK=0000789019' },
      ],
      causalChains: [
        {
          macroEvent: 'IF USD strengthens +4% against EUR/GBP/JPY',
          transmission: '49% non-US revenue translates into fewer reported dollars across Office 365 and Azure',
          impact: 'Estimated -150 to -200 bps top-line constant-currency gap',
        },
        {
          macroEvent: 'IF US Federal Reserve cuts rates -50 bps',
          transmission: 'Lower discount rate expands enterprise software multiples and unfreezes CIO discretionary IT budgets',
          impact: 'Estimated +3% to +5% valuation uplift',
        },
        {
          macroEvent: 'IF domestic grid power & capex supply accelerates +5%',
          transmission: 'Faster Azure data center commissioning relieves backlog and converts contracted RPO to revenue',
          impact: 'Estimated +100 to +180 bps cloud growth acceleration',
        },
      ],
    },
    annualReportVerified: false,
    annualReportHighlights: [],
    researchSource: 'seed',
    researchedAt: '2026-12-01T00:00:00Z',
  },
  AAPL: {
    ticker: 'AAPL',
    name: 'Apple Inc',
    sector: 'Technology',
    subIndustry: 'Consumer Hardware & Ecosystem Services',
    currency: 'USD',
    attribution: { sectorPct: 47, macroPct: 28, stockQualityPct: 25 },
    valueChain: {
      upstream: {
        headline: 'Asian Contract Assembly & Custom Silicon',
        summary: 'NAND/DRAM memory, OLED displays, titanium enclosures, and TSMC 3nm SoCs assembled largely via Foxconn/Pegatron in China and India.',
        metrics: [
          { label: 'Hardware BOM', value: '~62% of Prod Rev' },
          { label: 'China/Asia Assembly', value: '>80% of Units' },
        ],
        filingEvidence: '10-K explicitly notes most manufacturing is performed by outsourcing partners located primarily in Asia.',
      },
      operations: {
        headline: 'Supply Chain Diversification & Inventory Turns',
        summary: 'Ongoing assembly diversification into India and Vietnam reduces single-country concentration but carries dual-sourcing transition costs.',
        metrics: [
          { label: 'Services Margin', value: '~73–74%' },
          { label: 'Products Margin', value: '~36–37%' },
        ],
        filingEvidence: 'Working capital efficiency relies on just-in-time component staging across global freight lanes.',
      },
      downstream: {
        headline: 'Global Installed Base & App Store Services',
        summary: 'Over 2.2B active devices anchor recurring high-margin Services revenue, offsetting cyclical smartphone replacement lengths.',
        metrics: [
          { label: 'International Rev', value: '~58% of Total' },
          { label: 'Greater China Rev', value: '~17% of Total' },
        ],
        filingEvidence: 'Services represent ~24% of revenue yet contribute a much larger share of consolidated gross profit dollars.',
      },
      regulatoryFx: {
        headline: 'Tariff Risk & App Store Fee Scrutiny',
        summary: 'Acute exposure to US-China bilateral tariffs on consumer electronics plus EU DMA / DOJ antitrust pressure on ecosystem fees.',
        metrics: [
          { label: 'Tariff Exposure', value: 'High (China)' },
          { label: 'FX Sensitivity', value: '58% Non-US' },
        ],
        filingEvidence: '10-K warns tariff escalations could directly elevate landed hardware costs or reduce consumer upgrade demand.',
      },
    },
    macroBetas: {
      usRates: -0.42,
      brentCrude: -0.22,
      usdLocalFx: -0.55,
      tradeTariffs: -0.78,
      domesticCapex: 0.15,
      cpiInflation: -0.35,
    },
    outlook: {
      stance: 'NEUTRAL',
      horizon: '6–12 Months',
      lastQuarterLabel: 'Recent Concall Baseline',
      guidanceSummary: 'High-margin Services expansion provides steady earnings ballast, but hardware replacement velocity in China and bilateral tariff exposure cap near-term multiple expansion.',
      sources: [
        { title: 'Apple Investor Relations', url: 'https://investor.apple.com' },
        { title: 'SEC EDGAR 10-K Filings', url: 'https://www.sec.gov/edgar/browse/?CIK=0000320193' },
      ],
      causalChains: [
        {
          macroEvent: 'IF US-China import tariffs rise +15%',
          transmission: 'Direct import levy hits US-bound iPhone/Mac units unless exemptions are granted or assembly shifts rapidly',
          impact: 'Estimated -200 to -450 bps consolidated gross margin drag',
        },
        {
          macroEvent: 'IF USD strengthens +4% globally',
          transmission: '58% overseas revenue faces translation drag and forces higher local retail pricing that slows upgrades',
          impact: 'Estimated -220 bps reported revenue headwind',
        },
        {
          macroEvent: 'IF CPI inflation re-accelerates +1.5%',
          transmission: 'Memory/freight costs nudge up while stretched discretionary budgets lengthen device replacement cycles',
          impact: 'Estimated -1.5% to -3% hardware unit volume risk',
        },
      ],
    },
    annualReportVerified: false,
    annualReportHighlights: [],
    researchSource: 'seed',
    researchedAt: '2026-12-01T00:00:00Z',
  },
  AVGO: {
    ticker: 'AVGO',
    name: 'Broadcom Inc',
    sector: 'Technology',
    subIndustry: 'Custom AI ASICs & Infrastructure Software',
    currency: 'USD',
    attribution: { sectorPct: 48, macroPct: 26, stockQualityPct: 26 },
    valueChain: {
      upstream: {
        headline: 'Advanced Substrates, Optics & Foundry',
        summary: 'Custom XPUs and high-speed Ethernet switching silicon sourced from leading Asian foundries with tight ABF substrate allocation.',
        metrics: [
          { label: 'Semi Fab & Test', value: '~64% of COGS' },
          { label: 'Software OpEx', value: 'VMware integrated' },
        ],
        filingEvidence: '10-K notes non-cancelable purchase commitments and long-term supplier agreements for specialty optics.',
      },
      operations: {
        headline: 'Dual Engine: Silicon + Subscription Software',
        summary: 'Post-VMware integration shifts recurring infrastructure software toward ~40% of revenue, smoothing semiconductor cyclicality.',
        metrics: [
          { label: 'EBITDA Margin', value: '~61–64%' },
          { label: 'Debt Leverage', value: 'Elevated post-M&A' },
        ],
        filingEvidence: 'Floating-to-fixed debt refinancing schedule sensitive to benchmark Treasury yield curves.',
      },
      downstream: {
        headline: 'Cloud Networking, Telecom & Enterprise IT',
        summary: 'Deep multi-generation custom AI accelerator contracts with a small set of hyperscale customers plus global enterprise software.',
        metrics: [
          { label: 'AI Networking Share', value: 'Fastest driver' },
          { label: 'Top 5 Customers', value: '~35% of Rev' },
        ],
        filingEvidence: 'Broad geographic distribution through global OEM/ODM hubs across Asia-Pacific, US, and Europe.',
      },
      regulatoryFx: {
        headline: 'Cross-Border Supply & Debt Refinancing Rates',
        summary: 'High leverage following VMware acquisition adds interest-rate sensitivity alongside cross-border semiconductor trade rules.',
        metrics: [
          { label: 'Export Tariff Beta', value: 'Moderate-High' },
          { label: 'USD Billing', value: '~95% USD' },
        ],
        filingEvidence: 'Long-term debt maturities mean higher-for-longer yields modestly weigh on free cash flow conversion.',
      },
    },
    macroBetas: {
      usRates: -0.56,
      brentCrude: -0.10,
      usdLocalFx: -0.18,
      tradeTariffs: -0.58,
      domesticCapex: 0.78,
      cpiInflation: -0.18,
    },
    outlook: {
      stance: 'TAILWIND',
      horizon: '6–12 Months',
      lastQuarterLabel: 'Recent Concall Baseline',
      guidanceSummary: 'Custom AI silicon and 800G Ethernet switching backlog expand rapidly alongside steady VMware Cloud Foundation subscription conversions, while non-AI broadband recovers gradually.',
      sources: [
        { title: 'Broadcom Investor Relations', url: 'https://investors.broadcom.com' },
      ],
      causalChains: [
        {
          macroEvent: 'IF US Fed cuts rates -50 bps',
          transmission: 'Lowers refinancing cost on acquisition debt and boosts equity duration multiples',
          impact: 'Estimated +4% to +6% valuation tailwind',
        },
        {
          macroEvent: 'IF hyperscaler capex accelerates +5%',
          transmission: 'Expands custom ASIC wafer orders and high-margin AI networking switch shipments',
          impact: 'Estimated +6% to +9% semiconductor revenue lift',
        },
        {
          macroEvent: 'IF global tech tariffs escalate +15%',
          transmission: 'Raises landed component costs across ODM hubs in Taiwan and Malaysia',
          impact: 'Estimated -150 to -250 bps margin compression risk',
        },
      ],
    },
    annualReportVerified: false,
    annualReportHighlights: [],
    researchSource: 'seed',
    researchedAt: '2026-12-01T00:00:00Z',
  },
  JPM: {
    ticker: 'JPM',
    name: 'JPMorgan Chase & Co',
    sector: 'Financials',
    subIndustry: 'Diversified Money-Center Bank',
    currency: 'USD',
    attribution: { sectorPct: 52, macroPct: 30, stockQualityPct: 18 },
    valueChain: {
      upstream: {
        headline: 'Deposit Funding & Wholesale Capital Markets',
        summary: 'Core raw material is low-beta consumer and commercial deposits priced against Fed Funds and short-term Treasury bills.',
        metrics: [
          { label: 'Deposit Beta', value: 'Controlled / Low' },
          { label: 'Tech & Ops Spend', value: '~$17B / yr' },
        ],
        filingEvidence: '10-K details net interest income sensitivity table across parallel +100 / -100 bps rate curve shocks.',
      },
      operations: {
        headline: 'Fortress Balance Sheet & Credit Underwriting',
        summary: 'Scale advantage across Consumer Banking, Investment Banking, and Asset Management buffers localized credit normalization.',
        metrics: [
          { label: 'CET1 Capital Ratio', value: '~15.0%+' },
          { label: 'ROTCE Target', value: '~17%+' },
        ],
        filingEvidence: 'Regulatory stress-test capital buffers limit payout volatility during macro downturns.',
      },
      downstream: {
        headline: 'US Households, Corporates & Global Institutions',
        summary: 'Revenue balanced between net interest income (NII) and fee-based M&A, trading, card volume, and asset management fees.',
        metrics: [
          { label: 'US Revenue Share', value: '~77% Domestic' },
          { label: 'NII / Fee Split', value: '54% / 46%' },
        ],
        filingEvidence: 'Domestic US focus shields earnings from severe foreign-currency translation swings.',
      },
      regulatoryFx: {
        headline: 'Basel III Capital & Yield Curve Slope',
        summary: 'Moderately higher long-end yields widen lending spreads, though rapid rate spikes or recessionary unemployment raise credit loss provisions.',
        metrics: [
          { label: 'Rate Sensitivity', value: '+NII on firm curve' },
          { label: 'FX Exposure', value: 'Low (USD core)' },
        ],
        filingEvidence: 'Filing emphasizes Basel III endgame rule adjustments as a primary capital-return swing factor.',
      },
    },
    macroBetas: {
      usRates: 0.48,
      brentCrude: 0.08,
      usdLocalFx: 0.14,
      tradeTariffs: -0.18,
      domesticCapex: 0.52,
      cpiInflation: 0.12,
    },
    outlook: {
      stance: 'TAILWIND',
      horizon: '6–12 Months',
      lastQuarterLabel: 'Recent Concall Baseline',
      guidanceSummary: 'Investment banking pipelines and wealth management fees rebound while normalized net interest income remains resilient on sticky deposit balances.',
      sources: [
        { title: 'JPMorgan Chase Investor Relations', url: 'https://www.jpmorganchase.com/ir' },
      ],
      causalChains: [
        {
          macroEvent: 'IF US Treasury yields rise +50 bps',
          transmission: 'Reinvestment yields on maturing securities boost Net Interest Income faster than deposit betas rise',
          impact: 'Estimated +$2.5B to +$3.5B annualized NII tailwind',
        },
        {
          macroEvent: 'IF US Fed cuts aggressively -100 bps',
          transmission: 'Asset yield resets compress NII, partially offset by revitalized M&A and IPO underwriting fees',
          impact: 'Estimated -2% to -4% near-term EPS headwind',
        },
        {
          macroEvent: 'IF domestic corporate capex rises +5%',
          transmission: 'Higher commercial loan growth and debt issuance boost both lending and CIB advisory fees',
          impact: 'Estimated +3% to +5% fee & loan volume upside',
        },
      ],
    },
    annualReportVerified: false,
    annualReportHighlights: [],
    researchSource: 'seed',
    researchedAt: '2026-12-01T00:00:00Z',
  },
  XOM: {
    ticker: 'XOM',
    name: 'Exxon Mobil Corp',
    sector: 'Energy',
    subIndustry: 'Integrated Oil, Gas & Refining',
    currency: 'USD',
    attribution: { sectorPct: 50, macroPct: 34, stockQualityPct: 16 },
    valueChain: {
      upstream: {
        headline: 'Permian Basin, Guyana Offshore & LNG Reserves',
        summary: 'Advantaged low-breakeven barrels in Guyana and Permian shale lower lifting costs per barrel oil equivalent.',
        metrics: [
          { label: 'Breakeven Price', value: '<$35 /bbl (div.)' },
          { label: 'Capex Budget', value: '~$27–29B / yr' },
        ],
        filingEvidence: '10-K stresses structural cost savings exceeding $10B+ cumulative relative to 2019 baseline.',
      },
      operations: {
        headline: 'Refining Crack Spreads & Chemical Feedstocks',
        summary: 'Integrated downstream refineries and petrochemical crackers capture margin offsets when crude spreads shift.',
        metrics: [
          { label: 'Upstream Share', value: '~65% of Earnings' },
          { label: 'Refining Utilization', value: '~92%+' },
        ],
        filingEvidence: 'Pioneer integration deepens US shale logistics and pipeline takeaway control.',
      },
      downstream: {
        headline: 'Global Transportation Fuels & Plastics',
        summary: 'Sells refined diesel, jet fuel, LNG cargoes, and specialty chemicals globally with high real-asset inflation pass-through.',
        metrics: [
          { label: 'Oil Price Sensitivity', value: '+$5B+ / +$10 bbl' },
          { label: 'Global / US Split', value: '55% / 45%' },
        ],
        filingEvidence: 'Direct commodity realization provides an explicit portfolio hedge during geopolitical oil shocks.',
      },
      regulatoryFx: {
        headline: 'Carbon Policy & Commodity FX Linkage',
        summary: 'Exposed to windfall-tax politics, permitting regimes, and USD pricing (stronger USD historically dampens Brent slightly).',
        metrics: [
          { label: 'Net Debt / Capital', value: '<8% Low' },
          { label: 'Dividend Yield', value: '~3.3% Covered' },
        ],
        filingEvidence: 'Low balance-sheet leverage insulates cash returns from higher-for-longer Treasury rate environments.',
      },
    },
    macroBetas: {
      usRates: 0.24,
      brentCrude: 0.92,
      usdLocalFx: -0.25,
      tradeTariffs: -0.10,
      domesticCapex: 0.22,
      cpiInflation: 0.68,
    },
    outlook: {
      stance: 'NEUTRAL',
      horizon: '6–12 Months',
      lastQuarterLabel: 'Recent Concall Baseline',
      guidanceSummary: 'Volume growth in Guyana and the Permian boosts structural free cash flow even in range-bound Brent markets, though chemical and refining margins remain mid-cycle.',
      sources: [
        { title: 'ExxonMobil Investor Relations', url: 'https://investor.exxonmobil.com' },
      ],
      causalChains: [
        {
          macroEvent: 'IF Brent crude oil spikes +$20/bbl',
          transmission: 'Realized upstream barrel prices expand straight to cash flow above ~$35/bbl structural breakeven',
          impact: 'Estimated +18% to +25% annual EBITDA / FCF surge',
        },
        {
          macroEvent: 'IF CPI & energy inflation rises +1.5%',
          transmission: 'Real-asset cash flows re-price higher while low leverage avoids rising interest expense drag',
          impact: 'Estimated +4% to +7% relative equity outperformance',
        },
        {
          macroEvent: 'IF USD strengthens +4% against global peers',
          transmission: 'Dollar-denominated barrels become costlier for non-US buyers, modestly capping Brent demand',
          impact: 'Estimated -2% to -3% commodity revenue translation drag',
        },
      ],
    },
    annualReportVerified: false,
    annualReportHighlights: [],
    researchSource: 'seed',
    researchedAt: '2026-12-01T00:00:00Z',
  },
  CAT: {
    ticker: 'CAT',
    name: 'Caterpillar Inc',
    sector: 'Industrials',
    subIndustry: 'Heavy Machinery & Power Systems',
    currency: 'USD',
    attribution: { sectorPct: 50, macroPct: 28, stockQualityPct: 22 },
    valueChain: {
      upstream: {
        headline: 'Steel Plate, Castings, Engines & Freight',
        summary: 'COGS sensitive to domestic hot-rolled steel, copper wiring, hydraulic components, and trans-ocean container freight.',
        metrics: [
          { label: 'Materials & Steel', value: '~64% of COGS' },
          { label: 'Dealer Channel', value: 'Independent Global' },
        ],
        filingEvidence: '10-K details commodity input costs and dealer inventory adjustments as primary short-term profit levers.',
      },
      operations: {
        headline: 'Plant Utilization & Backlog Conversion',
        summary: 'Record Energy & Transportation generator backlog for data centers offsets softer global construction machinery orders.',
        metrics: [
          { label: 'Operating Margin', value: '~20%+' },
          { label: 'Services Share', value: '~30%+ Recurring' },
        ],
        filingEvidence: 'High aftermarket parts attachment softens earnings troughs during construction slowdowns.',
      },
      downstream: {
        headline: 'Infrastructure, Mining & Data Center Power',
        summary: 'End demand anchored by US fiscal infrastructure projects, copper/gold mining capex, and backup power turbines.',
        metrics: [
          { label: 'North America Rev', value: '~52% of Total' },
          { label: 'Asia-Pac / EAME', value: '~42% Combined' },
        ],
        filingEvidence: 'Cyclicality tied tightly to dealer restocking vs. destocking decisions.',
      },
      regulatoryFx: {
        headline: 'Steel Tariffs & Export Pricing',
        summary: 'Exposed to reciprocal industrial tariffs and stronger USD reducing competitiveness against Komatsu/Japanese peers.',
        metrics: [
          { label: 'Tariff Exposure', value: 'Moderate' },
          { label: 'FX Competitor Beta', value: 'JPY/EUR sensitive' },
        ],
        filingEvidence: '10-K flags Section 232/301 tariff cost fluctuations on imported steel sub-assemblies.',
      },
    },
    macroBetas: {
      usRates: -0.22,
      brentCrude: 0.25,
      usdLocalFx: -0.38,
      tradeTariffs: -0.45,
      domesticCapex: 0.88,
      cpiInflation: 0.08,
    },
    outlook: {
      stance: 'NEUTRAL',
      horizon: '6–12 Months',
      lastQuarterLabel: 'Recent Concall Baseline',
      guidanceSummary: 'Strong demand for standby power turbines serving AI data centers and resilient mining parts offset gradual normalization in North American dealer construction inventories.',
      sources: [
        { title: 'Caterpillar Investor Relations', url: 'https://investors.caterpillar.com' },
      ],
      causalChains: [
        {
          macroEvent: 'IF domestic infrastructure & capex cycle rises +5%',
          transmission: 'Dealer fleet orders and high-margin data center generator sales accelerate simultaneously',
          impact: 'Estimated +7% to +11% operating profit upside',
        },
        {
          macroEvent: 'IF global trade tariffs escalate +15%',
          transmission: 'Imported steel components inflate build cost while export machinery faces retaliatory duties',
          impact: 'Estimated -150 to -280 bps margin pressure',
        },
        {
          macroEvent: 'IF Brent crude rises +$20/bbl',
          transmission: 'Upstream oil & gas compression equipment orders pick up across Energy & Transportation',
          impact: 'Estimated +2% to +4% segment demand cushion',
        },
      ],
    },
    annualReportVerified: false,
    annualReportHighlights: [],
    researchSource: 'seed',
    researchedAt: '2026-12-01T00:00:00Z',
  },
  UNH: {
    ticker: 'UNH',
    name: 'UnitedHealth Group',
    sector: 'Healthcare',
    subIndustry: 'Managed Care & Health Services (Optum)',
    currency: 'USD',
    attribution: { sectorPct: 50, macroPct: 18, stockQualityPct: 32 },
    valueChain: {
      upstream: {
        headline: 'Medical Utilization & Pharmacy Claims',
        summary: 'Primary cost driver is medical care ratio (MCR): inpatient hospital rates, outpatient procedures, and specialty drug rebates.',
        metrics: [
          { label: 'Medical Care Ratio', value: '~84–85%' },
          { label: 'Operating Costs', value: '~13% of Rev' },
        ],
        filingEvidence: '10-K stresses actuarial pricing lag when hospital utilization trends surprise above annual bid assumptions.',
      },
      operations: {
        headline: 'Vertically Integrated Optum Care Delivery',
        summary: 'Integration between UnitedHealthcare insurance premiums and Optum Rx/Health clinics captures medical margin internally.',
        metrics: [
          { label: 'US Revenue Share', value: '>97% Domestic' },
          { label: 'Optum Mix', value: '~45% of Op. Earn.' },
        ],
        filingEvidence: 'Massive claims data scale stabilizes risk-adjustment modeling across Medicare Advantage and commercial pools.',
      },
      downstream: {
        headline: 'Employers, Seniors (Medicare) & Medicaid',
        summary: 'Inelastic healthcare demand across 50M+ members produces defensive revenue insulated from trade wars and oil spikes.',
        metrics: [
          { label: 'Tariff Exposure', value: 'Minimal' },
          { label: 'FX Exposure', value: 'Minimal (USD)' },
        ],
        filingEvidence: 'Non-discretionary billing contracts insulate top line from manufacturing recessions.',
      },
      regulatoryFx: {
        headline: 'CMS Reimbursement & PBM Policy Oversight',
        summary: 'Primary idiosyncratic risk is federal Medicare Advantage rate notices and pharmacy benefit manager legislation.',
        metrics: [
          { label: 'Float Investment', value: '+Higher Yields' },
          { label: 'Policy Risk', value: 'High (US CMS)' },
        ],
        filingEvidence: 'Short-duration fixed-income float portfolio modestly benefits from firmer Treasury yields.',
      },
    },
    macroBetas: {
      usRates: 0.14,
      brentCrude: 0.05,
      usdLocalFx: 0.18,
      tradeTariffs: 0.12,
      domesticCapex: 0.05,
      cpiInflation: -0.18,
    },
    outlook: {
      stance: 'NEUTRAL',
      horizon: '6–12 Months',
      lastQuarterLabel: 'Recent Concall Baseline',
      guidanceSummary: 'Defensive domestic enrollment and Optum growth anchor stability, though elevated senior outpatient utilization and CMS reimbursement tightening keep margins disciplined.',
      sources: [
        { title: 'UnitedHealth Group Investor Relations', url: 'https://www.unitedhealthgroup.com/investors.html' },
      ],
      causalChains: [
        {
          macroEvent: 'IF global trade tariffs escalate +15%',
          transmission: '97%+ domestic healthcare service model bypasses physical import duties and attracts defensive flows',
          impact: 'Estimated +1% to +3% relative portfolio ballast',
        },
        {
          macroEvent: 'IF healthcare wage & CPI inflation rises +1.5%',
          transmission: 'Hospital contract renewals outpace annual fixed Medicare Advantage premium resets',
          impact: 'Estimated -40 to -80 bps MCR compression until next bid cycle',
        },
        {
          macroEvent: 'IF US Treasury yields rise +50 bps',
          transmission: 'Higher reinvestment yields on insurance reserves partially offset corporate debt cost',
          impact: 'Estimated +0.5% to +1.5% net investment income lift',
        },
      ],
    },
    annualReportVerified: false,
    annualReportHighlights: [],
    researchSource: 'seed',
    researchedAt: '2026-12-01T00:00:00Z',
  },
  PG: {
    ticker: 'PG',
    name: 'Procter & Gamble Co',
    sector: 'Consumer Staples',
    subIndustry: 'Household & Personal Care Products',
    currency: 'USD',
    attribution: { sectorPct: 52, macroPct: 24, stockQualityPct: 24 },
    valueChain: {
      upstream: {
        headline: 'Resins, Pulp, Surfactants & Freight',
        summary: 'COGS includes petrochemical plastics, paper pulp, agricultural oils, and global consumer-goods trucking/rail.',
        metrics: [
          { label: 'Commodities/COGS', value: '~48% of Rev' },
          { label: 'Advertising Spend', value: '~10% of Rev' },
        ],
        filingEvidence: '10-K quantifies annual commodity and freight cost baskets alongside FX translation sensitivities.',
      },
      operations: {
        headline: 'Global Category Scale & Productivity Savings',
        summary: 'Automated manufacturing footprints and SKU optimization drive $1.5B+ annual gross productivity offsets.',
        metrics: [
          { label: 'Gross Margin', value: '~51–52%' },
          { label: 'FCF Productivity', value: '>95% of Net Inc.' },
        ],
        filingEvidence: 'Balanced regional production hubs locate most bottling close to end-demand retailers.',
      },
      downstream: {
        headline: 'Everyday Essential Retail Channels',
        summary: 'Inelastic demand across fabric care, diapers, oral care, and grooming sold through big-box, pharmacy, and e-commerce.',
        metrics: [
          { label: 'North America Rev', value: '~50% of Total' },
          { label: 'International Rev', value: '~50% of Total' },
        ],
        filingEvidence: 'Brand equity enables disciplined price-mix adjustments within 1–2 quarters of input inflation.',
      },
      regulatoryFx: {
        headline: 'FX Translation & Dividend Bond Proxy',
        summary: '50% overseas revenue exposes EPS to USD strength; defensive yield profile competes lightly with rising Treasury rates.',
        metrics: [
          { label: 'Tariff Impact', value: 'Low (local plants)' },
          { label: 'Pricing Power', value: 'Strong Branded' },
        ],
        filingEvidence: 'Steady dividend growth history limits peak drawdown during growth/tech selloffs.',
      },
    },
    macroBetas: {
      usRates: -0.18,
      brentCrude: -0.32,
      usdLocalFx: -0.45,
      tradeTariffs: -0.12,
      domesticCapex: 0.02,
      cpiInflation: 0.22,
    },
    outlook: {
      stance: 'TAILWIND',
      horizon: '6–12 Months',
      lastQuarterLabel: 'Recent Concall Baseline',
      guidanceSummary: 'Benign pulp and freight trends alongside disciplined category innovation support balanced volume recovery and healthy gross margin reinvestment across North America and Europe.',
      sources: [
        { title: 'Procter & Gamble Investor Relations', url: 'https://www.pginvestor.com' },
      ],
      causalChains: [
        {
          macroEvent: 'IF Brent crude oil spikes +$20/bbl',
          transmission: 'Petrochemical packaging resins and outbound trucking freight inflate COGS before price increases land',
          impact: 'Estimated -90 to -150 bps gross margin lag over 2 quarters',
        },
        {
          macroEvent: 'IF USD weakens -4% against EUR/JPY',
          transmission: '50% international consumer revenue translates favorably into higher reported USD EPS',
          impact: 'Estimated +2% to +3.5% reported EPS tailwind',
        },
        {
          macroEvent: 'IF CPI input inflation rises moderately +1.5%',
          transmission: 'Branded staples pass through disciplined list price hikes faster than discretionary peers',
          impact: 'Estimated +1% to +2% relative defensive margin gain',
        },
      ],
    },
    annualReportVerified: false,
    annualReportHighlights: [],
    researchSource: 'seed',
    researchedAt: '2026-12-01T00:00:00Z',
  },
  TSLA: {
    ticker: 'TSLA',
    name: 'Tesla Inc',
    sector: 'Consumer Discretionary',
    subIndustry: 'Electric Vehicles, Storage & Autonomy',
    currency: 'USD',
    attribution: { sectorPct: 40, macroPct: 26, stockQualityPct: 34 },
    valueChain: {
      upstream: {
        headline: 'Lithium, Cathode Cells & Gigacasting Aluminum',
        summary: 'Battery packs represent largest single BOM component alongside semiconductor compute boards, steel, and aluminum.',
        metrics: [
          { label: 'Battery Cell Share', value: '~30–35% of Vehicle' },
          { label: 'Auto COGS/Unit', value: 'Declining YoY' },
        ],
        filingEvidence: '10-K details reliance on global lithium/nickel contracts and joint-venture cell manufacturing lines.',
      },
      operations: {
        headline: 'Factory Utilization & Auto Gross Margin',
        summary: 'High fixed depreciation across Fremont, Shanghai, Berlin, and Texas Gigafactories amplifies operating leverage on unit volumes.',
        metrics: [
          { label: 'Energy Growth', value: 'High-Margin Surge' },
          { label: 'China Plant Role', value: 'Major Export Hub' },
        ],
        filingEvidence: 'Inventory price adjustments directly impact quarterly automotive gross margin excluding credits.',
      },
      downstream: {
        headline: 'Rate-Sensitive Auto Buyers & Utility Storage',
        summary: 'Financed consumer vehicle demand responds sharply to auto loan APRs; Megapack grid batteries grow independently.',
        metrics: [
          { label: 'US / China / RoW', value: '48% / 22% / 30%' },
          { label: 'EV Tax Credits', value: 'Policy Sensitive' },
        ],
        filingEvidence: 'Higher consumer financing rates depress monthly payment affordability unless subsidized.',
      },
      regulatoryFx: {
        headline: 'Tariffs, EV Subsidies & Auto Loan Rates',
        summary: 'Exposed to US/EU/China tariff friction, potential federal EV tax-credit changes, and sharp equity-duration rate swings.',
        metrics: [
          { label: 'Rate Sensitivity', value: 'Very High' },
          { label: 'Oil Substitution', value: 'Positive hedge' },
        ],
        filingEvidence: 'International sales subject to local currency swings and cross-border battery material compliance.',
      },
    },
    macroBetas: {
      usRates: -0.74,
      brentCrude: 0.34,
      usdLocalFx: -0.32,
      tradeTariffs: -0.62,
      domesticCapex: 0.38,
      cpiInflation: -0.42,
    },
    outlook: {
      stance: 'HEADWIND',
      horizon: '6–12 Months',
      lastQuarterLabel: 'Recent Concall Baseline',
      guidanceSummary: 'Grid-scale Energy Storage (Megapack) provides strong margin expansion, while core EV automotive margins navigate elevated financing rates, global price competition, and trade tariff uncertainty.',
      sources: [
        { title: 'Tesla Investor Relations', url: 'https://ir.tesla.com' },
      ],
      causalChains: [
        {
          macroEvent: 'IF US Fed cuts rates -50 bps',
          transmission: 'Lower auto loan APRs restore monthly payment affordability and lift long-duration EV/autonomy multiples',
          impact: 'Estimated +6% to +10% order & valuation tailwind',
        },
        {
          macroEvent: 'IF trade tariffs escalate +15%',
          transmission: 'Battery precursor minerals and cross-border sub-assemblies inflate BOM cost in North America & Europe',
          impact: 'Estimated -200 to -350 bps automotive gross margin headwind',
        },
        {
          macroEvent: 'IF Brent crude oil spikes +$20/bbl',
          transmission: 'Higher gasoline prices improve total cost of ownership economics for electric vehicle switching',
          impact: 'Estimated +2% to +4% incremental EV demand pull',
        },
      ],
    },
    annualReportVerified: false,
    annualReportHighlights: [],
    researchSource: 'seed',
    researchedAt: '2026-12-01T00:00:00Z',
  },
  AMZN: {
    ticker: 'AMZN',
    name: 'Amazon.com Inc',
    sector: 'Consumer Discretionary',
    subIndustry: 'Cloud (AWS) & Global E-Commerce',
    currency: 'USD',
    attribution: { sectorPct: 45, macroPct: 26, stockQualityPct: 29 },
    valueChain: {
      upstream: {
        headline: 'Fulfillment Labor, Jet/Road Freight & AI Capex',
        summary: 'Dual cost base spanning warehouse staffing/shipping diesel on the retail side and GPU/power depreciation inside AWS.',
        metrics: [
          { label: 'Fulfillment & Ship', value: '~30% of Net Sales' },
          { label: 'AWS Capex', value: 'Elevated Multi-Yr' },
        ],
        filingEvidence: '10-K highlights regionalized US fulfillment network reducing average package travel distance.',
      },
      operations: {
        headline: 'AWS Margin Engine & High-Margin Ads',
        summary: 'Advertising and AWS account for the majority of consolidated operating profit while stabilizing retail volatility.',
        metrics: [
          { label: 'AWS Op. Margin', value: '~35%+' },
          { label: 'Third-Party Mix', value: '>60% of Units' },
        ],
        filingEvidence: 'High third-party seller share shifts direct inventory risk away from Amazon balance sheet.',
      },
      downstream: {
        headline: 'Consumer Retail & Enterprise Cloud Budgets',
        summary: 'North American Prime households drive steady retail spend; global enterprises migrate workloads to AWS Bedrock/cloud.',
        metrics: [
          { label: 'US / Non-US Split', value: '69% / 31%' },
          { label: 'Ads Revenue', value: 'High Growth' },
        ],
        filingEvidence: 'Imported third-party merchant goods create indirect exposure to retail import tariffs.',
      },
      regulatoryFx: {
        headline: 'Parcel Import Tariffs & Antitrust',
        summary: 'De minimis and China import tariffs could lift third-party marketplace prices; moderate FX and rate duration sensitivity.',
        metrics: [
          { label: 'Fuel/Freight Beta', value: 'Moderate Neg.' },
          { label: 'Net Leverage', value: 'Conservative' },
        ],
        filingEvidence: 'Disclosures cite rising fuel surcharges and customs changes as watchpoints for Prime margins.',
      },
    },
    macroBetas: {
      usRates: -0.52,
      brentCrude: -0.35,
      usdLocalFx: -0.26,
      tradeTariffs: -0.48,
      domesticCapex: 0.56,
      cpiInflation: -0.28,
    },
    outlook: {
      stance: 'TAILWIND',
      horizon: '6–12 Months',
      lastQuarterLabel: 'Recent Concall Baseline',
      guidanceSummary: 'AWS revenue re-acceleration, high-margin sponsored ads, and regionalized fulfillment cost efficiencies expand operating income faster than top-line retail sales.',
      sources: [
        { title: 'Amazon Investor Relations', url: 'https://ir.aboutamazon.com' },
      ],
      causalChains: [
        {
          macroEvent: 'IF Brent crude oil spikes +$20/bbl',
          transmission: 'Diesel and air-cargo fuel surcharges increase retail fulfillment cost per shipped unit',
          impact: 'Estimated -80 to -140 bps North America retail margin drag',
        },
        {
          macroEvent: 'IF enterprise cloud capex rises +5%',
          transmission: 'Stronger AWS utilization offsets depreciation from custom Trainium and GPU deployments',
          impact: 'Estimated +3% to +6% consolidated operating income lift',
        },
        {
          macroEvent: 'IF import tariffs rise +15%',
          transmission: 'Higher landed costs for third-party Chinese sellers slow discretionary basket sizes',
          impact: 'Estimated -1.5% to -3% retail GMV growth pressure',
        },
      ],
    },
    annualReportVerified: false,
    annualReportHighlights: [],
    researchSource: 'seed',
    researchedAt: '2026-12-01T00:00:00Z',
  },
  LLY: {
    ticker: 'LLY',
    name: 'Eli Lilly & Co',
    sector: 'Healthcare',
    subIndustry: 'Innovative Pharmaceuticals',
    currency: 'USD',
    attribution: { sectorPct: 44, macroPct: 16, stockQualityPct: 40 },
    valueChain: {
      upstream: {
        headline: 'Biologics API & Sterile Fill-Finish Capacity',
        summary: 'Specialty peptide API synthesis and sterile auto-injector manufacturing demand multi-billion dollar US/European plants.',
        metrics: [
          { label: 'Gross Margin', value: '~80–82%' },
          { label: 'R&D Spend', value: '~25% of Rev' },
        ],
        filingEvidence: '10-K details accelerated multi-year capex expansion in Indiana, North Carolina, and Ireland.',
      },
      operations: {
        headline: 'GLP-1 Supply Ramp & Patent Protection',
        summary: 'Growth paced by sterile pen capacity expansions rather than end-market patient demand.',
        metrics: [
          { label: 'US Revenue Share', value: '~67% Domestic' },
          { label: 'Patent Runway', value: 'Long (2036+)' },
        ],
        filingEvidence: 'High gross margin absorbs moderate freight, energy, and chemical inflation effortlessly.',
      },
      downstream: {
        headline: 'Obesity, Diabetes, Oncology & Immunology',
        summary: 'Inelastic metabolic demand insulated from consumer downturns, oil shocks, and global industrial cycles.',
        metrics: [
          { label: 'Tariff Risk', value: 'Low-Moderate' },
          { label: 'Pricing Power', value: 'Very High' },
        ],
        filingEvidence: 'Payer formulary negotiations and commercial insurance coverage drive volume access.',
      },
      regulatoryFx: {
        headline: 'Drug Pricing Policy & Rate Multiple',
        summary: 'Premium forward P/E valuation introduces moderate Treasury rate duration sensitivity alongside IRA pricing reviews.',
        metrics: [
          { label: 'Rate Multiple Beta', value: 'Moderate Neg.' },
          { label: 'FX Share', value: '~33% Non-US' },
        ],
        filingEvidence: 'Low macro cyclicality makes pharma a strong idiosyncratic diversifier against Tech & Industrials.',
      },
    },
    macroBetas: {
      usRates: -0.28,
      brentCrude: 0.04,
      usdLocalFx: -0.18,
      tradeTariffs: -0.10,
      domesticCapex: 0.14,
      cpiInflation: 0.06,
    },
    outlook: {
      stance: 'TAILWIND',
      horizon: '6–12 Months',
      lastQuarterLabel: 'Recent Concall Baseline',
      guidanceSummary: 'New sterile manufacturing lines unlock incremental GLP-1 supply to meet persistent global demand while pipeline catalysts diversify long-term revenue.',
      sources: [
        { title: 'Eli Lilly Investor Relations', url: 'https://investor.lilly.com' },
      ],
      causalChains: [
        {
          macroEvent: 'IF global trade tariffs escalate +15%',
          transmission: 'Expanding domestic US sterile plants and 80%+ gross margins buffer localized cross-border input costs',
          impact: 'Estimated minimal (<40 bps) operating margin drag',
        },
        {
          macroEvent: 'IF US Treasury yields rise +50 bps',
          transmission: 'Premium growth multiple compresses moderately despite unchanged earnings trajectory',
          impact: 'Estimated -2.5% to -4% valuation headwind',
        },
        {
          macroEvent: 'IF CPI input inflation rises +1.5%',
          transmission: 'Patented therapy demand remains inelastic with low physical input cost ratio',
          impact: 'Estimated neutral to +1% relative outperformance',
        },
      ],
    },
    annualReportVerified: false,
    annualReportHighlights: [],
    researchSource: 'seed',
    researchedAt: '2026-12-01T00:00:00Z',
  },
  META: {
    ticker: 'META',
    name: 'Meta Platforms Inc',
    sector: 'Communication Services',
    subIndustry: 'Digital Advertising & AI Platforms',
    currency: 'USD',
    attribution: { sectorPct: 46, macroPct: 26, stockQualityPct: 28 },
    valueChain: {
      upstream: {
        headline: 'AI Training Clusters & Data Center Power',
        summary: 'COGS and capex dominated by server racks, fiber networks, cooling systems, and high-efficiency engineering headcount.',
        metrics: [
          { label: 'Gross Margin', value: '~81%' },
          { label: 'Annual Capex', value: 'High AI Cycle' },
        ],
        filingEvidence: '10-K flags multi-year server depreciation growth tied to AI ranking and Llama infrastructure.',
      },
      operations: {
        headline: 'Ad Auction AI Targeting Efficiency',
        summary: 'Automated ad delivery tools lift conversion ROAS for SMB and global brand advertisers across Reels and Feed.',
        metrics: [
          { label: 'Ad Share of Rev', value: '>97%' },
          { label: 'US/Canada Rev', value: '~45% of Total' },
        ],
        filingEvidence: 'Strong operating discipline offsets ongoing Reality Labs investment losses.',
      },
      downstream: {
        headline: 'Global E-Commerce & Brand Advertisers',
        summary: 'Advertising budgets fluctuate with retail consumer sentiment, cross-border Chinese e-commerce spend, and FX.',
        metrics: [
          { label: 'Cross-Border Ads', value: 'Meaningful (China)' },
          { label: 'Non-US Rev', value: '~55% of Total' },
        ],
        filingEvidence: 'Disclosures note significant ad demand originating from Asia-Pacific cross-border commerce exporters.',
      },
      regulatoryFx: {
        headline: 'Privacy Rules, Tariffs on Ad Buyers & FX',
        summary: 'Indirect tariff exposure: higher US duties on China e-commerce goods could trim digital ad bidding intensity.',
        metrics: [
          { label: 'Net Cash Position', value: 'Strong Surplus' },
          { label: 'FX Sensitivity', value: 'High (55% non-US)' },
        ],
        filingEvidence: 'EU privacy compliance and potential youth-safety regulations represent ongoing structural watch items.',
      },
    },
    macroBetas: {
      usRates: -0.50,
      brentCrude: -0.14,
      usdLocalFx: -0.36,
      tradeTariffs: -0.38,
      domesticCapex: 0.45,
      cpiInflation: -0.22,
    },
    outlook: {
      stance: 'TAILWIND',
      horizon: '6–12 Months',
      lastQuarterLabel: 'Recent Concall Baseline',
      guidanceSummary: 'AI-driven ad impression pricing and Reels monetization sustain healthy free cash flow generation, though stepped-up infrastructure capex lifts depreciation in 2027.',
      sources: [
        { title: 'Meta Investor Relations', url: 'https://investor.fb.com' },
      ],
      causalChains: [
        {
          macroEvent: 'IF US-China import tariffs rise +15%',
          transmission: 'Cross-border Asia-Pacific e-commerce advertisers pull back customer acquisition ad auctions',
          impact: 'Estimated -2% to -4% ad impression pricing headwind',
        },
        {
          macroEvent: 'IF USD strengthens +4%',
          transmission: '55% international ad revenue translates lower into reported USD top-line figures',
          impact: 'Estimated -200 bps FX revenue translation drag',
        },
        {
          macroEvent: 'IF US Fed cuts rates -50 bps',
          transmission: 'Lower financing costs support SMB ad budgets and re-rate long-duration platform multiples',
          impact: 'Estimated +4% to +6% valuation uplift',
        },
      ],
    },
    annualReportVerified: false,
    annualReportHighlights: [],
    researchSource: 'seed',
    researchedAt: '2026-12-01T00:00:00Z',
  },
};

export const SAMPLE_LOOK_THROUGH = buildLookThroughFromEntries(
  SAMPLE_RAW_ENTRIES,
  SAMPLE_FUND_BREAKDOWNS,
  Object.fromEntries(
    Object.values(SEED_COMPANIES).map((c) => [c.ticker, { name: c.name, sector: c.sector }])
  )
);
