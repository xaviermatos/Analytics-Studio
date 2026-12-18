import React, { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle2, AlertCircle, X, Download, HelpCircle } from 'lucide-react';
import { parseUploadedFile, ParseResult, downloadSampleCsvTemplate } from '../../utils/fileParser';
import { Transaction } from '../../types/data';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onDataLoaded: (transactions: Transaction[], filename: string) => void;
}

export const FileUploadModal: React.FC<Props> = ({ isOpen, onClose, onDataLoaded }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileProcess = async (file: File) => {
    setIsLoading(true);
    setError(null);
    setParseResult(null);
    setFileName(file.name);

    try {
      const result = await parseUploadedFile(file);
      setParseResult(result);
    } catch (err: any) {
      setError(err.message || 'Failed to parse file.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const handleApplyData = () => {
    if (parseResult && parseResult.transactions.length > 0) {
      onDataLoaded(parseResult.transactions, fileName);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Upload Custom Dataset
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Load your own data to generate instant multi-dimensional charts & analysis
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
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {/* Compatible Formats Banner */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-blue-500" />
                <span>Compatible File Types</span>
              </span>
              <button
                onClick={downloadSampleCsvTemplate}
                className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 font-medium"
              >
                <Download className="w-3 h-3" />
                <span>Download Sample Template</span>
              </button>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1 font-mono text-[11px]">
              <div className="p-1.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                <span className="font-bold text-green-600 dark:text-green-400">.XLSX</span>
                <span className="block text-[9px] text-slate-400">Excel Workbook</span>
              </div>
              <div className="p-1.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                <span className="font-bold text-teal-600 dark:text-teal-400">.XLS</span>
                <span className="block text-[9px] text-slate-400">Legacy Excel</span>
              </div>
              <div className="p-1.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                <span className="font-bold text-blue-600 dark:text-blue-400">.CSV</span>
                <span className="block text-[9px] text-slate-400">Comma Delimited</span>
              </div>
              <div className="p-1.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                <span className="font-bold text-purple-600 dark:text-purple-400">.TSV</span>
                <span className="block text-[9px] text-slate-400">Tab Delimited</span>
              </div>
              <div className="p-1.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                <span className="font-bold text-emerald-600 dark:text-emerald-400">.JSON</span>
                <span className="block text-[9px] text-slate-400">Objects Array</span>
              </div>
              <div className="p-1.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                <span className="font-bold text-amber-600 dark:text-amber-400">.TXT</span>
                <span className="block text-[9px] text-slate-400">Delimited Rows</span>
              </div>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 pt-0.5 leading-relaxed">
              Accepts columns like: <strong>Order Number, Product/Item, Price/Amount, Date, Payment Method</strong>. If your headers differ, our parser auto-detects numerical and categorical fields automatically.
            </p>
          </div>

          {/* Drag & Drop Zone */}
          <div
            onDragOver={e => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`p-6 border-2 border-dashed rounded-xl text-center cursor-pointer transition-all ${
              isDragging
                ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/20'
                : 'border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 bg-slate-50/50 dark:bg-slate-800/20'
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              accept=".xlsx,.xls,.csv,.tsv,.json,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv,text/tab-separated-values,application/json,text/plain"
              className="hidden"
              onChange={e => {
                if (e.target.files && e.target.files[0]) {
                  handleFileProcess(e.target.files[0]);
                }
              }}
            />
            <FileText className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <span className="text-sm font-semibold text-slate-900 dark:text-white block">
              {isLoading ? 'Validating & parsing spreadsheet...' : 'Drag & Drop file here, or click to browse'}
            </span>
            <span className="text-xs text-slate-400 mt-1 block">
              Maximum upload size: 5MB (up to 5,000 rows, macro-free)
            </span>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Parse Success Preview */}
          {parseResult && (
            <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs space-y-2">
              <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Successfully Parsed: {fileName}</span>
              </div>
              <div className="font-mono text-slate-700 dark:text-slate-300 text-[11px] space-y-0.5 pl-6">
                <div>Total Records: <strong>{parseResult.rowCount} rows</strong></div>
                <div>Detected Columns: {parseResult.columnsDetected.join(', ')}</div>
                {parseResult.warnings.length > 0 && (
                  <div className="text-amber-600 dark:text-amber-400 text-[10px] pt-1">
                    Note: {parseResult.warnings.join(' ')}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            disabled={!parseResult || parseResult.transactions.length === 0}
            onClick={handleApplyData}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white shadow-xs transition-colors"
          >
            Load into Analytics Studio
          </button>
        </div>
      </div>
    </div>
  );
};
