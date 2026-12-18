import React from 'react';
import {
  X,
  HelpCircle,
  Upload,
  BarChart3,
  Sparkles,
  Download,
  AlertTriangle,
  Key,
  FileSpreadsheet,
  CheckCircle2,
} from 'lucide-react';
import { downloadSampleCsvTemplate } from '../../utils/fileParser';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onOpenUpload: () => void;
}

export const HowToUseModal: React.FC<Props> = ({ isOpen, onClose, onOpenUpload }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <HelpCircle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                How to Use Analytics Studio
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Simple guide explaining what the app is for and how to use it
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-6 flex-1 text-xs">
          {/* 1. What the App Is Used For */}
          <div className="space-y-2">
            <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-blue-500" />
              <span>What Is Analytics Studio?</span>
            </h4>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              Analytics Studio is a visual workspace created for business owners, managers, and anyone who wants to turn order spreadsheets into clear visual stories. Instead of staring at rows and columns, you can see revenue speed over time, which items sell best, how people prefer to pay, and which days bring in the most sales.
            </p>
          </div>

          {/* 2. Step by Step Guide */}
          <div className="space-y-3">
            <h4 className="font-bold text-sm text-slate-900 dark:text-white">
              How to Use It in 3 Easy Steps
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                <span className="w-5 h-5 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-[10px]">
                  1
                </span>
                <span className="font-bold text-slate-900 dark:text-white block">
                  Add Your Data
                </span>
                <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed">
                  Upload your own Excel (.xlsx/.xls), CSV, TSV, or JSON file, or click &quot;Explore Sample Retail Data&quot;.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                <span className="w-5 h-5 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center text-[10px]">
                  2
                </span>
                <span className="font-bold text-slate-900 dark:text-white block">
                  Click to Filter
                </span>
                <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed">
                  Click on any bar, pie slice, or date to immediately filter your totals and basket sizes.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                <span className="w-5 h-5 rounded-full bg-purple-600 text-white font-bold flex items-center justify-center text-[10px]">
                  3
                </span>
                <span className="font-bold text-slate-900 dark:text-white block">
                  AI Trend Reports
                </span>
                <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed">
                  Click &quot;AI Insights&quot; anytime to get a plain-English explanation of your top winners and easy growth tips.
                </p>
              </div>
            </div>
          </div>

          {/* 3. Compatible File Formats & Columns */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
                <span>Compatible File Types & Columns</span>
              </span>
              <button
                onClick={downloadSampleCsvTemplate}
                className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 font-semibold"
              >
                <Download className="w-3 h-3" />
                <span>Download Sample CSV</span>
              </button>
            </div>

            <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
              We support <strong>.xlsx, .xls, .csv, .tsv, .txt, and .json</strong> files (up to 5MB). Our parser automatically looks for columns with these names:
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] font-mono">
              <div className="p-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                <span className="font-bold text-blue-600 dark:text-blue-400 block">Order ID</span>
                <span className="text-[9px] text-slate-400">Order Number</span>
              </div>
              <div className="p-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                <span className="font-bold text-blue-600 dark:text-blue-400 block">Product</span>
                <span className="text-[9px] text-slate-400">Item name</span>
              </div>
              <div className="p-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                <span className="font-bold text-blue-600 dark:text-blue-400 block">Price</span>
                <span className="text-[9px] text-slate-400">Amount / Cost</span>
              </div>
              <div className="p-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                <span className="font-bold text-blue-600 dark:text-blue-400 block">Date</span>
                <span className="text-[9px] text-slate-400">YYYY-MM-DD</span>
              </div>
              <div className="p-2 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                <span className="font-bold text-blue-600 dark:text-blue-400 block">Payment</span>
                <span className="text-[9px] text-slate-400">Card, Cash, etc.</span>
              </div>
            </div>
          </div>

          {/* 4. Weekly Token Protection Policy */}
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 space-y-2">
            <div className="flex items-center gap-2 font-bold">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Token Protection Policy (3 Uses / Week)</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              Because this studio is shared publicly on LinkedIn, free AI trend reports are strictly capped at <strong>3 uses per week per user</strong> to prevent token abuse.
            </p>
            <p className="text-[11px] leading-relaxed">
              <strong>Notice:</strong> Using the pre-loaded sample retail dataset will cost you <strong>1 of your 3 weekly uses</strong>. If you want unlimited instant reports with no weekly limits, you can enter your personal free Gemini API key anytime in the AI Insights window!
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex items-center justify-between">
          <button
            onClick={() => {
              onClose();
              onOpenUpload();
            }}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload My Data</span>
          </button>

          <button
            onClick={onClose}
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
