import React, { useState } from 'react';
import { FilterState, PaymentMethod } from '../../types/data';
import { ALL_PRODUCTS, ALL_PAYMENT_METHODS } from '../../data/initialData';
import { Filter, X, Calendar, DollarSign, CreditCard, RotateCcw, ChevronDown, ChevronUp } from 'lucide-react';

interface Props {
  filters: FilterState;
  onFilterChange: (filters: FilterState) => void;
  onResetFilters: () => void;
  totalCount: number;
  filteredCount: number;
}

export const GlobalFilterBar: React.FC<Props> = ({
  filters,
  onFilterChange,
  onResetFilters,
  totalCount,
  filteredCount,
}) => {
  const [isMobileExpanded, setIsMobileExpanded] = useState(false);

  const activeFiltersCount = [
    filters.search !== '',
    filters.selectedProducts.length > 0,
    filters.selectedPaymentMethods.length > 0,
    filters.startDate !== '2025-08-15' || filters.endDate !== '2025-10-07',
    filters.minPrice > 50 || filters.maxPrice < 180,
    filters.dayOfWeek.length > 0,
  ].filter(Boolean).length;

  const handleDatePreset = (preset: 'all' | 'aug' | 'sep' | 'oct' | 'last14') => {
    if (preset === 'all') {
      onFilterChange({ ...filters, startDate: '2025-08-15', endDate: '2025-10-07' });
    } else if (preset === 'aug') {
      onFilterChange({ ...filters, startDate: '2025-08-15', endDate: '2025-08-31' });
    } else if (preset === 'sep') {
      onFilterChange({ ...filters, startDate: '2025-09-01', endDate: '2025-09-30' });
    } else if (preset === 'oct') {
      onFilterChange({ ...filters, startDate: '2025-10-01', endDate: '2025-10-07' });
    } else if (preset === 'last14') {
      onFilterChange({ ...filters, startDate: '2025-09-24', endDate: '2025-10-07' });
    }
  };

  const togglePaymentMethod = (pm: PaymentMethod) => {
    const exists = filters.selectedPaymentMethods.includes(pm);
    const updated = exists
      ? filters.selectedPaymentMethods.filter(m => m !== pm)
      : [...filters.selectedPaymentMethods, pm];
    onFilterChange({ ...filters, selectedPaymentMethods: updated });
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 sm:p-4 shadow-xs space-y-3 transition-colors">
      {/* Header bar with mobile toggle */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setIsMobileExpanded(!isMobileExpanded)}
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white py-1 md:py-0"
            >
              <Filter className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Interactive Slicers</span>
              <span className="md:hidden text-slate-400 ml-1">
                {isMobileExpanded ? <ChevronUp className="w-3.5 h-3.5 inline" /> : <ChevronDown className="w-3.5 h-3.5 inline" />}
              </span>
            </button>

            <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-mono">
              <span className="hidden sm:inline">Showing</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">{filteredCount}</span>
              <span>/</span>
              <span>{totalCount} tx</span>
              {activeFiltersCount > 0 && (
                <span className="text-blue-600 dark:text-blue-400 font-semibold bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 rounded text-[10px]">
                  {activeFiltersCount} active
                </span>
              )}
            </div>
          </div>

          {/* Mobile reset trigger */}
          {activeFiltersCount > 0 && (
            <button
              onClick={onResetFilters}
              className="md:hidden flex items-center gap-1 text-[11px] text-red-600 dark:text-red-400 font-medium py-1 px-2"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Quick Date Presets (Scrollable on mobile) */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 touch-pan-x -webkit-overflow-scrolling-touch scrollbar-none">
          <span className="text-[11px] text-slate-400 dark:text-slate-500 mr-1 shrink-0 hidden sm:inline">Timeframe:</span>
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-xs font-medium shrink-0">
            <button
              onClick={() => handleDatePreset('all')}
              className={`px-2.5 py-1.5 min-h-[36px] sm:min-h-0 sm:py-1 rounded-md transition-colors whitespace-nowrap ${
                filters.startDate === '2025-08-15' && filters.endDate === '2025-10-07'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              All Time
            </button>
            <button
              onClick={() => handleDatePreset('aug')}
              className={`px-2.5 py-1.5 min-h-[36px] sm:min-h-0 sm:py-1 rounded-md transition-colors whitespace-nowrap ${
                filters.startDate === '2025-08-15' && filters.endDate === '2025-08-31'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              August
            </button>
            <button
              onClick={() => handleDatePreset('sep')}
              className={`px-2.5 py-1.5 min-h-[36px] sm:min-h-0 sm:py-1 rounded-md transition-colors whitespace-nowrap ${
                filters.startDate === '2025-09-01' && filters.endDate === '2025-09-30'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              September
            </button>
            <button
              onClick={() => handleDatePreset('oct')}
              className={`px-2.5 py-1.5 min-h-[36px] sm:min-h-0 sm:py-1 rounded-md transition-colors whitespace-nowrap ${
                filters.startDate === '2025-10-01' && filters.endDate === '2025-10-07'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              October
            </button>
            <button
              onClick={() => handleDatePreset('last14')}
              className={`px-2.5 py-1.5 min-h-[36px] sm:min-h-0 sm:py-1 rounded-md transition-colors whitespace-nowrap ${
                filters.startDate === '2025-09-24' && filters.endDate === '2025-10-07'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Last 14d
            </button>
          </div>

          {activeFiltersCount > 0 && (
            <button
              onClick={onResetFilters}
              className="hidden md:flex items-center gap-1 text-xs text-red-600 dark:text-red-400 hover:underline px-2 py-1 ml-2 font-medium shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Slicers Grid: Expanded on desktop/tablet, toggleable on mobile */}
      <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs ${isMobileExpanded ? 'block' : 'hidden md:grid'}`}>
        {/* Date pickers */}
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
            Custom Date Range
          </label>
          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={filters.startDate}
              onChange={e => onFilterChange({ ...filters, startDate: e.target.value })}
              className="w-full px-2 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 text-xs font-mono min-h-[40px]"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={filters.endDate}
              onChange={e => onFilterChange({ ...filters, endDate: e.target.value })}
              className="w-full px-2 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 text-xs font-mono min-h-[40px]"
            />
          </div>
        </div>

        {/* Payment Channels */}
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
            Payment Channels
          </label>
          <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
            {ALL_PAYMENT_METHODS.map(pm => {
              const active = filters.selectedPaymentMethods.includes(pm);
              return (
                <button
                  key={pm}
                  onClick={() => togglePaymentMethod(pm)}
                  className={`px-2.5 py-2 sm:py-1 rounded-lg text-xs font-medium border transition-colors min-h-[40px] sm:min-h-0 flex items-center justify-center ${
                    active
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                  }`}
                >
                  {pm}
                </button>
              );
            })}
          </div>
        </div>

        {/* Product selector */}
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
            Product Filter
          </label>
          <select
            value={filters.selectedProducts[0] || ''}
            onChange={e => {
              const val = e.target.value;
              onFilterChange({
                ...filters,
                selectedProducts: val ? [val] : [],
              });
            }}
            className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 text-xs truncate min-h-[40px]"
          >
            <option value="">All 12 Products</option>
            {ALL_PRODUCTS.map(p => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        {/* Price Slider */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
            <span>Max Price Cap</span>
            <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
              Up to ${filters.maxPrice}.00
            </span>
          </div>
          <div className="flex items-center gap-2 pt-1.5">
            <input
              type="range"
              min={58}
              max={175}
              step={1}
              value={filters.maxPrice}
              onChange={e => onFilterChange({ ...filters, maxPrice: Number(e.target.value) })}
              className="w-full accent-blue-600 h-2 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
