import React from 'react';
import type { CustomDateRange, DateRangePreset } from '../../lib/analyticsSelectors';
import { Filter, RotateCcw, AlertCircle } from 'lucide-react';
import { SERVICE_CATEGORIES } from '../../data/servicesData';

export const DateRangeToolbar: React.FC<{
  preset: DateRangePreset;
  onPresetChange: (p: DateRangePreset) => void;
  customRange: CustomDateRange;
  onCustomRangeChange: (r: CustomDateRange) => void;
  includeTestTraffic: boolean;
  onToggleTestTraffic: (v: boolean) => void;
  sourceFilter?: string;
  onSourceFilterChange?: (s: string) => void;
  deviceFilter?: string;
  onDeviceFilterChange?: (d: string) => void;
  serviceFilter?: string;
  onServiceFilterChange?: (s: string) => void;
  onResetFilters?: () => void;
  filteredSummary?: string;
}> = ({
  preset,
  onPresetChange,
  customRange,
  onCustomRangeChange,
  includeTestTraffic,
  onToggleTestTraffic,
  sourceFilter = 'All',
  onSourceFilterChange,
  deviceFilter = 'All',
  onDeviceFilterChange,
  serviceFilter = 'All',
  onServiceFilterChange,
  onResetFilters,
  filteredSummary,
}) => {
  const presets: { id: DateRangePreset; label: string }[] = [
    { id: 'today', label: 'Today' },
    { id: 'yesterday', label: 'Yesterday' },
    { id: 'last_7_days', label: 'Last 7 Days' },
    { id: 'last_30_days', label: 'Last 30 Days' },
    { id: 'last_90_days', label: 'Last 90 Days' },
    { id: 'this_month', label: 'This Month' },
    { id: 'previous_month', label: 'Previous Month' },
    { id: 'custom', label: 'Custom Range' },
  ];

  const hasCustomFilters =
    preset !== 'last_30_days' ||
    sourceFilter !== 'All' ||
    deviceFilter !== 'All' ||
    serviceFilter !== 'All' ||
    includeTestTraffic;

  return (
    <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#20B6A3]/30 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-[#17283C] text-[#20B6A3] flex items-center justify-center shrink-0">
            <Filter className="w-3.5 h-3.5" />
          </span>
          <div>
            <h3 className="text-xs font-bold font-['Poppins',sans-serif] text-[#17283C] leading-tight">
              Analytics Filter
            </h3>
            {filteredSummary && (
              <p className="text-[11px] text-[#5C6E82] leading-tight">{filteredSummary}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C6E82] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeTestTraffic}
              onChange={(e) => onToggleTestTraffic(e.target.checked)}
              className="w-3.5 h-3.5 rounded text-[#20B6A3] focus:ring-[#20B6A3]"
            />
            <span>Include Test Traffic</span>
          </label>

          {hasCustomFilters && onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F7F5F0] hover:bg-gray-200 text-[#17283C] text-[11px] font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <label className="block">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C6E82] block mb-1">
            Date Period
          </span>
          <select
            aria-label="Analytics Date Period"
            value={preset}
            onChange={(e) => onPresetChange(e.target.value as DateRangePreset)}
            className="w-full px-3 py-1.5 rounded-xl border border-gray-200 bg-[#F7F5F0]/70 text-xs font-semibold text-[#17283C] focus:outline-none focus:ring-2 focus:ring-[#20B6A3]/40 cursor-pointer"
          >
            {presets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>

        {onSourceFilterChange && (
          <label className="block">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C6E82] block mb-1">
              Traffic Source
            </span>
            <select
              aria-label="Analytics Traffic Source"
              value={sourceFilter}
              onChange={(e) => onSourceFilterChange(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl border border-gray-200 bg-[#F7F5F0]/70 text-xs font-semibold text-[#17283C] focus:outline-none focus:ring-2 focus:ring-[#20B6A3]/40 cursor-pointer"
            >
              <option value="All">All Sources</option>
              <option value="WhatsApp">WhatsApp</option>
              <option value="Instagram">Instagram</option>
              <option value="Facebook">Facebook</option>
              <option value="Google">Google Search</option>
              <option value="Direct">Direct</option>
              <option value="Email">Email</option>
              <option value="External Referral">External Referral</option>
            </select>
          </label>
        )}

        {onDeviceFilterChange && (
          <label className="block">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C6E82] block mb-1">
              Device Type
            </span>
            <select
              aria-label="Analytics Device Type"
              value={deviceFilter}
              onChange={(e) => onDeviceFilterChange(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl border border-gray-200 bg-[#F7F5F0]/70 text-xs font-semibold text-[#17283C] focus:outline-none focus:ring-2 focus:ring-[#20B6A3]/40 cursor-pointer"
            >
              <option value="All">All Devices</option>
              <option value="Mobile">Mobile</option>
              <option value="Desktop">Desktop</option>
              <option value="Tablet">Tablet</option>
            </select>
          </label>
        )}

        {onServiceFilterChange && (
          <label className="block">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C6E82] block mb-1">
              Service Category
            </span>
            <select
              aria-label="Analytics Service Category"
              value={serviceFilter}
              onChange={(e) => onServiceFilterChange(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl border border-gray-200 bg-[#F7F5F0]/70 text-xs font-semibold text-[#17283C] focus:outline-none focus:ring-2 focus:ring-[#20B6A3]/40 cursor-pointer"
            >
              <option value="All">All Services</option>
              {SERVICE_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {preset === 'custom' && (
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-gray-100 text-xs">
          <span className="font-semibold text-[#5C6E82]">Custom Range:</span>
          <input
            type="date"
            aria-label="Custom From Date"
            value={customRange.from}
            onChange={(e) => onCustomRangeChange({ ...customRange, from: e.target.value })}
            className="px-2.5 py-1.5 rounded-lg border border-gray-200 bg-[#F7F5F0]/50 text-[#17283C] font-medium"
          />
          <span className="text-gray-400">to</span>
          <input
            type="date"
            aria-label="Custom To Date"
            value={customRange.to}
            onChange={(e) => onCustomRangeChange({ ...customRange, to: e.target.value })}
            className="px-2.5 py-1.5 rounded-lg border border-gray-200 bg-[#F7F5F0]/50 text-[#17283C] font-medium"
          />
        </div>
      )}
    </div>
  );
};

export const MetricCard: React.FC<{
  label: string;
  value: string | number;
  sublabel?: string;
  accent?: 'navy' | 'teal' | 'amber' | 'slate';
  onClick?: () => void;
  interactiveHint?: string;
}> = ({ label, value, sublabel, accent = 'navy', onClick, interactiveHint }) => {
  const colorMap = {
    navy: 'text-[#17283C]',
    teal: 'text-[#20B6A3]',
    amber: 'text-[#F2A65A]',
    slate: 'text-[#263445]',
  };
  const clickableClasses = onClick
    ? 'cursor-pointer hover:border-[#20B6A3] hover:shadow-md transition-all text-left w-full group'
    : '';

  const content = (
    <>
      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5C6E82] block">
        {label}
      </span>
      <span
        className={`text-2xl sm:text-3xl font-extrabold font-['Poppins',sans-serif] mt-1.5 block ${colorMap[accent]}`}
      >
        {value}
      </span>
      {sublabel && <span className="text-[11px] text-[#5C6E82] mt-1 block">{sublabel}</span>}
      {interactiveHint && (
        <span className="text-[10px] font-semibold text-[#20B6A3] group-hover:underline mt-1.5 block">
          {interactiveHint}
        </span>
      )}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-xs flex flex-col justify-between ${clickableClasses}`}
      >
        {content}
      </button>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-xs flex flex-col justify-between">
      {content}
    </div>
  );
};

export const HorizontalBarList: React.FC<{
  items: { label: string; value: number; pct?: number; suffix?: string }[];
  barColor?: string;
  emptyText?: string;
}> = ({ items, barColor = '#20B6A3', emptyText = 'No recorded activity in this period yet.' }) => {
  if (items.length === 0) {
    return (
      <div className="py-8 text-center text-xs text-[#5C6E82] bg-[#F7F5F0]/50 rounded-2xl border border-dashed border-gray-200">
        {emptyText}
      </div>
    );
  }
  const maxVal = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="space-y-3">
      {items.map((item) => {
        const widthPct = Math.round((item.value / maxVal) * 100);
        return (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs gap-2">
              <span className="font-semibold text-[#17283C] truncate">{item.label}</span>
              <span className="font-bold text-[#263445] shrink-0">
                {item.value.toLocaleString('en-IN')}
                {item.suffix || ''}
                {item.pct !== undefined ? ` (${item.pct}%)` : ''}
              </span>
            </div>
            <div className="w-full h-2 bg-[#F7F5F0] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.max(item.value > 0 ? 4 : 0, widthPct)}%`, backgroundColor: barColor }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const DailyTrendLineChart: React.FC<{
  data: { label: string; sessions: number; visitors: number; enquiries: number }[];
}> = ({ data }) => {
  if (data.length === 0) {
    return (
      <div className="py-10 text-center text-xs text-[#5C6E82]">
        No daily trend data available yet.
      </div>
    );
  }

  const maxY = Math.max(1, ...data.map((d) => Math.max(d.sessions, d.visitors, d.enquiries)));
  const width = 640;
  const height = 180;
  const padX = 28;
  const padY = 20;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const toPoints = (selector: (d: (typeof data)[number]) => number) =>
    data
      .map((d, idx) => {
        const x = padX + (data.length > 1 ? (idx / (data.length - 1)) * plotW : plotW / 2);
        const y = padY + plotH - (selector(d) / maxY) * plotH;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  return (
    <div className="space-y-3">
      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[460px] h-44">
          {[0, 0.5, 1].map((t) => {
            const y = padY + plotH * (1 - t);
            return (
              <g key={t}>
                <line x1={padX} y1={y} x2={width - padX} y2={y} stroke="#e5e7eb" strokeDasharray="3 3" />
                <text x={4} y={y + 4} fontSize="10" fill="#5C6E82">
                  {Math.round(maxY * t)}
                </text>
              </g>
            );
          })}
          <polyline fill="none" stroke="#17283C" strokeWidth="2.5" points={toPoints((d) => d.sessions)} />
          <polyline fill="none" stroke="#20B6A3" strokeWidth="2.5" points={toPoints((d) => d.visitors)} />
          <polyline fill="none" stroke="#F2A65A" strokeWidth="2.5" points={toPoints((d) => d.enquiries)} />
        </svg>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5C6E82] px-2">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#17283C]">
            <span className="w-3 h-1 rounded bg-[#17283C]" /> Sessions
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#20B6A3]">
            <span className="w-3 h-1 rounded bg-[#20B6A3]" /> Unique Visitors
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#F2A65A]">
            <span className="w-3 h-1 rounded bg-[#F2A65A]" /> Enquiries
          </span>
        </div>
        <span>
          {data[0]?.label} — {data[data.length - 1]?.label}
        </span>
      </div>
    </div>
  );
};

export const DonutBreakdownCard: React.FC<{
  title: string;
  items: { label: string; count: number; pct: number }[];
}> = ({ title, items }) => {
  const palette = ['#20B6A3', '#17283C', '#F2A65A', '#5C6E82', '#3B82F6', '#8B5CF6'];
  const total = items.reduce((sum, i) => sum + i.count, 0);

  let runningDeg = 0;
  const gradientStops =
    total > 0
      ? items
          .slice(0, 6)
          .map((item, idx) => {
            const deg = (item.count / total) * 360;
            const start = runningDeg;
            runningDeg += deg;
            return `${palette[idx % palette.length]} ${start.toFixed(1)}deg ${runningDeg.toFixed(1)}deg`;
          })
          .join(', ')
      : '#e5e7eb 0deg 360deg';

  return (
    <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
      <h3 className="text-sm font-bold font-['Poppins',sans-serif] text-[#17283C]">{title}</h3>
      {total === 0 ? (
        <p className="text-xs text-[#5C6E82] py-6 text-center">No data recorded in selected range.</p>
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-5">
          <div
            className="w-28 h-28 rounded-full shrink-0 relative flex items-center justify-center"
            style={{ background: `conic-gradient(${gradientStops})` }}
          >
            <div className="w-16 h-16 rounded-full bg-white flex flex-col items-center justify-center shadow-inner">
              <span className="text-sm font-extrabold text-[#17283C]">{total}</span>
              <span className="text-[9px] text-[#5C6E82] uppercase">Total</span>
            </div>
          </div>
          <div className="flex-1 w-full space-y-2">
            {items.slice(0, 6).map((item, idx) => (
              <div key={item.label} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-[#263445] font-medium truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: palette[idx % palette.length] }}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="font-bold text-[#17283C] shrink-0">
                  {item.count} ({item.pct}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const AnalyticsLoadingSkeleton: React.FC = () => (
  <div className="space-y-6 animate-pulse">
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-24 bg-white rounded-2xl border border-gray-100" />
      ))}
    </div>
    <div className="h-64 bg-white rounded-3xl border border-gray-100" />
  </div>
);

export const EmptySectionBanner: React.FC<{ title: string; message: string }> = ({ title, message }) => (
  <div className="bg-white rounded-3xl p-8 border border-dashed border-gray-200 text-center space-y-2">
    <AlertCircle className="w-8 h-8 text-[#F2A65A] mx-auto" />
    <h4 className="text-sm font-bold text-[#17283C]">{title}</h4>
    <p className="text-xs text-[#5C6E82] max-w-md mx-auto leading-relaxed">{message}</p>
  </div>
);
