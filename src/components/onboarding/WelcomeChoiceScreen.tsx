import React, { useState } from 'react';
import {
  Upload,
  Database,
  BarChart3,
  Sparkles,
  SlidersHorizontal,
  HelpCircle,
  Download,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  Cloud,
} from 'lucide-react';
import { downloadSampleCsvTemplate } from '../../utils/fileParser';

interface Props {
  onLoadSampleData: () => void;
  onOpenUploadModal: () => void;
  onOpenGuideModal: () => void;
  onOpenWorkspacesModal: () => void;
  localSavedCount: number;
  isSignedIn: boolean;
}

export const WelcomeChoiceScreen: React.FC<Props> = ({
  onLoadSampleData,
  onOpenUploadModal,
  onOpenGuideModal,
  onOpenWorkspacesModal,
  localSavedCount,
  isSignedIn,
}) => {
  const [showSampleWarningModal, setShowSampleWarningModal] = useState(false);

  const confirmLoadSample = () => {
    setShowSampleWarningModal(false);
    onLoadSampleData();
  };

  return (
    <div className="max-w-5xl mx-auto py-8 sm:py-12 space-y-10 px-4">
      {/* 1. Hero Headline & What App Is Used For */}
      <div className="text-center space-y-4 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/70 border border-blue-200 dark:border-blue-900 text-blue-700 dark:text-blue-300 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span>Interactive Visual Analytics & Plain-English AI</span>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
          Visual Sales Analytics Made Simple
        </h1>

        <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
          Welcome to <strong>Analytics Studio</strong>. This app turns raw sales numbers and order lists into clear, interactive visual charts and easy-to-read trend summaries anyone can understand—no spreadsheets or complicated software required.
        </p>

        <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={onOpenGuideModal}
            className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 transition-colors"
          >
            <HelpCircle className="w-3.5 h-3.5 text-blue-500" />
            <span>Read How to Use This App</span>
          </button>
          <button
            onClick={downloadSampleCsvTemplate}
            className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-emerald-500" />
            <span>Download Sample CSV Template</span>
          </button>
          <button
            onClick={onOpenWorkspacesModal}
            className="text-xs font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/60 flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-900 transition-colors"
          >
            <Cloud className="w-3.5 h-3.5 text-blue-500" />
            <span>
              {isSignedIn
                ? 'My Cloud Workspaces'
                : localSavedCount > 0
                ? `Resume Saved (${localSavedCount}) / Sign In`
                : 'Sign In / Saved Data'}
            </span>
          </button>
        </div>
      </div>

      {/* 2. How to Use in 3 Plain English Steps */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            How It Works (In 3 Easy Steps)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Everything in this studio is designed to be effortless and layman-friendly.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Step 1 */}
          <div className="flex flex-col space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-base shrink-0">
              1
            </div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              Choose or Upload Data
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Upload your own file (.csv, .tsv, .json, .txt) with your orders, or explore the pre-loaded 116-record retail clothing dataset.
            </p>
          </div>

          {/* Step 2 */}
          <div className="flex flex-col space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-base shrink-0">
              2
            </div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              Click & Slice Interactive Charts
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Click on any product, payment type, or date on any chart to immediately filter your totals and see how numbers connect.
            </p>
          </div>

          {/* Step 3 */}
          <div className="flex flex-col space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold text-base shrink-0">
              3
            </div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              Get Plain-English AI Reports
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Click &quot;AI Insights&quot; to get an automated 3-section summary explaining what the numbers show, top selling winners, and easy tips to grow.
            </p>
          </div>
        </div>
      </div>

      {/* 3. The Boot Up Choice Section */}
      <div className="space-y-4">
        <div className="text-center space-y-1">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            How would you like to start?
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Select one of the two options below to begin:
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {/* Option A: Upload Own Data */}
          <div className="bg-white dark:bg-slate-900 border-2 border-blue-500/40 hover:border-blue-500 rounded-2xl p-6 sm:p-7 shadow-sm transition-all flex flex-col justify-between relative group">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/80 px-2.5 py-1 rounded-md">
                  Option 1 · Recommended
                </span>
                <span className="text-[11px] text-slate-400 font-mono">
                  CSV, TSV, JSON, TXT
                </span>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Upload className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Input / Upload Your Own Data
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    Upload your business sales spreadsheet or drag and drop a file. Our intelligent parser automatically maps columns for Order #, Product, Price, Date, and Payment Method.
                  </p>
                </div>
              </div>

              <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-2 pt-2">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Instant personalized charts tailored to your data</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>100% private in-browser processing</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Downloadable CSV template included</span>
                </li>
              </ul>
            </div>

            <div className="pt-6 mt-6 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <button
                onClick={onOpenUploadModal}
                className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-xs transition-colors flex items-center justify-center gap-2"
              >
                <Upload className="w-4 h-4" />
                <span>Upload My File</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Option B: Explore Sample Data */}
          <div className="bg-white dark:bg-slate-900 border-2 border-amber-500/30 hover:border-amber-500 rounded-2xl p-6 sm:p-7 shadow-sm transition-all flex flex-col justify-between relative group">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/80 px-2.5 py-1 rounded-md">
                  Option 2 · Demo Dataset
                </span>
                <span className="text-[11px] text-slate-400 font-mono">
                  116 retail records
                </span>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Database className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Explore Sample Retail Data
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    Test the studio with 116 clothing orders (TT-1001 to TT-1098), spanning 12 products, 4 payment channels, and 54 days of transactions.
                  </p>
                </div>
              </div>

              {/* Warning notice about 1 use */}
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Notice: Using Sample Data Costs 1 Use</span>
                </div>
                <p className="text-[11px] leading-relaxed">
                  To protect our shared tokens from abuse, loading and analyzing this sample data with AI will count as <strong>1 of your 3 free uses this week</strong>.
                </p>
              </div>

              <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-2 pt-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Pre-filled retail apparel store data</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Experience all charts and velocity graphs immediately</span>
                </li>
              </ul>
            </div>

            <div className="pt-6 mt-6 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <button
                onClick={() => setShowSampleWarningModal(true)}
                className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-sm shadow-xs transition-colors flex items-center justify-center gap-2"
              >
                <Database className="w-4 h-4" />
                <span>Load Sample Data (Costs 1 Use)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal for Loading Sample Data */}
      {showSampleWarningModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-2">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Load Sample Data?
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Loading and analyzing the 116-record sample dataset will count as <strong>1 of your 3 free uses this week</strong> to protect tokens from overload.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                If you have your own CSV or spreadsheet file, you can upload it instead without using sample allocations.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => setShowSampleWarningModal(false)}
                className="px-4 py-2.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Cancel / Upload Own
              </button>
              <button
                onClick={confirmLoadSample}
                className="px-4 py-2.5 text-xs font-semibold rounded-xl bg-amber-600 hover:bg-amber-700 text-white shadow-xs transition-colors"
              >
                Yes, Load Sample Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
