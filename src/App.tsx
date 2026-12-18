/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Transaction, FilterState, ViewTab, PaymentMethod } from './types/data';
import { INITIAL_TRANSACTIONS } from './data/initialData';
import {
  filterTransactions,
  calculateOverviewKPIs,
  calculateTimeSeries,
  calculateProductStats,
  calculatePaymentStats,
  formatCurrency,
} from './utils/analytics';

import { InteractiveTimeSeriesChart } from './components/charts/InteractiveTimeSeriesChart';
import { ProductPerformanceChart } from './components/charts/ProductPerformanceChart';
import { PaymentDistributionChart } from './components/charts/PaymentDistributionChart';
import { WeekdayAndCalendarHeatmap } from './components/charts/WeekdayAndCalendarHeatmap';
import { BasketAndAffinityChart } from './components/charts/BasketAndAffinityChart';
import { GlobalFilterBar } from './components/filter/GlobalFilterBar';
import { FileUploadModal } from './components/upload/FileUploadModal';
import { AiInsightsModal } from './components/insights/AiInsightsModal';
import { WelcomeChoiceScreen } from './components/onboarding/WelcomeChoiceScreen';
import { HowToUseModal } from './components/onboarding/HowToUseModal';
import { AdminAnalyticsModal } from './components/admin/AdminAnalyticsModal';
import { WorkspacesModal } from './components/workspace/WorkspacesModal';
import { logVisitorSession, logAppAction } from './utils/telemetry';
import { auth } from './lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { SavedWorkspace, getLocalWorkspaces } from './utils/workspaceStorage';

import {
  TrendingUp,
  ShoppingBag,
  CreditCard,
  Sun,
  Moon,
  Sparkles,
  LayoutDashboard,
  Upload,
  Database,
  HelpCircle,
  AlertTriangle,
  RotateCcw,
  Menu,
  X,
  Check,
  Cloud,
  Save,
} from 'lucide-react';

const INITIAL_FILTERS: FilterState = {
  search: '',
  selectedProducts: [],
  selectedCategories: [],
  selectedPaymentMethods: [],
  startDate: '2025-08-15',
  endDate: '2025-10-07',
  minPrice: 50,
  maxPrice: 180,
  dayOfWeek: [],
};

