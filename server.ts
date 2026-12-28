import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Strictly in-memory multipart upload handling (zero disk or cloud storage persistence)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 18 * 1024 * 1024, // 18 MB max per PDF/CSV upload
    files: 1,
  },
});

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function safeUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function extractCitationSources(steps: unknown): Array<{ title: string; url: string }> {
  const seen = new Set<string>();
  const out: Array<{ title: string; url: string }> = [];
  if (!Array.isArray(steps)) return out;

  for (const step of steps) {
    if (step && typeof step === 'object' && (step as { type?: string }).type === 'model_output') {
      const content = (step as { content?: unknown[] }).content;
      if (!Array.isArray(content)) continue;
      for (const block of content) {
        if (block && typeof block === 'object' && (block as { type?: string }).type === 'text') {
          const anns = (block as { annotations?: unknown[] }).annotations;
          if (!Array.isArray(anns)) continue;
          for (const ann of anns) {
            if (
              ann &&
              typeof ann === 'object' &&
              (ann as { type?: string }).type === 'url_citation'
            ) {
              const url = safeUrl((ann as { url?: string }).url);
              if (url && !seen.has(url)) {
                seen.add(url);
                const rawTitle = (ann as { title?: string }).title;
                out.push({
                  title:
                    typeof rawTitle === 'string' && rawTitle.trim()
                      ? rawTitle.trim().slice(0, 140)
                      : new URL(url).hostname,
                  url,
                });
              }
            }
          }
        }
      }
    }
  }
  return out.slice(0, 12);
}

function clamp(val: unknown, min: number, max: number, fallback = 0): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

function parseJsonSafe<T>(text: string | undefined): T {
  if (!text || !text.trim()) {
    throw new Error('Model returned an empty response.');
  }
  const cleaned = text
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

const VALUE_CHAIN_STAGE_SCHEMA = {
  type: 'object',
  properties: {
    headline: { type: 'string' },
    summary: { type: 'string' },
    metrics: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          value: { type: 'string' },
        },
        required: ['label', 'value'],
      },
    },
    filingEvidence: { type: 'string' },
  },
  required: ['headline', 'summary', 'metrics', 'filingEvidence'],
};

const COMPANY_RESEARCH_SCHEMA = {
  type: 'object',
  properties: {
    ticker: { type: 'string' },
    name: { type: 'string' },
    sector: { type: 'string' },
    subIndustry: { type: 'string' },
    currency: { type: 'string' },
    attribution: {
      type: 'object',
      properties: {
        sectorPct: { type: 'number' },
        macroPct: { type: 'number' },
        stockQualityPct: { type: 'number' },
      },
      required: ['sectorPct', 'macroPct', 'stockQualityPct'],
    },
    valueChain: {
      type: 'object',
      properties: {
        upstream: VALUE_CHAIN_STAGE_SCHEMA,
        operations: VALUE_CHAIN_STAGE_SCHEMA,
        downstream: VALUE_CHAIN_STAGE_SCHEMA,
        regulatoryFx: VALUE_CHAIN_STAGE_SCHEMA,
      },
      required: ['upstream', 'operations', 'downstream', 'regulatoryFx'],
    },
    macroBetas: {
      type: 'object',
      properties: {
        usRates: { type: 'number' },
        brentCrude: { type: 'number' },
        usdLocalFx: { type: 'number' },
        tradeTariffs: { type: 'number' },
        domesticCapex: { type: 'number' },
        cpiInflation: { type: 'number' },
      },
      required: [
        'usRates',
        'brentCrude',
        'usdLocalFx',
        'tradeTariffs',
        'domesticCapex',
        'cpiInflation',
      ],
    },
    outlook: {
      type: 'object',
      properties: {
        stance: { type: 'string', enum: ['TAILWIND', 'NEUTRAL', 'HEADWIND'] },
        horizon: { type: 'string' },
        lastQuarterLabel: { type: 'string' },
        guidanceSummary: { type: 'string' },
        causalChains: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              macroEvent: { type: 'string' },
              transmission: { type: 'string' },
              impact: { type: 'string' },
            },
            required: ['macroEvent', 'transmission', 'impact'],
          },
        },
      },
      required: ['stance', 'horizon', 'lastQuarterLabel', 'guidanceSummary', 'causalChains'],
    },
  },
  required: [
    'ticker',
    'name',
    'sector',
    'subIndustry',
    'currency',
    'attribution',
    'valueChain',
    'macroBetas',
    'outlook',
  ],
};

