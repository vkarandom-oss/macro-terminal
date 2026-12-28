import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  AlertTriangle,
  BookmarkCheck,
  LogIn,
  LogOut,
  Scale,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  auth,
  signInWithGoogle,
  signOutUser,
  testFirestoreConnection,
} from './lib/firebase';
import {
  deleteUserPortfolio,
  getCachedCompany,
  listUserPortfolios,
  saveCachedCompany,
  saveUserPortfolio,
} from './lib/firestoreCache';
import {
  buildCounterWeightSuggestions,
  buildLookThroughFromEntries,
  buildOrderBlockTree,
  computeBalancedWeights,
  computePortfolioShockSummary,
  detectConcentrationFlags,
} from './lib/analytics';
import {
  SAMPLE_FUND_BREAKDOWNS,
  SAMPLE_LOOK_THROUGH,
  SAMPLE_PORTFOLIO_NAME,
  SAMPLE_RAW_ENTRIES,
  SEED_COMPANIES,
} from './data/samplePortfolio';
import type {
  CompanyResearch,
  FundBreakdown,
  LookThroughHolding,
  MacroFactorKey,
  MacroShocks,
  PortfolioInputEntry,
  SavedPortfolio,
} from './types/macro';
import { ZERO_SHOCKS } from './types/macro';
import { OrderBlockMap, type MapColorMode } from './components/OrderBlockMap';
import { CompanyInspector } from './components/CompanyInspector';
import { MacroSimulatorBar } from './components/MacroSimulatorBar';
import { PortfolioBalancerPanel } from './components/PortfolioBalancerPanel';
import { UploadPortfolioModal } from './components/UploadPortfolioModal';
import { OverlapAuditDrawer } from './components/OverlapAuditDrawer';