export default function App() {
  // Start with empty dataset so user chooses between uploading own data or loading sample data
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [currentTab, setCurrentTab] = useState<ViewTab>('overview');
  const [isDark, setIsDark] = useState<boolean>(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [isWorkspacesModalOpen, setIsWorkspacesModalOpen] = useState(false);
  const [isSandwichMenuOpen, setIsSandwichMenuOpen] = useState<boolean>(false);
  const [datasetName, setDatasetName] = useState<string>('');
  const [isSampleData, setIsSampleData] = useState<boolean>(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [latestAiInsight, setLatestAiInsight] = useState<string | null>(null);
  const [localSavedCount, setLocalSavedCount] = useState<number>(() => getLocalWorkspaces().length);

  // Log visitor session once on mount and subscribe to Firebase Auth state
  useEffect(() => {
    logVisitorSession();
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
    });
    return () => unsubscribe();
  }, []);

  // Keep local saved count synced whenever workspaces modal opens/closes
  useEffect(() => {
    setLocalSavedCount(getLocalWorkspaces().length);
  }, [isWorkspacesModalOpen]);

  // Close sandwich drawer on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isSandwichMenuOpen) {
        setIsSandwichMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSandwichMenuOpen]);

  // Lock body scroll when mobile/tablet sandwich menu is open
  useEffect(() => {
    if (isSandwichMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isSandwichMenuOpen]);

  // Sync dark mode class on document
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  // Filtered transactions (active dataset)
  const filteredData = useMemo(() => {
    if (transactions.length === 0) return [];
    return filterTransactions(transactions, filters);
  }, [transactions, filters]);

  // Calculated metrics dynamically derived from active dataset
  const kpis = useMemo(() => calculateOverviewKPIs(filteredData), [filteredData]);
  const timeSeriesData = useMemo(() => calculateTimeSeries(filteredData), [filteredData]);
  const productStats = useMemo(() => calculateProductStats(filteredData), [filteredData]);
  const paymentStats = useMemo(() => calculatePaymentStats(filteredData), [filteredData]);

  // Smoothly scroll user to the top of the webpage
  const scrollToTop = () => {
    try {
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    } catch {
      window.scrollTo(0, 0);
    }
  };

  // Handler for custom dataset upload
  const handleDataLoaded = (newTx: Transaction[], filename: string) => {
    setTransactions(newTx);
    setDatasetName(`${filename} (${newTx.length} records)`);
    setIsSampleData(false);
    setLatestAiInsight(null);
    logAppAction('Upload Custom Dataset', { filename, recordCount: newTx.length });

    // Intelligently adapt filters to the uploaded dataset's span
    const dates = newTx.map(t => t.date).sort();
    const prices = newTx.map(t => t.price);
    const minPrice = prices.length > 0 ? Math.floor(Math.min(...prices)) : 0;
    const maxPrice = prices.length > 0 ? Math.ceil(Math.max(...prices)) : 200;

    setFilters({
      search: '',
      selectedProducts: [],
      selectedCategories: [],
      selectedPaymentMethods: [],
      startDate: dates[0] || '2025-01-01',
      endDate: dates[dates.length - 1] || '2025-12-31',
      minPrice,
      maxPrice,
      dayOfWeek: [],
    });

    // Scroll to the top of the webpage
    setTimeout(scrollToTop, 50);
  };

  // Handler to load the 116-record sample dataset (notified that it costs 1 use)
  const handleLoadSampleData = () => {
    setTransactions(INITIAL_TRANSACTIONS);
    setDatasetName('Retail Orders Sample (116 records)');
    setIsSampleData(true);
    setLatestAiInsight(null);
    setFilters(INITIAL_FILTERS);
    logAppAction('Load Sample Data', { recordCount: INITIAL_TRANSACTIONS.length });

    // Scroll to the top of the webpage
    setTimeout(scrollToTop, 50);
  };

  // Handler to restore a saved local or cloud workspace
  const handleLoadSavedWorkspace = (ws: SavedWorkspace) => {
    setTransactions(ws.transactions);
    setDatasetName(`${ws.datasetName} (${ws.transactions.length} records)`);
    setIsSampleData(Boolean(ws.isSampleData));
    setLatestAiInsight(ws.lastAiInsight || null);

    if (ws.filters) {
      setFilters(ws.filters);
    } else {
      const dates = ws.transactions.map(t => t.date).sort();
      const prices = ws.transactions.map(t => t.price);
      setFilters({
        search: '',
        selectedProducts: [],
        selectedCategories: [],
        selectedPaymentMethods: [],
        startDate: dates[0] || '2025-01-01',
        endDate: dates[dates.length - 1] || '2025-12-31',
        minPrice: prices.length > 0 ? Math.floor(Math.min(...prices)) : 0,
        maxPrice: prices.length > 0 ? Math.ceil(Math.max(...prices)) : 200,
        dayOfWeek: [],
      });
    }

    setLocalSavedCount(getLocalWorkspaces().length);
    logAppAction('Load Saved Workspace', { source: ws.source, recordCount: ws.transactions.length });
    setTimeout(scrollToTop, 50);
  };

  // Handler to clear / switch dataset back to boot-up onboarding choice
  const handleClearDataset = () => {
    if (window.confirm('Switch dataset? This will return to the setup screen so you can upload a new file or reload sample data.')) {
      setTransactions([]);
      setDatasetName('');
      setIsSampleData(false);
      setLatestAiInsight(null);
      setFilters(INITIAL_FILTERS);
      setTimeout(scrollToTop, 50);
    }
  };

  // Quick interactive slicer handlers
  const handleSelectProduct = (product: string) => {
    if (filters.selectedProducts.includes(product)) {
      setFilters({ ...filters, selectedProducts: [] });
    } else {
      setFilters({ ...filters, selectedProducts: [product] });
    }
  };

  const handleSelectPayment = (method: PaymentMethod) => {
    if (filters.selectedPaymentMethods.includes(method)) {
      setFilters({ ...filters, selectedPaymentMethods: [] });
    } else {
      setFilters({ ...filters, selectedPaymentMethods: [method] });
    }
  };

  const handleSelectDate = (date: string) => {
    if (filters.startDate === date && filters.endDate === date) {
      setFilters({ ...filters, startDate: '2025-08-15', endDate: '2025-10-07' });
    } else {
      setFilters({ ...filters, startDate: date, endDate: date });
    }
  };

  const handleSelectDayOfWeek = (day: string) => {
    if (filters.dayOfWeek.includes(day)) {
      setFilters({ ...filters, dayOfWeek: [] });
    } else {
      setFilters({ ...filters, dayOfWeek: [day] });
    }
  };

  const hasData = transactions.length > 0;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 antialiased transition-colors pb-12">
      {/* 1. Universal Top Bar */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3 sm:gap-6">
          {/* Zone 1: Brand Wordmark & Modern Custom Logo */}
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-700 via-indigo-600 to-sky-400 flex items-center justify-center text-white shadow-xs ring-1 ring-white/20">
              <svg viewBox="0 0 24 24" fill="none" className="w-4.5 h-4.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 19h16" />
                <path d="M7 15V9" />
                <path d="M12 15V5" />
                <path d="M17 15v-4" />
                <circle cx="12" cy="5" r="1.5" fill="currentColor" stroke="none" />
              </svg>
            </div>
            <a href="/" className="text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
              Analytics Studio
            </a>
          </div>

          {/* Zone 2: Navigation Links (Desktop lg+ - Active only when data is loaded) */}
          {hasData ? (
            <nav className="hidden lg:flex items-center gap-6 text-xs font-medium text-slate-600 dark:text-slate-400">
              <button
                onClick={() => setCurrentTab('overview')}
                className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
                  currentTab === 'overview'
                    ? 'text-blue-600 dark:text-blue-400 font-semibold border-b-2 border-blue-600 dark:border-blue-400'
                    : ''
                }`}
              >
                Overview
              </button>
              <button
                onClick={() => setCurrentTab('timeseries')}
                className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
                  currentTab === 'timeseries'
                    ? 'text-blue-600 dark:text-blue-400 font-semibold border-b-2 border-blue-600 dark:border-blue-400'
                    : ''
                }`}
              >
                Velocity & Trends
              </button>
              <button
                onClick={() => setCurrentTab('products')}
                className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
                  currentTab === 'products'
                    ? 'text-blue-600 dark:text-blue-400 font-semibold border-b-2 border-blue-600 dark:border-blue-400'
                    : ''
                }`}
              >
                Products & Share
              </button>
              <button
                onClick={() => setCurrentTab('payments')}
                className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
                  currentTab === 'payments'
                    ? 'text-blue-600 dark:text-blue-400 font-semibold border-b-2 border-blue-600 dark:border-blue-400'
                    : ''
                }`}
              >
                Payment Channels
              </button>
            </nav>
          ) : (
            <div className="hidden lg:flex items-center gap-2 text-xs text-slate-500 font-medium">
              <span>Choose an option below to visualize your data</span>
            </div>
          )}

          {/* Zone 3: Actions, Theme Switcher & Mobile/Tablet Sandwich Toggle */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* How to Use Guide button (Desktop) */}
            <button
              onClick={() => setIsGuideModalOpen(true)}
              className="hidden lg:flex px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 items-center gap-1.5 min-h-[38px] sm:min-h-0"
              title="Learn how to use this app and supported spreadsheet formats"
            >
              <HelpCircle className="w-3.5 h-3.5 text-blue-500" />
              <span>How to Use</span>
            </button>

            {/* AI Insights Button (Only enabled when data is loaded) */}
            {hasData && (
              <button
                onClick={() => setIsAiModalOpen(true)}
                className="px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 rounded-lg transition-all whitespace-nowrap shrink-0 shadow-xs flex items-center gap-1.5 min-h-[38px] sm:min-h-0"
                title="Generate summary of biggest trends with Gemini (3 free analyses per week)"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span className="hidden sm:inline">AI Insights</span>
                <span className="sm:hidden">AI</span>
              </button>
            )}

            {/* Upload Dataset Button (Desktop & Tablet) */}
            <button
              onClick={() => setIsUploadModalOpen(true)}
              className="hidden md:flex px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 items-center gap-1.5 min-h-[38px] sm:min-h-0"
              title="Upload your CSV, TSV, Excel, or JSON file"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload File</span>
            </button>

            {/* Saved Workspaces / Google Sign-In Button (Desktop & Tablet) */}
            <button
              onClick={() => setIsWorkspacesModalOpen(true)}
              className={`hidden md:flex px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 items-center gap-1.5 min-h-[38px] sm:min-h-0 border ${
                authUser
                  ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/70 border-emerald-200 dark:border-emerald-800/80'
                  : 'text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border-transparent'
              }`}
              title={
                authUser
                  ? `Signed in as ${authUser.displayName || 'Google User'} — manage cloud & local workspaces`
                  : 'Save sessions locally or sign in with Google to sync & transfer data'
              }
            >
              <Cloud className={`w-3.5 h-3.5 ${authUser ? 'text-emerald-600 dark:text-emerald-400' : 'text-blue-500'}`} />
              <span>
                {authUser
                  ? (authUser.displayName?.split(' ')[0] || 'Cloud Sync')
                  : 'Save / Sign In'}
              </span>
              {localSavedCount > 0 && (
                <span className="ml-0.5 px-1.5 py-0.5 text-[10px] font-mono font-bold rounded bg-blue-600 text-white leading-none">
                  {localSavedCount}
                </span>
              )}
            </button>

            {/* Theme Toggle Button */}
            <button
              onClick={() => setIsDark(!isDark)}
              className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title={isDark ? 'Switch to daylight theme' : 'Switch to dark theme'}
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
            </button>

            {/* Sandwich / Hamburger Menu Toggle for Mobile & Tablet (< lg) */}
            <button
              onClick={() => setIsSandwichMenuOpen(!isSandwichMenuOpen)}
              className="lg:hidden w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label={isSandwichMenuOpen ? 'Close navigation menu' : 'Open sandwich navigation menu'}
              aria-expanded={isSandwichMenuOpen}
              title="Navigation Menu"
            >
              {isSandwichMenuOpen ? (
                <X className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Sandwich Style Navigation Drawer for Mobile & Tablet (< lg) */}
      {isSandwichMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex justify-end">
          {/* Backdrop Overlay */}
          <div
            onClick={() => setIsSandwichMenuOpen(false)}
            className="fixed inset-0 bg-slate-900/60 dark:bg-black/75 backdrop-blur-xs transition-opacity"
            aria-hidden="true"
          />

          {/* Slide-over Drawer Panel */}
          <aside
            className="relative w-full max-w-xs sm:max-w-sm bg-white dark:bg-slate-900 shadow-2xl flex flex-col z-10 border-l border-slate-200 dark:border-slate-800 overflow-y-auto animate-in slide-in-from-right duration-200"
            aria-label="Mobile and Tablet Navigation"
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-blue-700 via-indigo-600 to-sky-400 flex items-center justify-center text-white shadow-xs">
                  <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 19h16" />
                    <path d="M7 15V9" />
                    <path d="M12 15V5" />
                    <path d="M17 15v-4" />
                    <circle cx="12" cy="5" r="1.5" fill="currentColor" stroke="none" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                    Analytics Studio
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Mobile & Tablet Menu
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsSandwichMenuOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-6 flex-1">
              {/* Dashboard Views Navigation Section */}
              {hasData ? (
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-2 mb-2">
                    Dashboard Views
                  </div>
                  <nav className="space-y-1">
                    {[
                      { id: 'overview' as const, label: 'Overview', desc: 'KPIs, top movers & summary', icon: LayoutDashboard },
                      { id: 'timeseries' as const, label: 'Velocity & Trends', desc: 'Daily trajectory & moving avg', icon: TrendingUp },
                      { id: 'products' as const, label: 'Products & Share', desc: 'Sales rankings & product mix', icon: ShoppingBag },
                      { id: 'payments' as const, label: 'Payment Channels', desc: 'Card vs digital wallet share', icon: CreditCard },
                    ].map(item => {
                      const Icon = item.icon;
                      const isActive = currentTab === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            setCurrentTab(item.id);
                            setIsSandwichMenuOpen(false);
                            scrollToTop();
                          }}
                          className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-all ${
                            isActive
                              ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold border border-blue-200 dark:border-blue-900'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                              isActive ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                            }`}>
                              <Icon className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="text-sm">{item.label}</div>
                              <div className="text-[11px] text-slate-400 dark:text-slate-500 font-normal">
                                {item.desc}
                              </div>
                            </div>
                          </div>
                          {isActive && <Check className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
                        </button>
                      );
                    })}
                  </nav>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  No dataset loaded yet. Choose to input your own file or view sample data from the main screen.
                </div>
              )}

              {/* Studio Actions Section */}
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-2 mb-2">
                  Studio Actions
                </div>
                <div className="space-y-2">
                  {hasData && (
                    <button
                      onClick={() => {
                        setIsSandwichMenuOpen(false);
                        setIsAiModalOpen(true);
                      }}
                      className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium text-sm shadow-xs transition-all"
                    >
                      <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
                        <Sparkles className="w-4 h-4 text-amber-300" />
                      </div>
                      <div className="text-left">
                        <div>Generate AI Insights</div>
                        <div className="text-[11px] text-blue-100 font-normal">Gemini analysis & forecasts</div>
                      </div>
                    </button>
                  )}

                  <button
                    onClick={() => {
                      setIsSandwichMenuOpen(false);
                      setIsWorkspacesModalOpen(true);
                    }}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium text-sm transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${authUser ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400' : 'bg-slate-100 dark:bg-slate-800 text-blue-500'}`}>
                        <Cloud className="w-4 h-4" />
                      </div>
                      <div className="text-left">
                        <div>{authUser ? 'Cloud & Local Workspaces' : 'Save Session / Sign In'}</div>
                        <div className="text-[11px] text-slate-400 dark:text-slate-500 font-normal">
                          {authUser
                            ? `Signed in · ${localSavedCount} local`
                            : 'Local storage or Google Cloud sync'}
                        </div>
                      </div>
                    </div>
                    {localSavedCount > 0 && (
                      <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded bg-blue-600 text-white">
                        {localSavedCount}
                      </span>
                    )}
                  </button>

                  <button
                    onClick={() => {
                      setIsSandwichMenuOpen(false);
                      setIsUploadModalOpen(true);
                    }}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium text-sm transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400">
                      <Upload className="w-4 h-4" />
                    </div>
                    <div className="text-left">
                      <div>Upload Dataset File</div>
                      <div className="text-[11px] text-slate-400 dark:text-slate-500 font-normal">Excel, CSV, TSV, or JSON</div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      setIsSandwichMenuOpen(false);
                      setIsGuideModalOpen(true);
                    }}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium text-sm transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-blue-500">
                      <HelpCircle className="w-4 h-4" />
                    </div>
                    <div className="text-left">
                      <div>How to Use & Guide</div>
                      <div className="text-[11px] text-slate-400 dark:text-slate-500 font-normal">Tutorial & format templates</div>
                    </div>
                  </button>

                  {hasData && (
                    <button
                      onClick={() => {
                        setIsSandwichMenuOpen(false);
                        handleClearDataset();
                      }}
                      className="w-full flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-red-50 dark:hover:bg-red-950/30 text-slate-600 dark:text-slate-400 hover:text-red-600 dark:hover:red-400 font-medium text-sm transition-colors"
                    >
                      <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                        <RotateCcw className="w-4 h-4" />
                      </div>
                      <div className="text-left">
                        <div>Switch / Reset Dataset</div>
                        <div className="text-[11px] text-slate-400 font-normal">Return to onboarding screen</div>
                      </div>
                    </button>
                  )}
                </div>
              </div>

              {/* Display Preferences */}
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-2 mb-2">
                  Display Mode
                </div>
                <button
                  onClick={() => setIsDark(!isDark)}
                  className="w-full flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    {isDark ? <Moon className="w-4 h-4 text-indigo-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
                    <span>{isDark ? 'Dark Theme' : 'Daylight Theme'}</span>
                  </div>
                  <span className="text-xs text-blue-600 dark:text-blue-400 font-medium">Toggle</span>
                </button>
              </div>

              {/* Active Dataset Status pill */}
              {hasData && (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                  <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                    <Database className="w-3.5 h-3.5 text-blue-500" />
                    <span className="truncate">{datasetName}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                    {filteredData.length} active filtered records
                  </div>
                </div>
              )}
            </div>

            {/* Drawer Footer with Author Attribution */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-xs text-slate-500 dark:text-slate-400 text-center space-y-1">
              <div className="font-semibold text-slate-700 dark:text-slate-300">
                Created By Xavier Matos
              </div>
              <div className="text-[11px]">Analytics & Visual Studio</div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Onboarding Screen when NO data is loaded */}
        {!hasData && (
          <WelcomeChoiceScreen
            onLoadSampleData={handleLoadSampleData}
            onOpenUploadModal={() => setIsUploadModalOpen(true)}
            onOpenGuideModal={() => setIsGuideModalOpen(true)}
            onOpenWorkspacesModal={() => setIsWorkspacesModalOpen(true)}
            localSavedCount={localSavedCount}
            isSignedIn={Boolean(authUser)}
          />
        )}

        {/* Full Dashboard when data IS loaded */}
        {hasData && (
          <>
            {/* Sample Data Warning Notice Banner */}
            {isSampleData && (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    <strong>Sample Dataset Active (116 records).</strong> Notice: Running AI analysis on this sample data will count as <strong>1 of your 3 free weekly AI uses</strong>.
                  </span>
                </div>
                <button
                  onClick={() => setIsUploadModalOpen(true)}
                  className="text-xs font-semibold text-blue-700 dark:text-blue-300 hover:underline flex items-center gap-1 shrink-0"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Your Own Data Instead</span>
                </button>
              </div>
            )}

            {/* Executive Headline & Dataset Status Bar */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Executive Analytics & Visual Studio
                </h1>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                  <span className="font-mono font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Database className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>{datasetName}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{filteredData.length} active records</span>
                  <span aria-hidden="true">·</span>
                  <span>{productStats.length} products</span>
                  <span aria-hidden="true">·</span>
                  <span>{paymentStats.length} payment channels</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => setIsWorkspacesModalOpen(true)}
                  className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800/80 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors"
                  title="Save active dataset, filters, and AI summary locally or to your Google Cloud account"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{authUser ? 'Save to Cloud / Local' : 'Save Session'}</span>
                </button>
                <button
                  onClick={() => setIsUploadModalOpen(true)}
                  className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 py-1"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Another File</span>
                </button>
                <button
                  onClick={handleClearDataset}
                  className="text-xs font-medium text-slate-500 hover:text-red-500 dark:text-slate-400 flex items-center gap-1 py-1 ml-1 transition-colors"
                  title="Return to setup choice screen"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Switch Dataset</span>
                </button>
              </div>
            </div>

            {/* Global KPI Strip (Full-width row) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {/* 1. Gross Revenue */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-xs transition-colors">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                  Gross Revenue
                </span>
                <div className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatCurrency(kpis.totalRevenue)}
                </div>
                <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                  Across all filtered sales
                </span>
              </div>

              {/* 2. Units Sold */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-xs transition-colors">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                  Units Sold
                </span>
                <div className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {kpis.totalUnits.toLocaleString()}
                </div>
                <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                  Individual items
                </span>
              </div>

              {/* 3. Unique Orders */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-xs transition-colors">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                  Total Orders
                </span>
                <div className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {kpis.totalOrders}
                </div>
                <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                  Distinct checkout sessions
                </span>
              </div>

              {/* 4. Average Order Value (AOV) */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-xs transition-colors">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                  Avg Order Value
                </span>
                <div className="mt-1 font-mono text-xl font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                  {formatCurrency(kpis.averageOrderValue)}
                </div>
                <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                  Avg basket checkout
                </span>
              </div>

              {/* 5. Top SKU */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-xs transition-colors">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                  Top Revenue SKU
                </span>
                <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white truncate" title={kpis.topProductByRev.product}>
                  {kpis.topProductByRev.product || 'N/A'}
                </div>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono tabular-nums font-medium">
                  {formatCurrency(kpis.topProductByRev.revenue)} ({kpis.topProductByRev.units} units)
                </span>
              </div>

              {/* 6. Dominant Payment */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-xs transition-colors">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                  Top Payment Method
                </span>
                <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {kpis.topPaymentMethod || 'N/A'}
                </div>
                <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono tabular-nums">
                  {formatCurrency(kpis.topPaymentRev)} volume
                </span>
              </div>
            </div>

            {/* Global Interactive Slicers Bar */}
            <GlobalFilterBar
              filters={filters}
              onFilterChange={setFilters}
              onResetFilters={() => setFilters(INITIAL_FILTERS)}
              totalCount={transactions.length}
              filteredCount={filteredData.length}
            />

            {/* TAB 1: OVERVIEW DASHBOARD */}
            {currentTab === 'overview' && (
              <div className="space-y-6">
                {/* AI Insights Spotlight Callout */}
                <div className="bg-gradient-to-r from-blue-500/10 via-indigo-500/10 to-purple-500/10 border border-blue-200/80 dark:border-blue-900/60 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors">
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shrink-0 shadow-xs mt-0.5">
                      <Sparkles className="w-5 h-5 text-amber-300" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                          Simple AI Trend Explainer
                        </h3>
                        <span className="text-[10px] font-mono text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-950 px-2 py-0.5 rounded font-medium">
                          3 free/week
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-2xl leading-relaxed">
                        Instantly explain your sales trends, best products, and growth tips in plain, easy language across your active {filteredData.length} records.
                        {isSampleData && ' (Note: Using sample data counts toward your 3 weekly uses).'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsAiModalOpen(true)}
                    className="px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-all whitespace-nowrap shrink-0 flex items-center justify-center gap-2 min-h-[40px]"
                  >
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>Get AI Insights</span>
                  </button>
                </div>

                {/* Main Interactive Time Series Chart */}
                <InteractiveTimeSeriesChart
                  data={timeSeriesData}
                  onSelectDate={handleSelectDate}
                  selectedDate={filters.startDate === filters.endDate ? filters.startDate : null}
                />

                {/* 2-Column Split: Product Performance + Payment Distribution */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
                  <ProductPerformanceChart
                    data={productStats}
                    onSelectProduct={handleSelectProduct}
                    selectedProduct={filters.selectedProducts[0] || null}
                  />
                  <PaymentDistributionChart
                    data={paymentStats}
                    onSelectPayment={handleSelectPayment}
                    selectedPayment={filters.selectedPaymentMethods[0] || null}
                  />
                </div>

                {/* Weekday Rhythm & Heatmap */}
                <WeekdayAndCalendarHeatmap
                  transactions={filteredData}
                  onSelectDate={handleSelectDate}
                  onSelectDayOfWeek={handleSelectDayOfWeek}
                  selectedDay={filters.dayOfWeek[0] || null}
                />

                {/* Basket Multiplicity & Affinity */}
                <BasketAndAffinityChart transactions={filteredData} />
              </div>
            )}

            {/* TAB 2: TIME SERIES & VELOCITY */}
            {currentTab === 'timeseries' && (
              <div className="space-y-6">
                <InteractiveTimeSeriesChart
                  data={timeSeriesData}
                  onSelectDate={handleSelectDate}
                  selectedDate={filters.startDate === filters.endDate ? filters.startDate : null}
                />

                <WeekdayAndCalendarHeatmap
                  transactions={filteredData}
                  onSelectDate={handleSelectDate}
                  onSelectDayOfWeek={handleSelectDayOfWeek}
                  selectedDay={filters.dayOfWeek[0] || null}
                />
              </div>
            )}

            {/* TAB 3: PRODUCTS & SHARE */}
            {currentTab === 'products' && (
              <div className="space-y-6">
                <ProductPerformanceChart
                  data={productStats}
                  onSelectProduct={handleSelectProduct}
                  selectedProduct={filters.selectedProducts[0] || null}
                />

                <BasketAndAffinityChart transactions={filteredData} />
              </div>
            )}

            {/* TAB 4: PAYMENT CHANNELS */}
            {currentTab === 'payments' && (
              <div className="space-y-6">
                <PaymentDistributionChart
                  data={paymentStats}
                  onSelectPayment={handleSelectPayment}
                  selectedPayment={filters.selectedPaymentMethods[0] || null}
                />

                {/* Cross-channel matrix: Payment Method by Category */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
                  <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      Payment Method × Product Category Cross-Tabulation
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Understand which product categories drive cash vs card vs digital wallet transactions
                    </p>
                  </div>

                  <div className="mt-4 border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                        <tr>
                          <th className="px-3 py-2.5 font-semibold">Category</th>
                          <th className="px-3 py-2.5 font-semibold text-right">Credit Card</th>
                          <th className="px-3 py-2.5 font-semibold text-right">Debit Card</th>
                          <th className="px-3 py-2.5 font-semibold text-right">eWallet</th>
                          <th className="px-3 py-2.5 font-semibold text-right">Cash</th>
                          <th className="px-3 py-2.5 font-semibold text-right font-bold">Total Rev</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                        {(() => {
                          const categories = Array.from(new Set(filteredData.map(t => t.category)));
                          return categories.map(cat => {
                            const inCat = filteredData.filter(t => t.category === cat);
                            const cc = inCat.filter(t => t.paymentMethod === 'Credit Card').reduce((s, t) => s + t.price, 0);
                            const dc = inCat.filter(t => t.paymentMethod === 'Debit Card').reduce((s, t) => s + t.price, 0);
                            const ew = inCat.filter(t => t.paymentMethod === 'eWallet').reduce((s, t) => s + t.price, 0);
                            const cash = inCat.filter(t => t.paymentMethod === 'Cash').reduce((s, t) => s + t.price, 0);
                            const total = cc + dc + ew + cash;

                            return (
                              <tr key={cat} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                <td className="px-3 py-2.5 font-sans font-medium text-slate-900 dark:text-white">
                                  {cat}
                                </td>
                                <td className="px-3 py-2.5 text-right tabular-nums">{formatCurrency(cc)}</td>
                                <td className="px-3 py-2.5 text-right tabular-nums">{formatCurrency(dc)}</td>
                                <td className="px-3 py-2.5 text-right tabular-nums">{formatCurrency(ew)}</td>
                                <td className="px-3 py-2.5 text-right tabular-nums">{formatCurrency(cash)}</td>
                                <td className="px-3 py-2.5 text-right font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                                  {formatCurrency(total)}
                                </td>
                              </tr>
                            );
                          });
                        })()}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-6 mt-12 bg-white dark:bg-slate-900 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400 font-mono">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-700 dark:text-slate-300">Analytics Studio</span>
            <span>·</span>
            <span className="text-slate-600 dark:text-slate-400 font-medium">Created By Xavier Matos</span>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {hasData ? (
              <>
                <span>{filteredData.length} active records in memory</span>
                <span>·</span>
                <button
                  onClick={handleClearDataset}
                  className="text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Switch Dataset
                </button>
                <span>·</span>
              </>
            ) : (
              <>
                <span>Ready for data input</span>
                <span>·</span>
              </>
            )}
            <button
              onClick={() => setIsAdminModalOpen(true)}
              className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
              title="Open Admin Analytics Dashboard"
            >
              Admin Analytics
            </button>
          </div>
        </div>
      </footer>

      {/* Upload Custom Dataset Modal */}
      <FileUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onDataLoaded={handleDataLoaded}
      />

      {/* How To Use Guide Modal */}
      <HowToUseModal
        isOpen={isGuideModalOpen}
        onClose={() => setIsGuideModalOpen(false)}
        onOpenUpload={() => setIsUploadModalOpen(true)}
      />

      {/* AI Insights Modal */}
      <AiInsightsModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        transactions={filteredData}
        initialInsight={latestAiInsight}
        onInsightGenerated={(txt) => setLatestAiInsight(txt)}
      />

      {/* Saved Workspaces & Cloud Sync Modal */}
      <WorkspacesModal
        isOpen={isWorkspacesModalOpen}
        onClose={() => setIsWorkspacesModalOpen(false)}
        user={authUser}
        currentTransactions={transactions}
        currentDatasetName={datasetName}
        currentIsSample={isSampleData}
        currentFilters={filters}
        latestAiInsight={latestAiInsight}
        onLoadWorkspace={handleLoadSavedWorkspace}
      />

      {/* Admin Analytics Modal */}
      <AdminAnalyticsModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
      />
    </div>
  );
}
