import React, { useState } from 'react';
import { PaymentStat, PaymentMethod } from '../../types/data';
import { formatCurrency } from '../../utils/analytics';

interface Props {
  data: PaymentStat[];
  onSelectPayment?: (method: PaymentMethod) => void;
  selectedPayment?: PaymentMethod | null;
}

const PAYMENT_COLORS: Record<PaymentMethod, { base: string; dark: string; lightBg: string }> = {
  'Credit Card': { base: '#3b82f6', dark: '#60a5fa', lightBg: 'bg-blue-500' },
  'eWallet': { base: '#8b5cf6', dark: '#a78bfa', lightBg: 'bg-purple-500' },
  'Debit Card': { base: '#10b981', dark: '#34d399', lightBg: 'bg-emerald-500' },
  'Cash': { base: '#f59e0b', dark: '#fbbf24', lightBg: 'bg-amber-500' },
};

export const PaymentDistributionChart: React.FC<Props> = ({
  data,
  onSelectPayment,
  selectedPayment,
}) => {
  const [hoveredMethod, setHoveredMethod] = useState<PaymentMethod | null>(null);

  const totalRevenue = data.reduce((acc, d) => acc + d.revenue, 0);
  const totalCount = data.reduce((acc, d) => acc + d.count, 0);

  // SVG Donut calculations
  const size = 240;
  const strokeWidth = 36;
  const radius = (size - strokeWidth) / 2;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;

  let accumulatedPercent = 0;
  const slices = data.map(item => {
    const percent = totalRevenue > 0 ? (item.revenue / totalRevenue) : 0;
    const strokeDasharray = `${percent * circumference} ${circumference}`;
    const strokeDashoffset = -(accumulatedPercent * circumference);
    accumulatedPercent += percent;

    return {
      ...item,
      percent,
      strokeDasharray,
      strokeDashoffset,
      color: PAYMENT_COLORS[item.paymentMethod]?.base || '#64748b',
    };
  });

  const activeItem = data.find(d => d.paymentMethod === (hoveredMethod || selectedPayment)) || data[0];

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs transition-colors">
      <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Payment Method Breakdown
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {data.length} channels
          </span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Distribution across Credit Card, eWallet, Debit Card, and Cash settlements
        </p>
      </div>

      <div className="mt-4 flex flex-col md:flex-row items-center justify-between gap-6">
        {/* Interactive SVG Donut */}
        <div className="relative shrink-0 flex items-center justify-center">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="w-48 h-48 sm:w-56 sm:h-56 transform -rotate-90 select-none"
          >
            {/* Background ring */}
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="transparent"
              stroke="currentColor"
              strokeWidth={strokeWidth}
              className="text-slate-100 dark:text-slate-800"
            />
            {slices.map(slice => {
              const isHovered = hoveredMethod === slice.paymentMethod;
              const isSelected = selectedPayment === slice.paymentMethod;

              return (
                <circle
                  key={slice.paymentMethod}
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="transparent"
                  stroke={slice.color}
                  strokeWidth={isHovered || isSelected ? strokeWidth + 6 : strokeWidth}
                  strokeDasharray={slice.strokeDasharray}
                  strokeDashoffset={slice.strokeDashoffset}
                  className="transition-all duration-200 cursor-pointer"
                  onMouseEnter={() => setHoveredMethod(slice.paymentMethod)}
                  onMouseLeave={() => setHoveredMethod(null)}
                  onClick={() => onSelectPayment && onSelectPayment(slice.paymentMethod)}
                />
              );
            })}
          </svg>

          {/* Central Donut Readout */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate max-w-[120px]">
              {activeItem ? activeItem.paymentMethod : 'Total Volume'}
            </span>
            <span className="font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
              {activeItem ? formatCurrency(activeItem.revenue) : formatCurrency(totalRevenue)}
            </span>
            <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
              {activeItem ? `${activeItem.revenueShare.toFixed(1)}% share` : `${totalCount} orders`}
            </span>
          </div>
        </div>

        {/* Legend & Channel Comparison Cards */}
        <div className="w-full space-y-2 flex-1">
          {data.map(item => {
            const isSelected = selectedPayment === item.paymentMethod;
            const isHovered = hoveredMethod === item.paymentMethod;
            const colorDef = PAYMENT_COLORS[item.paymentMethod];

            return (
              <div
                key={item.paymentMethod}
                onClick={() => onSelectPayment && onSelectPayment(item.paymentMethod)}
                onMouseEnter={() => setHoveredMethod(item.paymentMethod)}
                onMouseLeave={() => setHoveredMethod(null)}
                className={`p-2.5 rounded-lg border text-xs transition-all cursor-pointer ${
                  isSelected || isHovered
                    ? 'bg-slate-100/90 dark:bg-slate-800 border-slate-300 dark:border-slate-700 shadow-xs'
                    : 'bg-slate-50/50 dark:bg-slate-800/30 border-slate-200/60 dark:border-slate-800 hover:bg-slate-100/60'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-xs"
                      style={{ backgroundColor: colorDef.base }}
                    />
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {item.paymentMethod}
                    </span>
                  </div>
                  <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                    {formatCurrency(item.revenue)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                  <span>
                    {item.count} items ({item.countShare.toFixed(1)}% count)
                  </span>
                  <span>
                    Avg ticket: {formatCurrency(item.avgOrderValue)}
                  </span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                    {item.revenueShare.toFixed(1)}% rev
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
        <span>Click payment slice or card to filter</span>
        {selectedPayment && (
          <button
            onClick={() => onSelectPayment && onSelectPayment(selectedPayment)}
            className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
          >
            Clear payment filter
          </button>
        )}
      </div>
    </div>
  );
};
