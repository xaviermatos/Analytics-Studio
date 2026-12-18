import React, { useState, useMemo } from 'react';
import { DailySalesStat } from '../../types/data';
import { formatCurrency, formatCompactCurrency } from '../../utils/analytics';

interface Props {
  data: DailySalesStat[];
  onSelectDate?: (date: string) => void;
  selectedDate?: string | null;
}

type MetricType = 'revenue' | 'units' | 'orders' | 'cumulativeRevenue';
type ChartStyle = 'area' | 'bar' | 'line';

export const InteractiveTimeSeriesChart: React.FC<Props> = ({
  data,
  onSelectDate,
  selectedDate,
}) => {
  const [metric, setMetric] = useState<MetricType>('revenue');
  const [chartStyle, setChartStyle] = useState<ChartStyle>('area');
  const [showMovingAvg, setShowMovingAvg] = useState(true);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const stats = useMemo(() => {
    if (data.length === 0) return { maxVal: 100, minVal: 0, avgVal: 0, total: 0 };
    const values = data.map(d => d[metric] as number);
    const maxVal = Math.max(...values, 1);
    const minVal = Math.min(...values);
    const total = values.reduce((a, b) => a + b, 0);
    const avgVal = total / values.length;
    return { maxVal, minVal, avgVal, total };
  }, [data, metric]);

  const width = 1000;
  const height = 320;
  const padding = { top: 24, right: 30, bottom: 44, left: 60 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  const points = useMemo(() => {
    if (data.length === 0) return [];
    const stepX = chartWidth / Math.max(data.length - 1, 1);
    const max = stats.maxVal * 1.12; // Headroom

    return data.map((d, i) => {
      const val = d[metric] as number;
      const x = padding.left + i * stepX;
      const y = padding.top + chartHeight - (val / max) * chartHeight;
      const maY = d.movingAvg7d !== undefined && metric === 'revenue'
        ? padding.top + chartHeight - (d.movingAvg7d / max) * chartHeight
        : null;

      return { x, y, maY, val, item: d, index: i };
    });
  }, [data, metric, stats.maxVal, chartWidth, chartHeight, padding.left, padding.top]);

  // SVG Area path
  const areaPath = useMemo(() => {
    if (points.length === 0) return '';
    const lineCoords = points.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L ');
    const firstX = points[0].x.toFixed(1);
    const lastX = points[points.length - 1].x.toFixed(1);
    const bottomY = (padding.top + chartHeight).toFixed(1);
    return `M ${firstX},${bottomY} L ${lineCoords} L ${lastX},${bottomY} Z`;
  }, [points, chartHeight, padding.top]);

  const linePath = useMemo(() => {
    if (points.length === 0) return '';
    return 'M ' + points.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L ');
  }, [points]);

  const maPath = useMemo(() => {
    const valid = points.filter(p => p.maY !== null);
    if (valid.length === 0) return '';
    return 'M ' + valid.map(p => `${p.x.toFixed(1)},${(p.maY as number).toFixed(1)}`).join(' L ');
  }, [points]);

  // Y-axis ticks
  const yTicks = useMemo(() => {
    const ticksCount = 5;
    const max = stats.maxVal * 1.12;
    return Array.from({ length: ticksCount }).map((_, i) => {
      const val = (max / (ticksCount - 1)) * i;
      const y = padding.top + chartHeight - (val / max) * chartHeight;
      return { val, y };
    });
  }, [stats.maxVal, chartHeight, padding.top]);

  // X-axis label stride to prevent clutter
  const xLabels = useMemo(() => {
    if (points.length === 0) return [];
    const step = Math.max(1, Math.floor(points.length / 8));
    return points.filter((_, idx) => idx % step === 0 || idx === points.length - 1);
  }, [points]);

  const hoveredPoint = hoverIndex !== null ? points[hoverIndex] : null;

  const metricLabel = {
    revenue: 'Daily Revenue',
    units: 'Units Sold',
    orders: 'Orders Count',
    cumulativeRevenue: 'Cumulative Revenue',
  }[metric];

  const formatMetricVal = (val: number) => {
    if (metric === 'revenue' || metric === 'cumulativeRevenue') return formatCurrency(val);
    return `${val} ${val === 1 ? 'unit' : 'units'}`;
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs transition-colors">
      {/* Chart Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Revenue & Sales Velocity
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {data.length} active timeline days
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Track daily volume fluctuations, peak sales, and rolling 7-day average trend
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Metric Selector */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-xs font-medium overflow-x-auto max-w-full touch-pan-x scrollbar-none">
            <button
              onClick={() => setMetric('revenue')}
              className={`px-2.5 py-1.5 sm:py-1 rounded-md transition-colors whitespace-nowrap min-h-[36px] sm:min-h-0 ${
                metric === 'revenue'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Daily Revenue
            </button>
            <button
              onClick={() => setMetric('cumulativeRevenue')}
              className={`px-2.5 py-1.5 sm:py-1 rounded-md transition-colors whitespace-nowrap min-h-[36px] sm:min-h-0 ${
                metric === 'cumulativeRevenue'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Cumulative ($)
            </button>
            <button
              onClick={() => setMetric('units')}
              className={`px-2.5 py-1.5 sm:py-1 rounded-md transition-colors whitespace-nowrap min-h-[36px] sm:min-h-0 ${
                metric === 'units'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Units
            </button>
            <button
              onClick={() => setMetric('orders')}
              className={`px-2.5 py-1.5 sm:py-1 rounded-md transition-colors whitespace-nowrap min-h-[36px] sm:min-h-0 ${
                metric === 'orders'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Orders
            </button>
          </div>

          {/* Style selector */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-xs font-medium">
            <button
              onClick={() => setChartStyle('area')}
              className={`px-2 py-1.5 sm:py-1 rounded-md transition-colors min-h-[36px] sm:min-h-0 ${
                chartStyle === 'area'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
              title="Area Chart"
            >
              Area
            </button>
            <button
              onClick={() => setChartStyle('bar')}
              className={`px-2 py-1.5 sm:py-1 rounded-md transition-colors min-h-[36px] sm:min-h-0 ${
                chartStyle === 'bar'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
              title="Bar Chart"
            >
              Bar
            </button>
            <button
              onClick={() => setChartStyle('line')}
              className={`px-2 py-1.5 sm:py-1 rounded-md transition-colors min-h-[36px] sm:min-h-0 ${
                chartStyle === 'line'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
              title="Line Chart"
            >
              Line
            </button>
          </div>

          {/* 7-Day MA Toggle (only relevant for revenue) */}
          {metric === 'revenue' && (
            <button
              onClick={() => setShowMovingAvg(!showMovingAvg)}
              className={`px-2.5 py-1.5 sm:py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap min-h-[36px] sm:min-h-0 ${
                showMovingAvg
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                  : 'bg-transparent border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              7-Day Avg
            </button>
          )}
        </div>
      </div>

      {/* SVG Canvas Container */}
      <div className="relative mt-4 select-none">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto overflow-visible font-mono touch-none"
          onMouseLeave={() => setHoverIndex(null)}
          onTouchEnd={() => {}}
          onTouchMove={(e) => {
            const svgRect = e.currentTarget.getBoundingClientRect();
            const clientX = e.touches[0].clientX;
            const relX = ((clientX - svgRect.left) / svgRect.width) * width;
            let closestIdx = 0;
            let closestDist = Infinity;
            points.forEach((p, i) => {
              const dist = Math.abs(p.x - relX);
              if (dist < closestDist) {
                closestDist = dist;
                closestIdx = i;
              }
            });
            setHoverIndex(closestIdx);
          }}
        >
          <defs>
            <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.32" />
              <stop offset="90%" stopColor="#2563eb" stopOpacity="0.01" />
            </linearGradient>
            <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.75" />
            </linearGradient>
          </defs>

          {/* Grid lines and Y-axis labels */}
          {yTicks.map((tick, i) => (
            <g key={i}>
              <line
                x1={padding.left}
                y1={tick.y}
                x2={width - padding.right}
                y2={tick.y}
                stroke="currentColor"
                strokeDasharray="3 3"
                className="text-slate-200 dark:text-slate-800"
              />
              <text
                x={padding.left - 8}
                y={tick.y + 4}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500 text-[10px] tabular-nums"
              >
                {metric === 'revenue' || metric === 'cumulativeRevenue'
                  ? formatCompactCurrency(tick.val)
                  : Math.round(tick.val)}
              </text>
            </g>
          ))}

          {/* Average Reference Line */}
          {metric !== 'cumulativeRevenue' && (
            <g>
              <line
                x1={padding.left}
                y1={padding.top + chartHeight - (stats.avgVal / (stats.maxVal * 1.12)) * chartHeight}
                x2={width - padding.right}
                y2={padding.top + chartHeight - (stats.avgVal / (stats.maxVal * 1.12)) * chartHeight}
                stroke="#94a3b8"
                strokeWidth="1"
                strokeDasharray="4 4"
                strokeOpacity="0.7"
              />
              <text
                x={width - padding.right}
                y={padding.top + chartHeight - (stats.avgVal / (stats.maxVal * 1.12)) * chartHeight - 4}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500 text-[9px]"
              >
                Avg {formatMetricVal(stats.avgVal)}
              </text>
            </g>
          )}

          {/* Chart Series Graphics */}
          {chartStyle === 'area' && (
            <>
              <path d={areaPath} fill="url(#areaGradient)" />
              <path
                d={linePath}
                fill="none"
                stroke="#2563eb"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}

          {chartStyle === 'line' && (
            <path
              d={linePath}
              fill="none"
              stroke="#2563eb"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {chartStyle === 'bar' && (
            <g>
              {points.map(p => {
                const barWidth = Math.max(4, (chartWidth / points.length) * 0.7);
                const isSelected = selectedDate === p.item.date;
                const isHovered = hoverIndex === p.index;
                const barHeight = Math.max(2, (padding.top + chartHeight) - p.y);

                return (
                  <rect
                    key={p.item.date}
                    x={p.x - barWidth / 2}
                    y={p.y}
                    width={barWidth}
                    height={barHeight}
                    rx="2"
                    fill={isHovered || isSelected ? '#1d4ed8' : 'url(#barGradient)'}
                    className="transition-all cursor-pointer"
                    onClick={() => onSelectDate && onSelectDate(p.item.date)}
                    onMouseEnter={() => setHoverIndex(p.index)}
                  />
                );
              })}
            </g>
          )}

          {/* 7-Day Moving Average Line */}
          {showMovingAvg && metric === 'revenue' && maPath && (
            <path
              d={maPath}
              fill="none"
              stroke="#f59e0b"
              strokeWidth="2"
              strokeDasharray="2 2"
              strokeLinecap="round"
            />
          )}

          {/* Interactive Pointer Circles & Hit Areas */}
          {points.map((p, i) => {
            const isHovered = hoverIndex === i;
            const isSelected = selectedDate === p.item.date;

            return (
              <g key={p.item.date}>
                {/* Transparent Hit Zone */}
                <rect
                  x={p.x - chartWidth / (points.length * 2)}
                  y={padding.top}
                  width={chartWidth / points.length}
                  height={chartHeight}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoverIndex(i)}
                  onClick={() => onSelectDate && onSelectDate(p.item.date)}
                />

                {/* Point Node on Area/Line */}
                {chartStyle !== 'bar' && (isHovered || isSelected) && (
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isSelected ? 6 : 4.5}
                    fill="#1d4ed8"
                    stroke="#ffffff"
                    strokeWidth="2"
                    className="transition-all"
                  />
                )}
              </g>
            );
          })}

          {/* Vertical Crosshair Line */}
          {hoveredPoint && (
            <g>
              <line
                x1={hoveredPoint.x}
                y1={padding.top}
                x2={hoveredPoint.x}
                y2={padding.top + chartHeight}
                stroke="#64748b"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
            </g>
          )}

          {/* X-Axis bottom labels */}
          {xLabels.map(p => (
            <g key={p.item.date} transform={`translate(${p.x}, ${padding.top + chartHeight + 16})`}>
              <line x1="0" y1="-12" x2="0" y2="-6" stroke="currentColor" className="text-slate-300 dark:text-slate-700" />
              <text
                x="0"
                y="2"
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[10px]"
              >
                {p.item.formattedDate}
              </text>
              <text
                x="0"
                y="14"
                textAnchor="middle"
                className="fill-slate-400 dark:fill-slate-500 text-[9px]"
              >
                {p.item.dayOfWeek}
              </text>
            </g>
          ))}
        </svg>

        {/* Floating Tooltip Card on Desktop */}
        {hoveredPoint && (
          <div
            className="hidden sm:block absolute z-20 pointer-events-none bg-slate-900/95 text-white dark:bg-slate-800/95 px-3 py-2 rounded-lg shadow-lg border border-slate-700 text-xs transition-transform -translate-x-1/2 -translate-y-full"
            style={{
              left: `${(hoveredPoint.x / width) * 100}%`,
              top: `${(hoveredPoint.y / height) * 100 - 4}%`,
            }}
          >
            <div className="font-semibold text-slate-100 flex items-center justify-between gap-3">
              <span>{hoveredPoint.item.date}</span>
              <span className="text-[11px] text-slate-400 font-normal">
                {hoveredPoint.item.dayOfWeek}
              </span>
            </div>
            <div className="mt-1 space-y-0.5 font-mono text-[11px]">
              <div className="flex justify-between gap-3 text-blue-300">
                <span>Revenue:</span>
                <span className="font-medium text-white">{formatCurrency(hoveredPoint.item.revenue)}</span>
              </div>
              <div className="flex justify-between gap-3 text-slate-300">
                <span>Units Sold:</span>
                <span className="font-medium text-white">{hoveredPoint.item.units}</span>
              </div>
              <div className="flex justify-between gap-3 text-slate-300">
                <span>Orders:</span>
                <span className="font-medium text-white">{hoveredPoint.item.orders}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Pinned Scrub Inspection Banner (Touch friendly, no thumb occlusion) */}
      {hoveredPoint && (
        <div className="sm:hidden mt-2 p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs flex items-center justify-between">
          <div>
            <span className="font-bold text-slate-900 dark:text-white">
              {hoveredPoint.item.date} ({hoveredPoint.item.dayOfWeek})
            </span>
            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
              {hoveredPoint.item.units} items across {hoveredPoint.item.orders} orders
            </span>
          </div>
          <div className="text-right">
            <span className="font-mono font-bold text-blue-600 dark:text-blue-400 text-sm block">
              {formatCurrency(hoveredPoint.item.revenue)}
            </span>
            <button
              onClick={() => onSelectDate && onSelectDate(hoveredPoint.item.date)}
              className="text-[10px] text-blue-700 dark:text-blue-300 underline"
            >
              Filter on this day
            </button>
          </div>
        </div>
      )}

      {/* Footer Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 mt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
        <div>
          <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Total {metricLabel}</span>
          <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
            {metric === 'revenue' || metric === 'cumulativeRevenue'
              ? formatCurrency(stats.total)
              : stats.total.toLocaleString()}
          </span>
        </div>
        <div>
          <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Daily Average</span>
          <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
            {metric === 'revenue' || metric === 'cumulativeRevenue'
              ? formatCurrency(stats.avgVal)
              : stats.avgVal.toFixed(1)}
          </span>
        </div>
        <div>
          <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Single-Day Peak</span>
          <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {metric === 'revenue' || metric === 'cumulativeRevenue'
              ? formatCurrency(stats.maxVal)
              : stats.maxVal}
          </span>
        </div>
        <div>
          <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Time Span</span>
          <span className="font-medium text-slate-700 dark:text-slate-300">
            {data.length > 0 ? `${data[0].formattedDate} – ${data[data.length - 1].formattedDate}` : 'None'}
          </span>
        </div>
      </div>
    </div>
  );
};
