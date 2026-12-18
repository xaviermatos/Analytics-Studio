import React from 'react';
import { Transaction } from '../../types/data';
import { calculateOrderSummaries, calculateBasketTiers, calculateCooccurrence, formatCurrency } from '../../utils/analytics';

interface Props {
  transactions: Transaction[];
}

export const BasketAndAffinityChart: React.FC<Props> = ({ transactions }) => {
  const orders = calculateOrderSummaries(transactions);
  const tiers = calculateBasketTiers(orders);
  const cooccurrence = calculateCooccurrence(transactions);

  const singleItemOrders = orders.filter(o => o.itemsCount === 1).length;
  const multiItemOrders = orders.filter(o => o.itemsCount > 1).length;
  const totalOrders = orders.length;

  const maxTierCount = Math.max(...tiers.map(t => t.count), 1);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs transition-colors">
      <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Basket Size & Co-Purchase Affinity
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {totalOrders} unique orders
          </span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Order value tiers, single vs multi-item baskets, and frequent product combinations
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-4">
        {/* Order Basket Breakdown */}
        <div className="space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Basket Item Multiplicity
          </h4>

          <div className="p-4 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-3">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-700 dark:text-slate-300 font-medium">Single Item Orders</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {singleItemOrders} ({((singleItemOrders / (totalOrders || 1)) * 100).toFixed(0)}%)
                </span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-blue-600 h-full rounded-full"
                  style={{ width: `${(singleItemOrders / (totalOrders || 1)) * 100}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-700 dark:text-slate-300 font-medium">Multi-Item Bundles (2+ items)</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {multiItemOrders} ({((multiItemOrders / (totalOrders || 1)) * 100).toFixed(0)}%)
                </span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-purple-600 h-full rounded-full"
                  style={{ width: `${(multiItemOrders / (totalOrders || 1)) * 100}%` }}
                />
              </div>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1 leading-relaxed">
              Customers frequently combine everyday bottoms like Jeans and Chinos with higher-margin pieces in a single checkout.
            </p>
          </div>
        </div>

        {/* Order Spend Value Tiers */}
        <div className="space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Spend Value Tiers
          </h4>

          <div className="space-y-2">
            {tiers.map(tier => {
              const widthPct = (tier.count / maxTierCount) * 100;
              return (
                <div key={tier.label} className="text-xs">
                  <div className="flex justify-between mb-0.5">
                    <span className="font-medium text-slate-800 dark:text-slate-200">{tier.label}</span>
                    <span className="font-mono text-slate-500 dark:text-slate-400">
                      {tier.count} orders · {formatCurrency(tier.totalRevenue)}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-slate-700 dark:bg-slate-300 h-full rounded-full transition-all duration-300"
                      style={{ width: `${Math.max(widthPct, 3)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Co-Purchase Affinity Matrix */}
        <div className="space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Frequent Product Combinations
          </h4>

          <div className="space-y-1.5 max-h-[190px] overflow-y-auto pr-1">
            {cooccurrence.length > 0 ? (
              cooccurrence.map((pair, idx) => (
                <div
                  key={idx}
                  className="p-2 rounded-md bg-slate-50 dark:bg-slate-800/40 border border-slate-200/50 dark:border-slate-800 text-xs flex items-center justify-between"
                >
                  <div className="truncate mr-2">
                    <span className="font-medium text-slate-900 dark:text-white truncate block">
                      {pair.productA}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate block">
                      + {pair.productB}
                    </span>
                  </div>
                  <span className="font-mono text-blue-600 dark:text-blue-400 font-bold shrink-0">
                    {pair.count}x
                  </span>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 py-4 text-center">
                No multi-item combinations in current filter.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