const FUND_HOLDINGS_SCHEMA = {
  type: 'object',
  properties: {
    fundTicker: { type: 'string' },
    fundName: { type: 'string' },
    asOfDate: { type: 'string' },
    note: { type: 'string' },
    holdings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          ticker: { type: 'string' },
          name: { type: 'string' },
          sector: { type: 'string' },
          weightInFundPct: { type: 'number' },
        },
        required: ['ticker', 'name', 'sector', 'weightInFundPct'],
      },
    },
  },
  required: ['fundTicker', 'fundName', 'asOfDate', 'note', 'holdings'],
};

const PDF_ENRICHMENT_SCHEMA = {
  type: 'object',
  properties: {
    annualReportHighlights: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          section: { type: 'string' },
          quote: { type: 'string' },
          metric: { type: 'string' },
        },
        required: ['section', 'quote', 'metric'],
      },
    },
    valueChain: {
      type: 'object',
      properties: {
        upstream: VALUE_CHAIN_STAGE_SCHEMA,
        operations: VALUE_CHAIN_STAGE_SCHEMA,
        downstream: VALUE_CHAIN_STAGE_SCHEMA,
        regulatoryFx: VALUE_CHAIN_STAGE_SCHEMA,
      },
      required: ['upstream', 'operations', 'downstream', 'regulatoryFx'],
    },
    macroBetas: {
      type: 'object',
      properties: {
        usRates: { type: 'number' },
        brentCrude: { type: 'number' },
        usdLocalFx: { type: 'number' },
        tradeTariffs: { type: 'number' },
        domesticCapex: { type: 'number' },
        cpiInflation: { type: 'number' },
      },
      required: [
        'usRates',
        'brentCrude',
        'usdLocalFx',
        'tradeTariffs',
        'domesticCapex',
        'cpiInflation',
      ],
    },
    guidanceSummaryUpdate: { type: 'string' },
    causalChains: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          macroEvent: { type: 'string' },
          transmission: { type: 'string' },
          impact: { type: 'string' },
        },
        required: ['macroEvent', 'transmission', 'impact'],
      },
    },
  },
  required: ['annualReportHighlights', 'valueChain', 'macroBetas', 'guidanceSummaryUpdate'],
};

const CompanyReqSchema = z.object({
  ticker: z.string().trim().min(1).max(24),
  companyName: z.string().trim().max(140).optional(),
});

const FundReqSchema = z.object({
  fundIdentifier: z.string().trim().min(1).max(140),
  fundTicker: z.string().trim().max(24).optional(),
});