type WorkspaceTab = 'map' | 'simulator' | 'balancer' | 'overlap';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [savedPortfolios, setSavedPortfolios] = useState<SavedPortfolio[]>([]);
  const [activePortfolioId, setActivePortfolioId] = useState<string>('sample');
  const [portfolioName, setPortfolioName] = useState<string>(SAMPLE_PORTFOLIO_NAME);
  const [rawEntries, setRawEntries] = useState<PortfolioInputEntry[]>(SAMPLE_RAW_ENTRIES);
  const [fundBreakdowns, setFundBreakdowns] = useState<FundBreakdown[]>(SAMPLE_FUND_BREAKDOWNS);
  const [lookThrough, setLookThrough] = useState<LookThroughHolding[]>(SAMPLE_LOOK_THROUGH);
  const [companies, setCompanies] = useState<Record<string, CompanyResearch>>(SEED_COMPANIES);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('map');
  const [colorMode, setColorMode] = useState<MapColorMode>('outlook');
  const [previewBalanced, setPreviewBalanced] = useState<boolean>(false);

  const [shocks, setShocks] = useState<MacroShocks>(ZERO_SHOCKS);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);

  const [selectedTicker, setSelectedTicker] = useState<string | null>(null);
  const [loadingTickers, setLoadingTickers] = useState<Set<string>>(new Set());
  const [uploadingPdfTicker, setUploadingPdfTicker] = useState<string | null>(null);
  const [researchError, setResearchError] = useState<string | null>(null);

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadProcessing, setUploadProcessing] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [refreshingFund, setRefreshingFund] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; tone: 'info' | 'error' | 'success' } | null>(
    null
  );

  const showToast = useCallback((text: string, tone: 'info' | 'error' | 'success' = 'info') => {
    setToast({ text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  // Test Firestore reachability once on startup & listen for Auth state
  useEffect(() => {
    testFirestoreConnection().catch(() => {});
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load user's saved portfolios once authenticated
  useEffect(() => {
    if (!authReady || !user) {
      setSavedPortfolios([]);
      return;
    }
    listUserPortfolios()
      .then((list) => setSavedPortfolios(list))
      .catch((err) => {
        console.error('Failed loading portfolios:', err);
      });
  }, [authReady, user]);

  // Derived analytics
  const hasActiveShock = useMemo(
    () => Object.values(shocks).some((v) => v !== 0),
    [shocks]
  );

  const balancedHoldings = useMemo(
    () => computeBalancedWeights(lookThrough, companies),
    [lookThrough, companies]
  );

  const displayedHoldings = previewBalanced ? balancedHoldings : lookThrough;

  const currentSummary = useMemo(
    () => computePortfolioShockSummary(lookThrough, companies, shocks),
    [lookThrough, companies, shocks]
  );

  const balancedSummary = useMemo(
    () => computePortfolioShockSummary(balancedHoldings, companies, shocks),
    [balancedHoldings, companies, shocks]
  );

  const treemapSectors = useMemo(
    () => buildOrderBlockTree(displayedHoldings, companies, shocks),
    [displayedHoldings, companies, shocks]
  );

  const concentrationFlags = useMemo(
    () => detectConcentrationFlags(displayedHoldings, companies),
    [displayedHoldings, companies]
  );

  const counterWeights = useMemo(
    () => buildCounterWeightSuggestions(concentrationFlags),
    [concentrationFlags]
  );

  const dominantSector = useMemo(() => {
    if (treemapSectors.length === 0) return { name: '—', weight: 0 };
    const top = [...treemapSectors].sort((a, b) => b.weightPct - a.weightPct)[0];
    return { name: top.sector, weight: top.weightPct };
  }, [treemapSectors]);

  const directCount = rawEntries.filter((e) => e.type === 'Stock').length;
  const fundCount = rawEntries.filter((e) => e.type === 'Mutual Fund').length;

  // Company lookup + Firestore cache check + Gemini server research
  const runCompanyResearch = useCallback(
    async (ticker: string, name: string, forceRefresh = false) => {
      const tk = ticker.toUpperCase().trim();
      setResearchError(null);

      if (!forceRefresh) {
        // Check Firestore persistent cache first
        try {
          const cached = await getCachedCompany(tk);
          if (cached && cached.valueChain && cached.macroBetas) {
            setCompanies((prev) => ({ ...prev, [tk]: cached }));
            return cached;
          }
        } catch {
          // Proceed cleanly if cache lookup denied or offline
        }
      }

      setLoadingTickers((prev) => {
        const next = new Set(prev);
        next.add(tk);
        return next;
      });

      try {
        const res = await fetch('/api/research/company', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ticker: tk, companyName: name }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `Failed researching ${tk}`);
        }
        const profile = data as CompanyResearch;
        setCompanies((prev) => ({ ...prev, [tk]: profile }));

        if (auth.currentUser?.emailVerified) {
          saveCachedCompany(profile)
            .then((saved) => {
              if (saved) showToast(`Saved ${tk} research to Firestore cache.`, 'success');
            })
            .catch((e) => console.error('Cache write skipped:', e));
        } else {
          showToast(`Updated ${tk} from live earnings concall & filing research.`, 'success');
        }
        return profile;
      } catch (err) {
        const msg = err instanceof Error ? err.message : `Research failed for ${tk}.`;
        setResearchError(msg);
        showToast(msg, 'error');
        return null;
      } finally {
        setLoadingTickers((prev) => {
          const next = new Set(prev);
          next.delete(tk);
          return next;
        });
      }
    },
    [showToast]
  );

  const handleSelectCompany = useCallback(
    async (ticker: string) => {
      const tk = ticker.toUpperCase();
      setSelectedTicker(tk);
      setResearchError(null);

      // Check Firestore cache silently when clicking an uncached or seed-only company
      try {
        const cached = await getCachedCompany(tk);
        if (cached && cached.valueChain && cached.macroBetas) {
          setCompanies((prev) => ({ ...prev, [tk]: cached }));
          return;
        }
      } catch {
        // Ignore silent read error on cache check
      }

      if (!companies[tk]) {
        const holding = lookThrough.find((h) => h.ticker === tk);
        await runCompanyResearch(tk, holding?.name || tk, true);
      }
    },
    [companies, lookThrough, runCompanyResearch]
  );

  const handleUploadAnnualReportPdf = useCallback(
    async (ticker: string, name: string, file: File) => {
      const tk = ticker.toUpperCase();
      setUploadingPdfTicker(tk);
      setResearchError(null);
      try {
        const fd = new FormData();
        fd.append('pdf', file);
        fd.append('ticker', tk);
        fd.append('companyName', name);

        const res = await fetch('/api/research/annual-report', {
          method: 'POST',
          body: fd,
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Annual Report PDF processing failed.');
        }

        const existing = companies[tk] || SEED_COMPANIES[tk];
        const merged: CompanyResearch = {
          ...(existing || {
            ticker: tk,
            name,
            sector: 'Diversified',
            subIndustry: '',
            currency: 'USD',
            attribution: { sectorPct: 50, macroPct: 25, stockQualityPct: 25 },
            outlook: {
              stance: 'NEUTRAL' as const,
              horizon: '6–12 Months',
              guidanceSummary: '',
              sources: [],
              causalChains: [],
              lastQuarterLabel: 'Annual Report Filing',
            },
          }),
          valueChain: data.valueChain || existing?.valueChain,
          macroBetas: data.macroBetas || existing?.macroBetas,
          annualReportVerified: true,
          annualReportHighlights: data.annualReportHighlights || [],
          outlook: {
            ...(existing?.outlook || {
              stance: 'NEUTRAL' as const,
              horizon: '6–12 Months',
              sources: [],
              causalChains: [],
              lastQuarterLabel: 'Annual Report Filing',
            }),
            guidanceSummary:
              data.guidanceSummaryUpdate || existing?.outlook.guidanceSummary || '',
            causalChains:
              data.causalChains && data.causalChains.length > 0
                ? data.causalChains
                : existing?.outlook.causalChains || [],
          },
          researchSource: 'annual_report_pdf',
          researchedAt: data.researchedAt || new Date().toISOString(),
        };

        setCompanies((prev) => ({ ...prev, [tk]: merged }));

        if (auth.currentUser?.emailVerified) {
          await saveCachedCompany(merged);
          showToast(`${tk} verified with Annual Report PDF and saved to Firestore.`, 'success');
        } else {
          showToast(`${tk} verified with Annual Report PDF for this session.`, 'success');
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'PDF upload failed.';
        setResearchError(msg);
        showToast(msg, 'error');
      } finally {
        setUploadingPdfTicker(null);
      }
    },
    [companies, showToast]
  );

  // Portfolio upload + Mutual Fund look-through resolution
  const handleSubmitPortfolio = useCallback(
    async (newName: string, entries: PortfolioInputEntry[]) => {
      setUploadProcessing(true);
      setUploadError(null);
      try {
        const totalInput = entries.reduce((s, e) => s + Math.max(0, e.value), 0) || 1;
        const fundRows = entries.filter((e) => e.type === 'Mutual Fund');
        const resolvedBreakdowns: FundBreakdown[] = [];

        for (let i = 0; i < fundRows.length; i++) {
          const row = fundRows[i];
          setUploadStatus(
            `Looking up mutual fund ${i + 1} of ${fundRows.length}: ${row.ticker} via Google Search...`
          );

          const res = await fetch('/api/portfolio/resolve-fund', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fundIdentifier: row.name || row.ticker,
              fundTicker: row.ticker,
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || `Could not resolve fund ${row.ticker}.`);
          }
          resolvedBreakdowns.push({
            fundTicker: row.ticker,
            fundName: data.fundName || row.name,
            portfolioWeightPct: Number(((row.value / totalInput) * 100).toFixed(2)),
            asOfDate: data.asOfDate || 'Latest Disclosed',
            holdings: data.holdings || [],
            sources: data.sources || [],
            note: data.note || '',
          });
        }

        const catalog = Object.fromEntries(
          Object.values(companies).map((c) => [c.ticker, { name: c.name, sector: c.sector }])
        );
        const mergedLookThrough = buildLookThroughFromEntries(
          entries,
          resolvedBreakdowns,
          catalog
        );

        setPortfolioName(newName);
        setRawEntries(entries);
        setFundBreakdowns(resolvedBreakdowns);
        setLookThrough(mergedLookThrough);
        setActivePortfolioId('unsaved');
        setPreviewBalanced(false);
        setUploadModalOpen(false);
        setActiveTab('map');

        // Save to Firestore if signed in
        if (auth.currentUser?.emailVerified) {
          setUploadStatus('Saving portfolio to Firestore...');
          const savedId = await saveUserPortfolio({
            name: newName,
            rawEntries: entries,
            lookThrough: mergedLookThrough,
            fundBreakdowns: resolvedBreakdowns,
          });
          if (savedId) {
            setActivePortfolioId(savedId);
            const updatedList = await listUserPortfolios();
            setSavedPortfolios(updatedList);
            showToast(`Portfolio "${newName}" unpacked and saved to Firestore.`, 'success');
          }
        } else {
          showToast(
            `Unpacked ${mergedLookThrough.length} unique companies summing to 100.0%. Sign in to save.`,
            'success'
          );
        }

        // Check Firestore cache for any brand-new uncached tickers (limit auto research to first 3 to stay fast & quota-safe)
        const uncached = mergedLookThrough
          .filter((h) => !companies[h.ticker])
          .slice(0, 3);
        for (const h of uncached) {
          runCompanyResearch(h.ticker, h.name, false).catch(() => {});
        }
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : 'Failed to process portfolio.');
      } finally {
        setUploadProcessing(false);
        setUploadStatus('');
      }
    },
    [companies, runCompanyResearch, showToast]
  );

  const handleRefreshFund = useCallback(
    async (fundTicker: string, fundName: string) => {
      setRefreshingFund(fundTicker);
      try {
        const res = await fetch('/api/portfolio/resolve-fund', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fundIdentifier: fundName, fundTicker }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `Failed to refresh ${fundTicker}`);

        const totalInput = rawEntries.reduce((s, e) => s + Math.max(0, e.value), 0) || 1;
        const rawRow = rawEntries.find(
          (e) => e.ticker.toUpperCase() === fundTicker.toUpperCase()
        );
        const updatedBreakdowns = fundBreakdowns.map((fb) =>
          fb.fundTicker.toUpperCase() === fundTicker.toUpperCase()
            ? {
                fundTicker,
                fundName: data.fundName || fundName,
                portfolioWeightPct: rawRow
                  ? Number(((rawRow.value / totalInput) * 100).toFixed(2))
                  : fb.portfolioWeightPct,
                asOfDate: data.asOfDate || 'Latest Disclosed',
                holdings: data.holdings || [],
                sources: data.sources || [],
                note: data.note || '',
              }
            : fb
        );

        const catalog = Object.fromEntries(
          Object.values(companies).map((c) => [c.ticker, { name: c.name, sector: c.sector }])
        );
        const nextLT = buildLookThroughFromEntries(rawEntries, updatedBreakdowns, catalog);
        setFundBreakdowns(updatedBreakdowns);
        setLookThrough(nextLT);
        showToast(`Refreshed disclosed holdings for ${fundTicker}.`, 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Fund refresh failed.', 'error');
      } finally {
        setRefreshingFund(null);
      }
    },
    [rawEntries, fundBreakdowns, companies, showToast]
  );

  const handleSaveCurrentPortfolio = async () => {
    if (!user) {
      try {
        await signInWithGoogle();
      } catch {
        showToast('Sign-in was canceled.', 'info');
      }
      return;
    }
    try {
      const id = await saveUserPortfolio({
        id: activePortfolioId !== 'sample' && activePortfolioId !== 'unsaved' ? activePortfolioId : undefined,
        name: portfolioName,
        rawEntries,
        lookThrough,
        fundBreakdowns,
      });
      if (id) {
        setActivePortfolioId(id);
        const list = await listUserPortfolios();
        setSavedPortfolios(list);
        showToast(`Saved "${portfolioName}" to Firestore.`, 'success');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save portfolio.', 'error');
    }
  };

  const handleSwitchPortfolio = (id: string) => {
    setPreviewBalanced(false);
    setSelectedTicker(null);
    if (id === 'sample') {
      setActivePortfolioId('sample');
      setPortfolioName(SAMPLE_PORTFOLIO_NAME);
      setRawEntries(SAMPLE_RAW_ENTRIES);
      setFundBreakdowns(SAMPLE_FUND_BREAKDOWNS);
      setLookThrough(SAMPLE_LOOK_THROUGH);
      return;
    }
    const found = savedPortfolios.find((p) => p.id === id);
    if (found) {
      setActivePortfolioId(found.id);
      setPortfolioName(found.name);
      setRawEntries(found.rawEntries);
      setFundBreakdowns(found.fundBreakdowns);
      setLookThrough(found.lookThrough);
    }
  };

  const handleDeleteSavedPortfolio = async (id: string) => {
    try {
      await deleteUserPortfolio(id);
      const list = await listUserPortfolios();
      setSavedPortfolios(list);
      if (activePortfolioId === id) {
        handleSwitchPortfolio('sample');
      }
      showToast('Deleted saved portfolio.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const handleSelectPreset = (id: string, nextShocks: MacroShocks) => {
    setActivePresetId(id);
    setShocks(nextShocks);
    setColorMode('stress');
  };

  const handleChangeFactor = (key: MacroFactorKey, val: number) => {
    setActivePresetId(null);
    setShocks((prev) => ({ ...prev, [key]: val }));
    setColorMode('stress');
  };

  const handleResetShocks = () => {
    setActivePresetId(null);
    setShocks(ZERO_SHOCKS);
  };

  const selectedHolding = selectedTicker
    ? displayedHoldings.find((h) => h.ticker === selectedTicker) ||
      lookThrough.find((h) => h.ticker === selectedTicker) ||
      null
    : null;

  const activeImpactPct = previewBalanced
    ? balancedSummary.portfolioImpactPct
    : currentSummary.portfolioImpactPct;

  return (
    <div className="min-h-screen bg-[#f4f6f8] text-slate-900 flex flex-col">
      {/* Top Bar Contract: Single row, 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto h-14 px-5 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('map')}
            className="font-display font-bold text-lg tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            MacroBlocks
          </button>

          {/* Zone 2: 4 clean single-line navigation links */}
          <nav className="hidden md:flex items-center gap-6 h-full" aria-label="Primary workspace views">
            {(
              [
                { id: 'map', label: 'Vulnerability Map' },
                { id: 'simulator', label: 'Macro Simulator' },
                { id: 'balancer', label: 'Portfolio Balancer' },
                { id: 'overlap', label: 'MF Overlap Audit' },
              ] as Array<{ id: WorkspaceTab; label: string }>
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`h-full inline-flex items-center text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-slate-900 text-slate-900'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                setUploadError(null);
                setUploadModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Portfolio
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Nav Strip */}
      <div className="md:hidden bg-white border-b border-slate-200 px-3 flex items-center gap-4 overflow-x-auto thin-scroll">
        {(
          [
            { id: 'map', label: 'Map' },
            { id: 'simulator', label: 'Simulator' },
            { id: 'balancer', label: 'Balancer' },
            { id: 'overlap', label: 'MF Overlap' },
          ] as Array<{ id: WorkspaceTab; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`py-2.5 text-xs font-medium border-b-2 whitespace-nowrap shrink-0 ${
              activeTab === tab.id
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-500'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-5 py-5 space-y-5">
        {/* Workspace Toolbar: Portfolio Switcher, View Mode Toggle, Auth */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <select
              aria-label="Select portfolio"
              value={activePortfolioId}
              onChange={(e) => handleSwitchPortfolio(e.target.value)}
              className="px-3 py-1.5 text-sm font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 cursor-pointer max-w-[280px] truncate"
            >
              <option value="sample">{SAMPLE_PORTFOLIO_NAME}</option>
              {activePortfolioId === 'unsaved' && (
                <option value="unsaved">{portfolioName} (Unsaved)</option>
              )}
              {savedPortfolios.map((pf) => (
                <option key={pf.id} value={pf.id}>
                  {pf.name}
                </option>
              ))}
            </select>

            {user && activePortfolioId !== 'sample' && activePortfolioId !== 'unsaved' && (
              <button
                type="button"
                onClick={() => handleDeleteSavedPortfolio(activePortfolioId)}
                aria-label="Delete saved portfolio"
                className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md hover:bg-white transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={handleSaveCurrentPortfolio}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookmarkCheck className="w-3.5 h-3.5" />
              {user ? 'Save to Firestore' : 'Sign in to Save'}
            </button>

            <span className="text-xs text-slate-500 hidden sm:inline">
              {directCount} direct · {fundCount} mutual fund{fundCount === 1 ? '' : 's'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {/* Interactive segmented color mode toggle */}
            <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-200/80 rounded-lg">
              <button
                type="button"
                onClick={() => setColorMode('outlook')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  colorMode === 'outlook'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Concall Outlook
              </button>
              <button
                type="button"
                onClick={() => setColorMode('stress')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  colorMode === 'stress'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Stress-Test Impact
              </button>
            </div>

            <button
              type="button"
              onClick={() => setPreviewBalanced((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                previewBalanced
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              {previewBalanced ? 'Balanced Preview On' : 'Preview Balanced'}
            </button>

            {user ? (
              <button
                type="button"
                onClick={() => signOutUser()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
                title={user.email || 'Signed in'}
              >
                <span className="max-w-[130px] truncate">{user.displayName || user.email}</span>
                <LogOut className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  signInWithGoogle().catch(() => showToast('Google sign-in canceled.', 'info'))
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In
              </button>
            )}
          </div>
        </div>

        {/* Full-width 4-Column KPI Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          <div className="px-5 py-3.5">
            <div className="text-xs text-slate-500">Look-Through Equities</div>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="text-xl font-mono font-semibold text-slate-900 tabular-nums">
                {displayedHoldings.length}
              </span>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                {displayedHoldings.reduce((s, h) => s + h.totalWeightPct, 0).toFixed(1)}% sum
              </span>
            </div>
          </div>

          <div className="px-5 py-3.5">
            <div className="text-xs text-slate-500">Largest Sector Block</div>
            <div className="mt-0.5 flex items-baseline gap-2 min-w-0">
              <span className="text-xl font-semibold text-slate-900 truncate">
                {dominantSector.name}
              </span>
              <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0">
                {dominantSector.weight.toFixed(1)}%
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('balancer')}
            className="px-5 py-3.5 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
          >
            <div className="text-xs text-slate-500">Simultaneous Flags (&gt;35%)</div>
            <div className="mt-0.5 flex items-center gap-2">
              <span
                className={`text-xl font-mono font-semibold tabular-nums ${
                  concentrationFlags.length > 0 ? 'text-rose-700' : 'text-emerald-700'
                }`}
              >
                {concentrationFlags.length}
              </span>
              {concentrationFlags.length > 0 ? (
                <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  Inspect hedges
                </span>
              ) : (
                <span className="text-xs text-emerald-700">Well diversified</span>
              )}
            </div>
          </button>

          <div className="px-5 py-3.5">
            <div className="text-xs text-slate-500">
              {hasActiveShock ? 'Live Macro Shock Impact' : 'Macro Shock Simulation'}
            </div>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span
                className={`text-xl font-mono font-semibold tabular-nums ${
                  activeImpactPct > 0.1
                    ? 'text-emerald-700'
                    : activeImpactPct < -0.1
                    ? 'text-rose-700'
                    : 'text-slate-900'
                }`}
              >
                {activeImpactPct > 0 ? '+' : ''}
                {activeImpactPct.toFixed(2)}%
              </span>
              <span className="text-xs text-slate-500">
                {hasActiveShock
                  ? previewBalanced
                    ? 'balanced weights'
                    : 'current weights'
                  : '50 / 25 / 25 model'}
              </span>
            </div>
          </div>
        </div>

        {/* Active View Content */}
        {activeTab === 'map' && (
          <div className="space-y-5">
            <OrderBlockMap
              sectors={treemapSectors}
              colorMode={colorMode}
              selectedTicker={selectedTicker}
              loadingTickers={loadingTickers}
              onSelectCompany={handleSelectCompany}
              hasActiveShock={hasActiveShock}
            />

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              <div className="xl:col-span-7">
                <MacroSimulatorBar
                  shocks={shocks}
                  activePresetId={activePresetId}
                  portfolioImpactPct={currentSummary.portfolioImpactPct}
                  balancedImpactPct={balancedSummary.portfolioImpactPct}
                  previewBalanced={previewBalanced}
                  worstContributors={currentSummary.worstContributors}
                  bestContributors={currentSummary.bestContributors}
                  onSelectPreset={handleSelectPreset}
                  onChangeFactor={handleChangeFactor}
                  onReset={handleResetShocks}
                />
              </div>
              <div className="xl:col-span-5">
                <PortfolioBalancerPanel
                  flags={concentrationFlags}
                  suggestions={counterWeights}
                  previewBalanced={previewBalanced}
                  onTogglePreviewBalanced={() => setPreviewBalanced((v) => !v)}
                  currentShockPct={currentSummary.portfolioImpactPct}
                  balancedShockPct={balancedSummary.portfolioImpactPct}
                  hasActiveShock={hasActiveShock}
                  onSelectTicker={handleSelectCompany}
                  compact
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'simulator' && (
          <div className="space-y-5">
            <MacroSimulatorBar
              shocks={shocks}
              activePresetId={activePresetId}
              portfolioImpactPct={currentSummary.portfolioImpactPct}
              balancedImpactPct={balancedSummary.portfolioImpactPct}
              previewBalanced={previewBalanced}
              worstContributors={currentSummary.worstContributors}
              bestContributors={currentSummary.bestContributors}
              onSelectPreset={handleSelectPreset}
              onChangeFactor={handleChangeFactor}
              onReset={handleResetShocks}
              expanded
            />
            <OrderBlockMap
              sectors={treemapSectors}
              colorMode="stress"
              selectedTicker={selectedTicker}
              loadingTickers={loadingTickers}
              onSelectCompany={handleSelectCompany}
              hasActiveShock={hasActiveShock}
            />
          </div>
        )}

        {activeTab === 'balancer' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className="xl:col-span-5">
              <PortfolioBalancerPanel
                flags={concentrationFlags}
                suggestions={counterWeights}
                previewBalanced={previewBalanced}
                onTogglePreviewBalanced={() => setPreviewBalanced((v) => !v)}
                currentShockPct={currentSummary.portfolioImpactPct}
                balancedShockPct={balancedSummary.portfolioImpactPct}
                hasActiveShock={hasActiveShock}
                onSelectTicker={handleSelectCompany}
              />
            </div>
            <div className="xl:col-span-7 space-y-5">
              <OrderBlockMap
                sectors={treemapSectors}
                colorMode={colorMode}
                selectedTicker={selectedTicker}
                loadingTickers={loadingTickers}
                onSelectCompany={handleSelectCompany}
                hasActiveShock={hasActiveShock}
              />

              {/* Weight Shift Comparison Table */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Current vs. Balanced Look-Through Weights
                  </h3>
                  <span className="text-xs text-slate-500">Normalized to 100.0%</span>
                </div>
                <div className="overflow-x-auto thin-scroll max-h-80">
                  <table className="w-full text-xs">
                    <thead className="bg-[#f8f9fb] border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="text-left px-5 py-2 font-medium">Ticker</th>
                        <th className="text-left px-4 py-2 font-medium">Sector</th>
                        <th className="text-right px-4 py-2 font-medium">Current</th>
                        <th className="text-right px-4 py-2 font-medium">Balanced</th>
                        <th className="text-right px-5 py-2 font-medium">Delta</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lookThrough.map((orig) => {
                        const bal = balancedHoldings.find((b) => b.ticker === orig.ticker);
                        const balWt = bal?.totalWeightPct ?? orig.totalWeightPct;
                        const delta = balWt - orig.totalWeightPct;
                        return (
                          <tr key={orig.ticker} className="border-b border-slate-100 last:border-b-0">
                            <td className="px-5 py-2 font-mono font-semibold text-slate-900">
                              <button
                                type="button"
                                onClick={() => handleSelectCompany(orig.ticker)}
                                className="hover:underline cursor-pointer"
                              >
                                {orig.ticker}
                              </button>
                            </td>
                            <td className="px-4 py-2 text-slate-600">{orig.sector}</td>
                            <td className="px-4 py-2 text-right font-mono tabular-nums text-slate-700">
                              {orig.totalWeightPct.toFixed(2)}%
                            </td>
                            <td className="px-4 py-2 text-right font-mono tabular-nums font-medium text-slate-900">
                              {balWt.toFixed(2)}%
                            </td>
                            <td
                              className={`px-5 py-2 text-right font-mono tabular-nums font-medium ${
                                delta > 0.2
                                  ? 'text-emerald-700'
                                  : delta < -0.2
                                  ? 'text-rose-700'
                                  : 'text-slate-400'
                              }`}
                            >
                              {delta > 0 ? '+' : ''}
                              {delta.toFixed(2)}%
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'overlap' && (
          <OverlapAuditDrawer
            lookThrough={lookThrough}
            fundBreakdowns={fundBreakdowns}
            refreshingFund={refreshingFund}
            onRefreshFund={handleRefreshFund}
            onSelectTicker={handleSelectCompany}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="max-w-[1440px] w-full mx-auto px-5 py-4 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>MacroBlocks · 50% Sector / 25% Macro / 25% Stock Quality framework</span>
        <span>Research cached in Cloud Firestore · Filings &amp; PDFs processed in memory</span>
      </footer>

      {/* Deep Value-Chain Inspector Drawer */}
      {selectedHolding && (
        <CompanyInspector
          holding={selectedHolding}
          company={companies[selectedHolding.ticker]}
          shocks={shocks}
          isResearching={loadingTickers.has(selectedHolding.ticker)}
          isUploadingPdf={uploadingPdfTicker === selectedHolding.ticker}
          researchError={researchError}
          onClose={() => {
            setSelectedTicker(null);
            setResearchError(null);
          }}
          onRefreshResearch={(tk, name) => runCompanyResearch(tk, name, true)}
          onUploadPdf={handleUploadAnnualReportPdf}
          isSignedIn={Boolean(user?.emailVerified)}
        />
      )}

      {/* Upload / Paste Portfolio Modal */}
      <UploadPortfolioModal
        isOpen={uploadModalOpen}
        isProcessing={uploadProcessing}
        statusMessage={uploadStatus}
        error={uploadError}
        onClose={() => setUploadModalOpen(false)}
        onSubmitEntries={handleSubmitPortfolio}
      />

      {/* Transient Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg text-xs font-medium shadow-lg border max-w-sm ${
            toast.tone === 'error'
              ? 'bg-rose-900 text-white border-rose-800'
              : toast.tone === 'success'
              ? 'bg-slate-900 text-white border-slate-800'
              : 'bg-white text-slate-800 border-slate-200'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
