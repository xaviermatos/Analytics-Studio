import React, { useState } from 'react';
import { Transaction } from '../../types/data';
import { calculateWeekdayStats, formatCurrency, formatCompactCurrency } from '../../utils/analytics';

interface Props {
  transactions: Transaction[];
  onSelectDate?: (date: string) => void;
  onSelectDayOfWeek?: (day: string) => void;
  selectedDay?: string | null;
}

export const WeekdayAndCalendarHeatmap: React.FC<Props> = ({
  transactions,
  onSelectDate,
  onSelectDayOfWeek,
  selectedDay,
}) => {
  const [viewMode, setViewMode] = useState<'weekday' | 'calendar'>('weekday');
  const [hoveredCell, setHoveredCell] = useState<{ date: string; rev: number; count: number } | null>(null);

  const weekdayStats = calculateWeekdayStats(transactions);
  const maxDayRev = Math.max(...weekdayStats.map(d => d.revenue), 1);

  // Group transactions by date for calendar heatmap
  const dateMap = new Map<string, { revenue: number; count: number }>();
  transactions.forEach(t => {
    const cur = dateMap.get(t.date) || { revenue: 0, count: 0 };
    cur.revenue += t.price;
    cur.count += 1;
    dateMap.set(t.date, cur);
  });

  const maxDateRev = Math.max(...Array.from(dateMap.values()).map(d => d.revenue), 1);

  // Generate sequence of dates from 2025-08-15 to 2025-10-07
  const calendarDays: Array<{ date: string; dayOfMonth: number; month: string; dayOfWeekIdx: number; revenue: number; count: number }> = [];
  const start = new Date(2025, 7, 15); // Aug 15, 2025
  const end = new Date(2025, 9, 7);   // Oct 7, 2025

  for (let dt = new Date(start); dt <= end; dt.setDate(dt.getDate() + 1)) {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    const dateStr = `${y}-${m}-${d}`;
    const info = dateMap.get(dateStr) || { revenue: 0, count: 0 };
    calendarDays.push({
      date: dateStr,
      dayOfMonth: dt.getDate(),
      month: dt.toLocaleString('en-US', { month: 'short' }),
      dayOfWeekIdx: dt.getDay(),
      revenue: info.revenue,
      count: info.count,
    });
  }

  // Weekday vs Weekend aggregation
  const weekdayRev = weekdayStats
    .filter(d => !['Saturday', 'Sunday'].includes(d.day))
    .reduce((acc, curr) => acc + curr.revenue, 0);
  const weekendRev = weekdayStats
    .filter(d => ['Saturday', 'Sunday'].includes(d.day))
    .reduce((acc, curr) => acc + curr.revenue, 0);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Temporal Rhythm & Calendar Heatmap
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              54-day operational cycle
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Identify day-of-week purchasing behavior and calendar cluster intensity
          </p>
        </div>

        <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-xs font-medium self-start sm:self-auto">
          <button
            onClick={() => setViewMode('weekday')}
            className={`px-3 py-1 rounded-md transition-colors whitespace-nowrap ${
              viewMode === 'weekday'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Day-of-Week
          </button>
          <button
            onClick={() => setViewMode('calendar')}
            className={`px-3 py-1 rounded-md transition-colors whitespace-nowrap ${
              viewMode === 'calendar'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Calendar Heatmap
          </button>
        </div>
      </div>

      {viewMode === 'weekday' ? (
        <div className="mt-4 space-y-4">
          {/* Weekday Column Bars */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {weekdayStats.map(item => {
              const isSelected = selectedDay === item.day;
              const heightPct = (item.revenue / maxDayRev) * 100;

              return (
                <div
                  key={item.day}
                  onClick={() => onSelectDayOfWeek && onSelectDayOfWeek(item.day)}
                  className={`flex flex-col items-center p-1 sm:p-2 rounded-lg border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-400 dark:border-blue-600'
                      : 'bg-slate-50/50 dark:bg-slate-800/30 border-slate-200/60 dark:border-slate-800 hover:bg-slate-100/60'
                  }`}
                >
                  <span className="text-[11px] sm:text-xs font-semibold text-slate-900 dark:text-white">
                    {item.short}
                  </span>
                  <span className="text-[9px] sm:text-[10px] text-slate-400 dark:text-slate-500 font-mono hidden xs:inline">
                    {item.orders} ord
                  </span>

                  {/* Vertical Bar Track */}
                  <div className="w-full h-24 sm:h-32 flex items-end justify-center py-1 sm:py-2">
                    <div
                      className={`w-full max-w-[20px] sm:max-w-[28px] rounded-t-sm transition-all duration-300 ${
                        isSelected
                          ? 'bg-blue-600 dark:bg-blue-400'
                          : 'bg-slate-700 dark:bg-slate-300 hover:bg-blue-500'
                      }`}
                      style={{ height: `${Math.max(heightPct, 6)}%` }}
                    />
                  </div>

                  <span className="font-mono text-[10px] sm:text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                    {formatCompactCurrency(item.revenue)}
                  </span>
                  <span className="text-[9px] sm:text-[10px] text-slate-500 dark:text-slate-400 font-mono hidden xs:inline">
                    {item.units}u
                  </span>
                </div>
              );
            })}
          </div>

          {/* Weekday vs Weekend KPI Compare */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/20">
              <span className="text-xs text-slate-500 dark:text-slate-400 block">
                Weekday Performance (Mon–Fri)
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-base sm:text-lg font-bold font-mono text-slate-900 dark:text-white tabular-nums">
                  {formatCurrency(weekdayRev)}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  ({((weekdayRev / (weekdayRev + weekendRev || 1)) * 100).toFixed(1)}%)
                </span>
              </div>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/20">
              <span className="text-xs text-slate-500 dark:text-slate-400 block">
                Weekend Performance (Sat–Sun)
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-base sm:text-lg font-bold font-mono text-slate-900 dark:text-white tabular-nums">
                  {formatCurrency(weekendRev)}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  ({((weekendRev / (weekdayRev + weekendRev || 1)) * 100).toFixed(1)}%)
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Calendar Heatmap Matrix */
        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center text-[10px] sm:text-[11px] font-semibold text-slate-400 pb-1">
            <span>Sun</span>
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {/* Offset blank cells for first week starting Friday */}
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={`blank-${i}`} className="h-10 sm:h-12 rounded-md bg-transparent" />
            ))}

            {calendarDays.map(d => {
              const ratio = d.revenue / maxDateRev;
              let bgClass = 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300';
              if (ratio > 0.75) bgClass = 'bg-blue-600 text-white font-bold';
              else if (ratio > 0.45) bgClass = 'bg-blue-500 text-white';
              else if (ratio > 0.2) bgClass = 'bg-blue-200 dark:bg-blue-900/60 text-blue-950 dark:text-blue-100';
              else if (ratio > 0) bgClass = 'bg-blue-100 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200';

              return (
                <div
                  key={d.date}
                  onClick={() => onSelectDate && onSelectDate(d.date)}
                  onMouseEnter={() => setHoveredCell({ date: d.date, rev: d.revenue, count: d.count })}
                  onMouseLeave={() => setHoveredCell(null)}
                  className={`h-10 sm:h-12 p-1 sm:p-1.5 rounded-md flex flex-col justify-between text-xs transition-transform hover:scale-105 active:scale-95 cursor-pointer border border-slate-200/40 dark:border-slate-800 ${bgClass}`}
                >
                  <div className="flex items-center justify-between text-[9px] sm:text-[10px]">
                    <span className="opacity-75 hidden xs:inline">{d.month}</span>
                    <span className="font-mono font-medium">{d.dayOfMonth}</span>
                  </div>
                  <div className="text-right font-mono text-[9px] sm:text-[11px] tabular-nums font-semibold truncate">
                    {d.revenue > 0 ? formatCompactCurrency(d.revenue) : '—'}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Hovered cell readout */}
          <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Scale:</span>
              <span className="text-[10px] text-slate-500">Low</span>
              <span className="w-3 h-3 rounded-xs bg-blue-100 dark:bg-blue-950" />
              <span className="w-3 h-3 rounded-xs bg-blue-200 dark:bg-blue-900" />
              <span className="w-3 h-3 rounded-xs bg-blue-500" />
              <span className="w-3 h-3 rounded-xs bg-blue-600" />
              <span className="text-[10px] text-slate-500">Peak ($300+)</span>
            </div>

            {hoveredCell ? (
              <div className="font-mono text-slate-800 dark:text-slate-200">
                <span className="font-medium">{hoveredCell.date}: </span>
                <span className="font-bold text-blue-600 dark:text-blue-400">
                  {formatCurrency(hoveredCell.rev)}
                </span>
                <span className="text-slate-400"> ({hoveredCell.count} items)</span>
              </div>
            ) : (
              <span className="text-slate-400 text-[11px]">Hover over any date cell for details</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