function parseCsvRows(csvText: string) {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) return [];

  const splitLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const firstCols = splitLine(lines[0]).map((h) => h.toLowerCase());
  const looksLikeHeader = firstCols.some(
    (h) =>
      h.includes('ticker') ||
      h.includes('symbol') ||
      h.includes('scheme') ||
      h.includes('name') ||
      h.includes('type') ||
      h.includes('weight') ||
      h.includes('value')
  );

  const dataLines = looksLikeHeader ? lines.slice(1) : lines;
  const idxTicker = looksLikeHeader
    ? firstCols.findIndex((h) => h.includes('ticker') || h.includes('symbol') || h.includes('scheme'))
    : 0;
  const idxType = looksLikeHeader ? firstCols.findIndex((h) => h.includes('type') || h.includes('asset')) : 1;
  const idxValue = looksLikeHeader
    ? firstCols.findIndex(
        (h) => h.includes('value') || h.includes('amount') || h.includes('weight') || h.includes('%')
      )
    : 2;
  const idxName = looksLikeHeader ? firstCols.findIndex((h) => h.includes('name') && !h.includes('scheme')) : -1;

  const isWeightColumn =
    looksLikeHeader && idxValue >= 0 && (firstCols[idxValue].includes('weight') || firstCols[idxValue].includes('%'));

  const entries: Array<{
    id: string;
    ticker: string;
    name: string;
    type: 'Stock' | 'Mutual Fund';
    value: number;
    inputMode: 'value' | 'weight';
  }> = [];

  dataLines.slice(0, 60).forEach((line, i) => {
    const cols = splitLine(line);
    const rawIdentifier = (cols[idxTicker >= 0 ? idxTicker : 0] || '').trim();
    if (!rawIdentifier) return;
    const rawType = (cols[idxType >= 0 ? idxType : 1] || 'Stock').toLowerCase();
    const isFund =
      rawType.includes('fund') ||
      rawType.includes('mf') ||
      rawType.includes('etf') ||
      rawType.includes('mutual') ||
      rawType.includes('index') ||
      rawIdentifier.toLowerCase().includes('fund');

    const rawValStr = (cols[idxValue >= 0 ? idxValue : 2] || '0').replace(/[^0-9.-]/g, '');
    const numericVal = Number(rawValStr);
    if (!Number.isFinite(numericVal) || numericVal <= 0) return;

    const cleanTicker = rawIdentifier
      .toUpperCase()
      .replace(/[^A-Z0-9._-]/g, '')
      .slice(0, 24);
    const rawName = idxName >= 0 && cols[idxName] ? cols[idxName] : rawIdentifier;

    entries.push({
      id: `csv_${Date.now()}_${i}`,
      ticker: cleanTicker || `ROW${i + 1}`,
      name: rawName.slice(0, 120),
      type: isFund ? 'Mutual Fund' : 'Stock',
      value: numericVal,
      inputMode: isWeightColumn ? 'weight' : 'value',
    });
  });

  return entries;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', geminiConfigured: Boolean(process.env.GEMINI_API_KEY) });
  });

  // 1. Parse Broker / Mutual Fund CSV strictly in memory
  app.post('/api/portfolio/parse-csv', upload.single('file'), (req, res) => {
    try {
      let csvText = '';
      if (req.file) {
        csvText = req.file.buffer.toString('utf8');
      } else if (typeof req.body?.csvText === 'string') {
        csvText = req.body.csvText;
      }

      if (!csvText.trim()) {
        res.status(400).json({ error: 'Provide a CSV file or paste CSV lines.' });
        return;
      }

      const entries = parseCsvRows(csvText);
      if (entries.length === 0) {
        res.status(400).json({
          error: 'No valid holdings rows found. Expected columns: Ticker or Scheme Name, Type (Stock or Mutual Fund), Value or Weight %.',
        });
        return;
      }

      res.json({ entries });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to parse CSV.' });
    }
  });

  // 2. Resolve Mutual Fund / ETF top equity holdings using Gemini + Google Search grounding
  app.post('/api/portfolio/resolve-fund', async (req, res) => {
    const parsed = FundReqSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid mutual fund lookup request.' });
      return;
    }

    try {
      const ai = getGeminiClient();
      const { fundIdentifier, fundTicker } = parsed.data;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are an institutional equity fund analyst. Use Google Search to locate the latest publicly disclosed top 8 to 12 equity holdings and sector breakdown of the requested Mutual Fund or ETF. Return strict JSON matching the schema. Normalize weights conservatively (the listed top holdings can sum to their actual % of fund or up to 100%). Use canonical stock ticker symbols (e.g. NVDA, AAPL, MSFT).',
        input: `Look up the latest disclosed top equity holdings for mutual fund / ETF: "${fundIdentifier}"${
          fundTicker ? ` (ticker hint: ${fundTicker})` : ''
        }. Return the fundTicker, official fundName, asOfDate, short note explaining coverage, and holdings array with ticker, name, sector, and weightInFundPct.`,
        tools: [{ type: 'google_search' }],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: FUND_HOLDINGS_SCHEMA,
        },
        store: false,
      });

      const data = parseJsonSafe<{
        fundTicker: string;
        fundName: string;
        asOfDate: string;
        note: string;
        holdings: Array<{
          ticker: string;
          name: string;
          sector: string;
          weightInFundPct: number;
        }>;
      }>(interaction.output_text);

      const sources = extractCitationSources(interaction.steps);
      const cleanTicker = (data.fundTicker || fundTicker || fundIdentifier)
        .toUpperCase()
        .replace(/[^A-Z0-9._-]/g, '')
        .slice(0, 24);

      res.json({
        fundTicker: cleanTicker,
        fundName: String(data.fundName || fundIdentifier).slice(0, 140),
        asOfDate: String(data.asOfDate || 'Latest Disclosed').slice(0, 60),
        note: String(data.note || 'Grounded via Google Search public fund disclosures.').slice(0, 400),
        holdings: (data.holdings || [])
          .filter((h) => h && h.ticker && Number(h.weightInFundPct) > 0)
          .slice(0, 15)
          .map((h) => ({
            ticker: String(h.ticker)
              .toUpperCase()
              .replace(/[^A-Z0-9._-]/g, '')
              .slice(0, 24),
            name: String(h.name || h.ticker).slice(0, 120),
            sector: String(h.sector || 'Diversified').slice(0, 80),
            weightInFundPct: Number(clamp(h.weightInFundPct, 0.1, 100, 5).toFixed(2)),
          })),
        sources,
      });
    } catch (err) {
      console.error('resolve-fund error:', err);
      const msg = err instanceof Error ? err.message : 'Failed to look up mutual fund holdings.';
      res.status(502).json({ error: msg });
    }
  });

  // 3. Research Company Value Chain, Macro Betas, Attribution & Concall Outlook via Google Search
  app.post('/api/research/company', async (req, res) => {
    const parsed = CompanyReqSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid ticker research request.' });
      return;
    }

    try {
      const ai = getGeminiClient();
      const ticker = parsed.data.ticker.toUpperCase().replace(/[^A-Z0-9._-]/g, '').slice(0, 24);
      const companyHint = parsed.data.companyName || ticker;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are an institutional equity research and macro value-chain analyst. Research the company using Google Search (latest annual report 10-K/20-F, quarterly earnings concall transcripts, investor presentations, and public macro news). Extract strict JSON containing:\n' +
          '1) Full 4-stage value chain (upstream, operations, downstream, regulatoryFx) with concrete metrics and filing evidence.\n' +
          '2) Signed macroBetas from -1.0 to +1.0 indicating stock earnings/valuation impact WHEN THE FACTOR RISES across usRates, brentCrude, usdLocalFx, tradeTariffs, domesticCapex, cpiInflation.\n' +
          '3) Variance attribution (sectorPct, macroPct, stockQualityPct) summing to 100.\n' +
          '4) Forward 6-12 month outlook stance (TAILWIND, NEUTRAL, or HEADWIND), concise guidance summary from recent concall, and EXACTLY 3 causal chains formatted clearly with macroEvent ("IF ..."), transmission, and impact ("Estimated ...").',
        input: `Perform deep value-chain, macro beta, and recent quarterly earnings concall research for ${ticker} (${companyHint}). Focus on real COGS inputs, supply bottlenecks, geography/export mix, FX/tariff mismatches, debt sensitivity, and latest management guidance.`,
        tools: [{ type: 'google_search' }],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: COMPANY_RESEARCH_SCHEMA,
        },
        store: false,
      });

      const raw = parseJsonSafe<Record<string, unknown>>(interaction.output_text);
      const sources = extractCitationSources(interaction.steps);

      const rawAttr = (raw.attribution || {}) as Record<string, unknown>;
      const sectorPct = clamp(rawAttr.sectorPct, 10, 80, 50);
      const macroPct = clamp(rawAttr.macroPct, 10, 60, 25);
      const stockQualityPct = clamp(100 - sectorPct - macroPct, 5, 65, 25);
      const attrTotal = sectorPct + macroPct + stockQualityPct || 100;

      const rawBetas = (raw.macroBetas || {}) as Record<string, unknown>;
      const rawOutlook = (raw.outlook || {}) as Record<string, unknown>;
      const stanceRaw = String(rawOutlook.stance || 'NEUTRAL').toUpperCase();
      const stance =
        stanceRaw === 'TAILWIND' || stanceRaw === 'HEADWIND' ? stanceRaw : 'NEUTRAL';

      const result = {
        ticker,
        name: String(raw.name || companyHint).slice(0, 140),
        sector: String(raw.sector || 'Diversified').slice(0, 80),
        subIndustry: String(raw.subIndustry || '').slice(0, 100),
        currency: String(raw.currency || 'USD').slice(0, 12),
        attribution: {
          sectorPct: Math.round((sectorPct / attrTotal) * 100),
          macroPct: Math.round((macroPct / attrTotal) * 100),
          stockQualityPct:
            100 -
            Math.round((sectorPct / attrTotal) * 100) -
            Math.round((macroPct / attrTotal) * 100),
        },
        valueChain: raw.valueChain,
        macroBetas: {
          usRates: Number(clamp(rawBetas.usRates, -1, 1, 0).toFixed(2)),
          brentCrude: Number(clamp(rawBetas.brentCrude, -1, 1, 0).toFixed(2)),
          usdLocalFx: Number(clamp(rawBetas.usdLocalFx, -1, 1, 0).toFixed(2)),
          tradeTariffs: Number(clamp(rawBetas.tradeTariffs, -1, 1, 0).toFixed(2)),
          domesticCapex: Number(clamp(rawBetas.domesticCapex, -1, 1, 0).toFixed(2)),
          cpiInflation: Number(clamp(rawBetas.cpiInflation, -1, 1, 0).toFixed(2)),
        },
        outlook: {
          stance,
          horizon: String(rawOutlook.horizon || '6–12 Months').slice(0, 60),
          lastQuarterLabel: String(rawOutlook.lastQuarterLabel || 'Latest Concall').slice(0, 60),
          guidanceSummary: String(rawOutlook.guidanceSummary || '').slice(0, 2000),
          sources,
          causalChains: Array.isArray(rawOutlook.causalChains)
            ? rawOutlook.causalChains.slice(0, 3).map((c: Record<string, unknown>) => ({
                macroEvent: String(c.macroEvent || '').slice(0, 240),
                transmission: String(c.transmission || '').slice(0, 320),
                impact: String(c.impact || '').slice(0, 240),
              }))
            : [],
        },
        annualReportVerified: false,
        annualReportHighlights: [],
        researchSource: 'gemini_search',
        researchedAt: new Date().toISOString(),
      };

      res.json(result);
    } catch (err) {
      console.error('research/company error:', err);
      const msg = err instanceof Error ? err.message : 'Failed to research company value chain.';
      res.status(502).json({ error: msg });
    }
  });

  // 4. Multimodal Annual Report PDF parsing in memory (no cloud storage used)
  app.post('/api/research/annual-report', upload.single('pdf'), async (req, res) => {
    try {
      const file = req.file;
      const tickerRaw = String(req.body?.ticker || '').trim();
      const companyName = String(req.body?.companyName || tickerRaw).trim();

      if (!file) {
        res.status(400).json({ error: 'Please attach an Annual Report PDF file.' });
        return;
      }

      if (file.mimetype !== 'application/pdf' && !file.originalname.toLowerCase().endsWith('.pdf')) {
        res.status(400).json({ error: 'Only PDF documents are supported.' });
        return;
      }

      // Check PDF magic header bytes (%PDF-)
      const magic = file.buffer.subarray(0, 5).toString('ascii');
      if (magic !== '%PDF-') {
        res.status(400).json({ error: 'Uploaded file is not a valid PDF document.' });
        return;
      }

      const ticker = tickerRaw.toUpperCase().replace(/[^A-Z0-9._-]/g, '').slice(0, 24);
      if (!ticker) {
        res.status(400).json({ error: 'Missing valid company ticker.' });
        return;
      }

      const ai = getGeminiClient();
      const base64Pdf = file.buffer.toString('base64');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are a forensic equity analyst reading an official Annual Report / 10-K PDF. Extract verified quantitative disclosures (raw material / COGS percentages, revenue geography splits, debt interest-rate mix, FX exposures, tariff/regulatory risks, capacity bottlenecks). Return exact short verbatim quotes with section references in annualReportHighlights, updated 4-stage valueChain, refined macroBetas (-1.0 to +1.0 when factor rises), guidanceSummaryUpdate, and 3 causal chains grounded strictly in the PDF.',
        input: [
          {
            type: 'document',
            mime_type: 'application/pdf',
            data: base64Pdf,
          },
          {
            type: 'text',
            text: `Extract filing-verified value-chain disclosures, cost/revenue percentages, geographic splits, macro sensitivities, and 3-6 concise verbatim quotes with section labels for ${ticker} (${companyName}).`,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: PDF_ENRICHMENT_SCHEMA,
        },
        store: false,
      });

      const parsed = parseJsonSafe<Record<string, unknown>>(interaction.output_text);
      const rawBetas = (parsed.macroBetas || {}) as Record<string, unknown>;

      res.json({
        ticker,
        annualReportVerified: true,
        annualReportHighlights: Array.isArray(parsed.annualReportHighlights)
          ? parsed.annualReportHighlights.slice(0, 8).map((h: Record<string, unknown>) => ({
              section: String(h.section || 'Annual Report').slice(0, 100),
              quote: String(h.quote || '').slice(0, 480),
              metric: String(h.metric || '').slice(0, 120),
            }))
          : [],
        valueChain: parsed.valueChain,
        macroBetas: {
          usRates: Number(clamp(rawBetas.usRates, -1, 1, 0).toFixed(2)),
          brentCrude: Number(clamp(rawBetas.brentCrude, -1, 1, 0).toFixed(2)),
          usdLocalFx: Number(clamp(rawBetas.usdLocalFx, -1, 1, 0).toFixed(2)),
          tradeTariffs: Number(clamp(rawBetas.tradeTariffs, -1, 1, 0).toFixed(2)),
          domesticCapex: Number(clamp(rawBetas.domesticCapex, -1, 1, 0).toFixed(2)),
          cpiInflation: Number(clamp(rawBetas.cpiInflation, -1, 1, 0).toFixed(2)),
        },
        guidanceSummaryUpdate: String(parsed.guidanceSummaryUpdate || '').slice(0, 1500),
        causalChains: Array.isArray(parsed.causalChains)
          ? parsed.causalChains.slice(0, 3).map((c: Record<string, unknown>) => ({
              macroEvent: String(c.macroEvent || '').slice(0, 240),
              transmission: String(c.transmission || '').slice(0, 320),
              impact: String(c.impact || '').slice(0, 240),
            }))
          : undefined,
        researchSource: 'annual_report_pdf',
        researchedAt: new Date().toISOString(),
      });
    } catch (err) {
      console.error('annual-report error:', err);
      const msg = err instanceof Error ? err.message : 'Failed to parse Annual Report PDF.';
      res.status(502).json({ error: msg });
    }
  });

  // Multer & global error handling
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err instanceof multer.MulterError) {
      res.status(400).json({ error: `Upload rejected: ${err.message}` });
      return;
    }
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal server error' });
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MacroBlocks server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MacroBlocks server:', err);
  process.exit(1);
});
