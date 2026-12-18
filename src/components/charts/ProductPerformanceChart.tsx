import React, { useState } from 'react';
import { ProductStat } from '../../types/data';
import { formatCurrency } from '../../utils/analytics';

interface Props {
  data: ProductStat[];
  onSelectProduct?: (product: string) => void;
  selectedProduct?: string | null;
}

type SortBy = 'revenue' | 'units' | 'price' | 'name';

export const ProductPerformanceChart: React.FC<Props> = ({
  data,
  onSelectProduct,
  selectedProduct,
}) => {
  const [sortBy, setSortBy] = useState<SortBy>('revenue');

  const sortedData = [...data].sort((a, b) => {
    if (sortBy === 'revenue') return b.totalRevenue - a.totalRevenue;
    if (sortBy === 'units') return b.unitsSold - a.unitsSold;
    if (sortBy === 'price') return b.avgPrice - a.avgPrice;
    return a.product.localeCompare(b.product);
  });

  const maxVal = Math.max(
    ...sortedData.map(d => (sortBy === 'units' ? d.unitsSold : d.totalRevenue)),
    1
  );

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Product Performance & Share
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {data.length} products
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Compare gross revenue contribution, units moved, and price tiers
          </p>
        </div>

        <div className="flex items-center gap-1.5 self-start sm:self-auto">
          <span className="text-xs text-slate-400 dark:text-slate-500 mr-1">Sort:</span>
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-xs font-medium">
            <button
              onClick={() => setSortBy('revenue')}
              className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${
                sortBy === 'revenue'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Revenue
            </button>
            <button
              onClick={() => setSortBy('units')}
              className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${
                sortBy === 'units'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Units
            </button>
            <button
              onClick={() => setSortBy('price')}
              className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${
                sortBy === 'price'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Price
            </button>
          </div>
        </div>
      </div>

      {/* Product List Rows */}
      <div className="mt-4 space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
        {sortedData.map((item, index) => {
          const isSelected = selectedProduct === item.product;
          const currentVal = sortBy === 'units' ? item.unitsSold : item.totalRevenue;
          const percentage = (currentVal / maxVal) * 100;

          return (
            <div
              key={item.product}
              onClick={() => onSelectProduct && onSelectProduct(item.product)}
              className={`group p-2.5 rounded-lg border transition-all cursor-pointer ${
                isSelected
                  ? 'bg-blue-50/80 dark:bg-blue-950/40 border-blue-400 dark:border-blue-600'
                  : 'bg-slate-50/50 dark:bg-slate-800/40 border-slate-200/70 dark:border-slate-800 hover:bg-slate-100/70 dark:hover:bg-slate-800/80'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs mb-1.5 gap-1">
                <div className="flex items-center gap-2 truncate">
                  <span className="font-mono text-slate-400 dark:text-slate-500 text-[11px] w-4 text-right shrink-0">
                    {index + 1}.
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white truncate">
                    {item.product}
                  </span>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500 hidden sm:inline truncate">
                    · {item.category}
                  </span>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3 font-mono shrink-0 pl-6 sm:pl-0">
                  <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-[11px]">
                    <span>{item.unitsSold} units</span>
                    <span className="hidden xs:inline text-slate-400">@ {formatCurrency(item.avgPrice)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white tabular-nums text-right">
                      {formatCurrency(item.totalRevenue)}
                    </span>
                    <span className="text-[11px] text-blue-600 dark:text-blue-400 font-semibold w-10 sm:w-12 text-right tabular-nums">
                      {item.revenueShare.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Progress Track */}
              <div className="w-full bg-slate-200/70 dark:bg-slate-700/60 h-2 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isSelected
                      ? 'bg-blue-600 dark:bg-blue-400'
                      : 'bg-slate-700 dark:bg-slate-300 group-hover:bg-blue-500'
                  }`}
                  style={{ width: `${Math.max(percentage, 2)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
        <span>Click any product above to filter entire dashboard</span>
        {selectedProduct && (
          <button
            onClick={() => onSelectProduct && onSelectProduct(selectedProduct)}
            className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
          >
            Clear product filter
          </button>
        )}
      </div>
    </div>
  );
};
