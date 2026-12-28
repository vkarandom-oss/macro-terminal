import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import type {
  CompanyResearch,
  FundBreakdown,
  LookThroughHolding,
  PortfolioInputEntry,
  SavedPortfolio,
} from '../types/macro';

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(min, Math.min(max, n));
}

function trunc(s: unknown, max: number): string {
  const str = typeof s === 'string' ? s : '';
  return str.slice(0, max);
}

export function canonicalTicker(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9._-]/g, '')
    .slice(0, 24);
}

function sanitizeCompanyPayload(company: CompanyResearch, uid: string) {
  const ticker = canonicalTicker(company.ticker);
  const sectorPct = clamp(Math.round(company.attribution.sectorPct), 0, 100);
  const macroPct = clamp(Math.round(company.attribution.macroPct), 0, 100);
  const stockQualityPct = clamp(100 - sectorPct - macroPct, 0, 100);

  return {
    ticker,
    name: trunc(company.name, 140) || ticker,
    sector: trunc(company.sector, 80) || 'Diversified',
    subIndustry: trunc(company.subIndustry, 100),
    currency: trunc(company.currency || 'USD', 12),
    attribution: {
      sectorPct,
      macroPct,
      stockQualityPct,
    },
    valueChain: company.valueChain,
    macroBetas: {
      usRates: clamp(Number(company.macroBetas.usRates.toFixed(2)), -1, 1),
      brentCrude: clamp(Number(company.macroBetas.brentCrude.toFixed(2)), -1, 1),
      usdLocalFx: clamp(Number(company.macroBetas.usdLocalFx.toFixed(2)), -1, 1),
      tradeTariffs: clamp(Number(company.macroBetas.tradeTariffs.toFixed(2)), -1, 1),
      domesticCapex: clamp(Number(company.macroBetas.domesticCapex.toFixed(2)), -1, 1),
      cpiInflation: clamp(Number(company.macroBetas.cpiInflation.toFixed(2)), -1, 1),
    },
    outlook: {
      stance: company.outlook.stance,
      horizon: trunc(company.outlook.horizon || '6-12 Months', 60),
      guidanceSummary: trunc(company.outlook.guidanceSummary, 2000),
      lastQuarterLabel: trunc(company.outlook.lastQuarterLabel || 'Recent Quarter', 60),
      sources: (company.outlook.sources || []).slice(0, 15).map((src) => ({
        title: trunc(src.title, 180),
        url: trunc(src.url, 500),
      })),
      causalChains: (company.outlook.causalChains || []).slice(0, 6).map((c) => ({
        macroEvent: trunc(c.macroEvent, 240),
        transmission: trunc(c.transmission, 320),
        impact: trunc(c.impact, 240),
      })),
    },
    annualReportVerified: Boolean(company.annualReportVerified),
    annualReportHighlights: (company.annualReportHighlights || []).slice(0, 12).map((h) => ({
      section: trunc(h.section, 100),
      quote: trunc(h.quote, 500),
      metric: trunc(h.metric, 120),
    })),
    researchSource: company.researchSource,
    researchedAt: trunc(company.researchedAt || new Date().toISOString(), 64),
    updatedBy: uid,
  };
}

export async function getCachedCompany(rawTicker: string): Promise<CompanyResearch | null> {
  const ticker = canonicalTicker(rawTicker);
  if (!ticker) return null;
  const path = `companies/${ticker}`;
  try {
    const snap = await getDoc(doc(db, 'companies', ticker));
    if (!snap.exists()) return null;
    return snap.data() as unknown as CompanyResearch;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCachedCompany(company: CompanyResearch): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    return false;
  }
  const ticker = canonicalTicker(company.ticker);
  if (!ticker) return false;
  const path = `companies/${ticker}`;
  try {
    const ref = doc(db, 'companies', ticker);
    const existing = await getDoc(ref);
    const clean = sanitizeCompanyPayload(company, user.uid);
    if (existing.exists()) {
      await updateDoc(ref, {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listUserPortfolios(): Promise<SavedPortfolio[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  const path = 'portfolios';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(25));
    const snaps = await getDocs(q);
    return snaps.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || 'Saved Portfolio'),
        rawEntries: (data.rawEntries || []) as PortfolioInputEntry[],
        lookThrough: (data.lookThrough || []) as LookThroughHolding[],
        fundBreakdowns: (data.fundBreakdowns || []) as FundBreakdown[],
        updatedAt:
          data.updatedAt && typeof data.updatedAt.toDate === 'function'
            ? data.updatedAt.toDate().toISOString()
            : new Date().toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserPortfolio(portfolio: {
  id?: string;
  name: string;
  rawEntries: PortfolioInputEntry[];
  lookThrough: LookThroughHolding[];
  fundBreakdowns: FundBreakdown[];
}): Promise<string | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;

  const safeId =
    portfolio.id && /^[a-zA-Z0-9_-]{1,128}$/.test(portfolio.id)
      ? portfolio.id
      : `pf_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const path = `portfolios/${safeId}`;
  try {
    const ref = doc(db, 'portfolios', safeId);
    const existing = await getDoc(ref);
    const payload = {
      ownerId: user.uid,
      name: trunc(portfolio.name.trim() || 'Core Portfolio', 100),
      rawEntries: portfolio.rawEntries.slice(0, 80),
      lookThrough: portfolio.lookThrough.slice(0, 120),
      fundBreakdowns: portfolio.fundBreakdowns.slice(0, 20),
    };
    if (existing.exists()) {
      await updateDoc(ref, {
        name: payload.name,
        rawEntries: payload.rawEntries,
        lookThrough: payload.lookThrough,
        fundBreakdowns: payload.fundBreakdowns,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return safeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteUserPortfolio(portfolioId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !/^[a-zA-Z0-9_-]{1,128}$/.test(portfolioId)) return;
  const path = `portfolios/${portfolioId}`;
  try {
    await deleteDoc(doc(db, 'portfolios', portfolioId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
