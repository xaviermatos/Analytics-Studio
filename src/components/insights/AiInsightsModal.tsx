import React, { useState, useEffect } from 'react';
import { Sparkles, Copy, Check, X, RefreshCw, AlertCircle, Key, Lock, CheckCircle2, Sliders, AlertTriangle } from 'lucide-react';
import { Transaction } from '../../types/data';
import {
  calculateOverviewKPIs,
  calculateProductStats,
  calculatePaymentStats,
  calculateWeekdayStats,
} from '../../utils/analytics';
import { logAppAction } from '../../utils/telemetry';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  transactions: Transaction[];
  initialInsight?: string | null;
  onInsightGenerated?: (insightText: string) => void;
}

const AVAILABLE_MODELS = [
  { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite (Fastest & Lowest Cost)' },
  { id: 'gemini-flash-latest', label: 'Gemini Flash Latest (Standard Fallback)' },
  { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (Balanced Intelligence)' },
  { id: 'gemini-4-argon', label: 'Gemini 4 Argon (Advanced Deep Reasoning)' },
];

export const AiInsightsModal: React.FC<Props> = ({
  isOpen,
  onClose,
  transactions,
  initialInsight,
  onInsightGenerated,
}) => {
  const [loading, setLoading] = useState(false);
  const [insights, setInsights] = useState<string | null>(initialInsight || null);
  const [error, setError] = useState<string | null>(null);
  const [customFocus, setCustomFocus] = useState('');
  const [copied, setCopied] = useState(false);

  // Custom API key & model settings
  const [userApiKey, setUserApiKey] = useState(() => localStorage.getItem('user_gemini_api_key') || '');
  const [selectedModel, setSelectedModel] = useState(() => localStorage.getItem('user_gemini_model') || 'gemini-3.1-flash-lite');
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [modelUsed, setModelUsed] = useState<string>('gemini-3.1-flash-lite');

  // Personal API key model switch recommendation prompt (waiting for user verification)
  const [modelSwitchPrompt, setModelSwitchPrompt] = useState<{
    failedModel: string;
    failedModelLabel: string;
    suggestedModel: string;
    suggestedModelLabel: string;
    reason: string;
  } | null>(null);

  // Weekly quota tracking (3 uses per 7 days per user)
  const [weeklyUsageCount, setWeeklyUsageCount] = useState<number>(0);
  const [maxWeeklyUsage, setMaxWeeklyUsage] = useState<number>(3);
  const [remainingWeekly, setRemainingWeekly] = useState<number>(3);
  const [resetTimeFormatted, setResetTimeFormatted] = useState<string | null>(null);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [dailyCircuitTripped, setDailyCircuitTripped] = useState(false);
  const [validatingKey, setValidatingKey] = useState(false);
  const [keyValidationMsg, setKeyValidationMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (userApiKey) {
      localStorage.setItem('user_gemini_api_key', userApiKey);
    } else {
      localStorage.removeItem('user_gemini_api_key');
    }
  }, [userApiKey]);

  useEffect(() => {
    localStorage.setItem('user_gemini_model', selectedModel);
  }, [selectedModel]);

  // Query server quota when modal opens
  const fetchQuota = async () => {
    if (userApiKey.trim()) {
      setQuotaExceeded(false);
      return;
    }
    try {
      const res = await fetch('/api/ai/quota', {
        credentials: 'same-origin',
      });
      if (res.ok) {
        const data = await res.json();
        setWeeklyUsageCount(data.weeklyUsageCount ?? 0);
        setMaxWeeklyUsage(data.maxWeeklyUsage ?? 3);
        setRemainingWeekly(data.remainingWeekly ?? 3);
        setResetTimeFormatted(data.resetTimeFormatted ?? null);
        setDailyCircuitTripped(Boolean(data.dailyCircuitBreakerTripped));
        if (data.isQuotaExceeded) {
          setQuotaExceeded(true);
          setShowKeyInput(true);
        } else {
          setQuotaExceeded(false);
        }
      }
    } catch (err) {
      console.warn('Could not fetch quota status:', err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchQuota();
      if (initialInsight !== undefined) {
        setInsights(initialInsight);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialInsight]);

  const handleValidateKey = async () => {
    const trimmed = userApiKey.trim();
    if (!trimmed) {
      setKeyValidationMsg({ ok: false, text: 'Please enter a personal Gemini API key first.' });
      return;
    }
    setValidatingKey(true);
    setKeyValidationMsg(null);
    try {
      const res = await fetch('/api/validate-key', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'x-gemini-api-key': trimmed,
        },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (res.ok && data.valid) {
        setKeyValidationMsg({ ok: true, text: data.message || 'Personal Gemini API key verified!' });
      } else {
        setKeyValidationMsg({ ok: false, text: data?.error || 'Key verification failed.' });
      }
    } catch {
      setKeyValidationMsg({ ok: false, text: 'Unable to reach verification server.' });
    } finally {
      setValidatingKey(false);
    }
  };

  if (!isOpen) return null;

  const handleGenerate = async (focusText?: string, overrideModel?: string) => {
    // If quota exceeded and no personal key entered, prompt key input
    if (quotaExceeded && !userApiKey.trim()) {
      setShowKeyInput(true);
      return;
    }

    setLoading(true);
    setError(null);
    setModelSwitchPrompt(null);

    const modelToUse = overrideModel || selectedModel;

    try {
      const kpis = calculateOverviewKPIs(transactions);
      const products = calculateProductStats(transactions).slice(0, 6);
      const payments = calculatePaymentStats(transactions);
      const weekdays = calculateWeekdayStats(transactions);

      const datasetSummary = {
        totalRevenue: kpis.totalRevenue,
        totalUnits: kpis.totalUnits,
        totalOrders: kpis.totalOrders,
        averageOrderValue: kpis.averageOrderValue,
        topProduct: kpis.topProductByRev.product,
        topPaymentMethod: kpis.topPaymentMethod,
        dateSpan: `${transactions[0]?.date || 'N/A'} to ${transactions[transactions.length - 1]?.date || 'N/A'}`,
      };

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (userApiKey.trim()) {
        headers['x-gemini-api-key'] = userApiKey.trim();
      }

      const res = await fetch('/api/ai/insights', {
        method: 'POST',
        credentials: 'same-origin',
        headers,
        body: JSON.stringify({
          datasetSummary,
          topProducts: products.map(p => ({
            name: p.product,
            revenue: p.totalRevenue,
            units: p.unitsSold,
            share: p.revenueShare,
          })),
          paymentBreakdown: payments.map(p => ({
            method: p.paymentMethod,
            revenue: p.revenue,
            ordersCount: p.count,
            share: p.revenueShare,
          })),
          weekdayStats: weekdays.map(w => ({
            day: w.day,
            revenue: w.revenue,
            orders: w.orders,
          })),
          customPrompt: focusText || customFocus,
          requestedModel: userApiKey.trim() ? modelToUse : undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        // Fail-safe: Personal API key ran out of quota or high demand on selected model
        if (data.userKeyQuotaExhausted) {
          setModelSwitchPrompt({
            failedModel: data.failedModel,
            failedModelLabel: data.failedModelLabel,
            suggestedModel: data.suggestedModel,
            suggestedModelLabel: data.suggestedModelLabel,
            reason: data.reason,
          });
          return;
        }

        if (
          res.status === 429 &&
          (data.code === 'WEEKLY_FREE_LIMIT_EXCEEDED' || data.quotaExceeded)
        ) {
          setQuotaExceeded(true);
          setShowKeyInput(true);
          setRemainingWeekly(0);
          setDailyCircuitTripped(Boolean(data.dailyCircuitBreakerTripped));
          if (data.weeklyUsageCount !== undefined) setWeeklyUsageCount(data.weeklyUsageCount);
          if (data.resetTimeFormatted) setResetTimeFormatted(data.resetTimeFormatted);
        }
        throw new Error(data.error || 'Failed to fetch insights from server.');
      }

      setInsights(data.insights);
      onInsightGenerated?.(data.insights);
      if (data.modelUsed) setModelUsed(data.modelUsed);
      logAppAction('Generate AI Insights', { model: data.modelUsed || 'default' });
      if (data.remainingWeekly !== undefined) {
        setRemainingWeekly(typeof data.remainingWeekly === 'number' ? data.remainingWeekly : 3);
      }
      if (data.weeklyUsageCount !== undefined) {
        setWeeklyUsageCount(data.weeklyUsageCount);
      }
      if (data.resetTimeFormatted !== undefined) {
        setResetTimeFormatted(data.resetTimeFormatted);
      }
      if (data.remainingWeekly === 0 && !userApiKey.trim()) {
        setQuotaExceeded(true);
        setShowKeyInput(true);
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred while analyzing the dataset.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmModelSwitch = () => {
    if (!modelSwitchPrompt) return;
    const newModel = modelSwitchPrompt.suggestedModel;
    setSelectedModel(newModel);
    localStorage.setItem('user_gemini_model', newModel);
    const promptToRun = customFocus;
    setModelSwitchPrompt(null);
    setError(null);
    // Re-run with user verified alternative model
    handleGenerate(promptToRun, newModel);
  };

  const handleCopy = () => {
    if (!insights) return;
    navigator.clipboard.writeText(insights);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Automated AI Trend Insights
                </h3>
                <span className="text-[10px] font-mono text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950 px-2 py-0.5 rounded font-medium">
                  Model: {userApiKey.trim() ? selectedModel : modelUsed}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Clear, simple trends analysis for your active {transactions.length} records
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

        {/* Body Content */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {/* Weekly Token Protection & Quota Card */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 text-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                <Key className="w-3.5 h-3.5 text-blue-500" />
                <span>Weekly Usage & Token Protection</span>
              </div>

              <button
                onClick={() => setShowKeyInput(!showKeyInput)}
                className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 font-medium"
              >
                <Sliders className="w-3 h-3" />
                <span>{showKeyInput ? 'Hide Settings' : 'Custom Key & Model Settings'}</span>
              </button>
            </div>

            {/* Weekly Usage Breakdown */}
            {userApiKey.trim() ? (
              <div className="flex items-center gap-2 text-[11px] text-emerald-600 dark:text-emerald-400 font-mono">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span><strong>Custom Gemini Key Active:</strong> Unlimited usage (bypasses weekly limits)</span>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 font-mono">
                  <span className="flex items-center gap-1.5">
                    <span>Weekly Free Limit:</span>
                    <strong className="text-slate-900 dark:text-white">3 uses per week</strong>
                  </span>
                  <span>
                    Used: <strong className={weeklyUsageCount >= 3 ? 'text-amber-600 font-bold' : 'text-blue-600 dark:text-blue-400'}>{weeklyUsageCount} / 3</strong> ({remainingWeekly} left)
                  </span>
                </div>

                {/* Visual 3-slot progress indicator */}
                <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                  {[0, 1, 2].map((slotIndex) => {
                    const isUsed = slotIndex < weeklyUsageCount;
                    return (
                      <div
                        key={slotIndex}
                        className={`h-2 rounded-full transition-all ${
                          isUsed
                            ? 'bg-amber-500 dark:bg-amber-600'
                            : 'bg-slate-200 dark:bg-slate-700'
                        }`}
                        title={isUsed ? `Use ${slotIndex + 1} of 3 consumed` : `Use ${slotIndex + 1} of 3 available`}
                      />
                    );
                  })}
                </div>

                {resetTimeFormatted && (
                  <p className="text-[10px] text-slate-400 font-mono">
                    Next free use refreshes in: <strong className="text-slate-600 dark:text-slate-300">{resetTimeFormatted}</strong>
                  </p>
                )}
              </div>
            )}

            {/* Custom Key & Model Section */}
            {showKeyInput && (
              <div className="pt-2.5 border-t border-slate-200/60 dark:border-slate-700 space-y-2.5">
                <div>
                  <label className="block text-[11px] text-slate-600 dark:text-slate-300 mb-1 font-medium">
                    Personal Gemini API Key (Bypasses 3/week limit for unlimited use):
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="password"
                      placeholder="AIzaSy..."
                      value={userApiKey}
                      onChange={e => {
                        setUserApiKey(e.target.value);
                        setKeyValidationMsg(null);
                      }}
                      className="flex-1 text-xs px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg text-slate-900 dark:text-white font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleValidateKey}
                      disabled={validatingKey || !userApiKey.trim()}
                      className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 text-white disabled:opacity-40 transition-colors shrink-0"
                    >
                      {validatingKey ? 'Checking...' : 'Verify Key'}
                    </button>
                  </div>
                  {keyValidationMsg && (
                    <p
                      className={`text-[10px] mt-1 font-medium ${
                        keyValidationMsg.ok
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {keyValidationMsg.text}
                    </p>
                  )}
                  <p className="text-[10px] text-slate-400 mt-1">
                    Free keys are available at Google AI Studio. Your key stays in your browser and is sent securely via request headers.
                  </p>
                </div>

                {userApiKey.trim() ? (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[11px] text-slate-600 dark:text-slate-300 font-medium">
                        Select AI Model (Your Key):
                      </label>
                      <span className="text-[10px] text-blue-600 dark:text-blue-400 font-mono">
                        Active: {selectedModel}
                      </span>
                    </div>
                    <select
                      value={selectedModel}
                      onChange={e => {
                        setSelectedModel(e.target.value);
                        setModelUsed(e.target.value);
                      }}
                      className="w-full text-xs px-2.5 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg text-slate-900 dark:text-white font-medium"
                    >
                      {AVAILABLE_MODELS.map(m => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                    <p className="text-[10px] text-slate-400 mt-1">
                      You can switch models at any time with your personal token.
                    </p>
                  </div>
                ) : (
                  <div className="p-2 rounded-lg bg-blue-50/60 dark:bg-blue-950/40 border border-blue-200/60 dark:border-blue-900/60 text-[11px] text-blue-700 dark:text-blue-300 flex items-center justify-between">
                    <span>Default Model: <strong>Gemini 3.1 Flash-Lite</strong> (Cost-Optimized)</span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">Enter key to switch models</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* User API Key Model Quota Exhaustion & Verification Prompt */}
          {modelSwitchPrompt && (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/70 border-2 border-amber-400 dark:border-amber-700 text-xs space-y-3 animate-in fade-in">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-amber-900 dark:text-amber-100">
                      Your API Key Ran Out of Quota ({modelSwitchPrompt.reason})
                    </h4>
                    <span className="text-[10px] font-mono bg-amber-200 dark:bg-amber-900/80 px-2 py-0.5 rounded text-amber-800 dark:text-amber-200 font-semibold">
                      Action Needed
                    </span>
                  </div>
                  <p className="text-amber-800 dark:text-amber-200 text-xs leading-relaxed">
                    Your personal Gemini API key reached its limit on <strong>{modelSwitchPrompt.failedModelLabel}</strong>.
                  </p>
                  <div className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-amber-300 dark:border-amber-800 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 block">
                      Recommended Fail-Safe:
                    </span>
                    <p className="text-slate-800 dark:text-slate-200 text-xs font-semibold">
                      Switch to: {modelSwitchPrompt.suggestedModelLabel}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                      This model offers higher throughput, lowest token cost, and immediate availability.
                    </p>
                  </div>
                  <p className="text-[11px] text-amber-700 dark:text-amber-300 font-medium pt-0.5">
                    Would you like to switch to this suggested model now?
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-amber-200 dark:border-amber-800 flex items-center justify-end gap-2.5">
                <button
                  onClick={() => setModelSwitchPrompt(null)}
                  className="px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors"
                >
                  Cancel / Choose Another
                </button>
                <button
                  onClick={handleConfirmModelSwitch}
                  className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Verify & Switch to {modelSwitchPrompt.suggestedModelLabel.split(' (')[0]}</span>
                </button>
              </div>
            </div>
          )}

          {/* Quota Exceeded Alert for Free Users */}
          {quotaExceeded && !userApiKey.trim() && (
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 space-y-2">
              <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-100">
                <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  {dailyCircuitTripped
                    ? 'Daily Free Server Capacity Reached'
                    : `Weekly Free Quota Reached (${weeklyUsageCount} of ${maxWeeklyUsage} uses this week)`}
                </span>
              </div>
              <p className="text-[11px] leading-relaxed">
                {dailyCircuitTripped
                  ? 'Public free server capacity for today has been reached to protect API tokens. Enter your own free Gemini API key above to continue immediately!'
                  : `To prevent overloading server tokens from public traffic, free AI trend reports are capped at ${maxWeeklyUsage} uses per 7 days per visitor.${
                      resetTimeFormatted
                        ? ` Your next free use unlocks in ${resetTimeFormatted}.`
                        : ' Your quota will refresh automatically after 7 days.'
                    }`}
              </p>
              <div className="pt-1 border-t border-amber-200/80 dark:border-amber-800/80 flex items-center justify-between">
                <span className="text-[11px] font-semibold text-amber-900 dark:text-amber-100">
                  Want unlimited analyses right now?
                </span>
                <button
                  onClick={() => setShowKeyInput(true)}
                  className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-[11px] font-medium transition-colors"
                >
                  Enter Free API Key
                </button>
              </div>
            </div>
          )}

          {/* Custom prompt focus input */}
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder={
                quotaExceeded && !userApiKey.trim()
                  ? 'Weekly limit reached (3/3). Enter your API key above to ask questions...'
                  : 'Ask a question in plain English (e.g., Which items sell best?)'
              }
              value={customFocus}
              onChange={e => setCustomFocus(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleGenerate(customFocus)}
              className="flex-1 text-xs px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 min-h-[38px]"
            />
            <button
              disabled={loading}
              onClick={() => {
                if (quotaExceeded && !userApiKey.trim()) {
                  setShowKeyInput(true);
                  return;
                }
                handleGenerate(customFocus);
              }}
              className={`px-3.5 py-2 text-xs font-semibold text-white rounded-lg transition-colors flex items-center gap-1.5 min-h-[38px] shrink-0 ${
                quotaExceeded && !userApiKey.trim()
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-blue-600 hover:bg-blue-700 disabled:opacity-50'
              }`}
              title={
                quotaExceeded && !userApiKey.trim()
                  ? 'Weekly 3-use limit reached. Click to enter personal API key.'
                  : undefined
              }
            >
              {loading ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : quotaExceeded && !userApiKey.trim() ? (
                <Key className="w-3.5 h-3.5" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>
                {quotaExceeded && !userApiKey.trim()
                  ? 'Enter Key (Limit 3/wk)'
                  : insights
                  ? 'Re-Analyze'
                  : 'Generate'}
              </span>
            </button>
          </div>

          {/* Quick prompt suggestions */}
          {!insights && !loading && (
            <div className="space-y-1.5 pt-1">
              <span className="text-[11px] text-slate-400 font-medium block">Try quick simple topics:</span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Which products sell best?',
                  'Are weekend sales better than weekdays?',
                  'What items do people buy together?',
                  'How do people like to pay?',
                ].map(topic => (
                  <button
                    key={topic}
                    onClick={() => {
                      if (quotaExceeded && !userApiKey.trim()) {
                        setShowKeyInput(true);
                        return;
                      }
                      setCustomFocus(topic);
                      handleGenerate(topic);
                    }}
                    className="text-[11px] px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors text-left"
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Loading State */}
          {loading && (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
              <RefreshCw className="w-6 h-6 text-blue-600 animate-spin" />
              <div>
                <span className="text-sm font-semibold text-slate-900 dark:text-white block">
                  Analyzing Your Sales Data...
                </span>
                <span className="text-xs text-slate-400 font-mono mt-0.5 block">
                  Translating numbers into plain, easy language
                </span>
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && !quotaExceeded && (
            <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold block">Notice</span>
                <span>{error}</span>
              </div>
            </div>
          )}

          {/* Formatted Insights Display */}
          {insights && !loading && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200/60 dark:border-slate-700 text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <span>Simple Data Explanation</span>
                </span>
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <div className="text-xs leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap font-sans space-y-2">
                {insights}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex items-center justify-between text-xs text-slate-400">
          <span>
            Active Model: <strong className="text-slate-700 dark:text-slate-200 font-mono">{userApiKey.trim() ? selectedModel : modelUsed}</strong>{' '}
            <span className="text-[10px] text-slate-400">({userApiKey.trim() ? 'Personal Key' : 'Cost-Optimized Free Tier'})</span>
          </span>
          <button
            onClick={onClose}
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
