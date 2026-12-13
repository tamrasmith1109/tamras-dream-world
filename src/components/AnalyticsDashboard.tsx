import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Clock,
  Eye,
  Flame,
  MousePointerClick,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { categoryLabel } from '../data/defaults';
import type {
  DailyTrafficPoint,
  PageView,
  Product,
  ProductClickStats,
  StoreAnalytics,
} from '../types';

interface AnalyticsDashboardProps {
  analytics: StoreAnalytics;
  products: Product[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onReset: () => Promise<void>;
}

type ChartRange = '7d' | '14d';
type ChartSeriesFilter = 'both' | 'visitors' | 'clicks';
type ProductSortMode = 'total' | 'views' | 'cart' | 'paypal' | 'zero';

function useAnimatedNumber(target: number): number {
  const [display, setDisplay] = useState(target);

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setDisplay(target);
      return;
    }

    const start = display;
    const diff = target - start;
    if (diff === 0) return;

    const duration = 380;
    const startTime = performance.now();
    let raf = 0;

    const step = (now: number) => {
      const elapsed = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      setDisplay(Math.round(start + diff * eased));
      if (elapsed < 1) {
        raf = requestAnimationFrame(step);
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]); // eslint-disable-line react-hooks/exhaustive-deps

  return display;
}

function formatRelativeTime(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return 'Recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 15) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function buildFilledDailySeries(
  rawDaily: DailyTrafficPoint[],
  daysCount: number,
): DailyTrafficPoint[] {
  const byDate = new Map(rawDaily.map((d) => [d.date, d]));
  const result: DailyTrafficPoint[] = [];
  const today = new Date();

  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    result.push(
      byDate.get(key) || {
        date: key,
        visitors: 0,
        pageViews: 0,
        productClicks: 0,
      },
    );
  }
  return result;
}

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const m = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  return `${monthNames[m] || parts[1]} ${day}`;
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  analytics,
  products,
  loading,
  onRefresh,
  onReset,
}) => {
  const [chartRange, setChartRange] = useState<ChartRange>('14d');
  const [seriesFilter, setSeriesFilter] = useState<ChartSeriesFilter>('both');
  const [hoveredDayIndex, setHoveredDayIndex] = useState<number | null>(null);
  const [productQuery, setProductQuery] = useState('');
  const [sortMode, setSortMode] = useState<ProductSortMode>('total');
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  const productLookup = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products],
  );

  const mergedProductRows = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    const rows: Array<{
      productId: string;
      productName: string;
      category: Product['category'];
      imageUrl: string;
      views: number;
      cartClicks: number;
      paypalClicks: number;
      totalClicks: number;
      lastClickedAt: string;
    }> = [];

    const seenIds = new Set<string>();

    // First include all tracked products from analytics
    for (const stat of Object.values(analytics.products || {}) as ProductClickStats[]) {
      seenIds.add(stat.productId);
      const liveProd = productLookup.get(stat.productId);
      rows.push({
        productId: stat.productId,
        productName: liveProd?.name || stat.productName,
        category: liveProd?.category || stat.category || 'dream_catcher',
        imageUrl: liveProd?.imageUrl || '',
        views: stat.views,
        cartClicks: stat.cartClicks,
        paypalClicks: stat.paypalClicks,
        totalClicks: stat.totalClicks,
        lastClickedAt: stat.lastClickedAt,
      });
    }

    // Also include catalogue items with 0 clicks so Tam can spot quiet items
    for (const prod of products) {
      if (seenIds.has(prod.id)) continue;
      rows.push({
        productId: prod.id,
        productName: prod.name,
        category: prod.category,
        imageUrl: prod.imageUrl,
        views: 0,
        cartClicks: 0,
        paypalClicks: 0,
        totalClicks: 0,
        lastClickedAt: '',
      });
    }

    const filtered = rows.filter((r) => {
      if (sortMode === 'zero' && r.totalClicks > 0) return false;
      if (sortMode !== 'zero' && r.totalClicks === 0 && rows.some((x) => x.totalClicks > 0)) {
        // Keep clicked items on top when browsing clicked leaderboard unless searching
        if (!q) return false;
      }
      if (!q) return true;
      return (
        r.productName.toLowerCase().includes(q) ||
        categoryLabel(r.category).toLowerCase().includes(q)
      );
    });

    filtered.sort((a, b) => {
      if (sortMode === 'views') return b.views - a.views || b.totalClicks - a.totalClicks;
      if (sortMode === 'cart') return b.cartClicks - a.cartClicks || b.totalClicks - a.totalClicks;
      if (sortMode === 'paypal') {
        return b.paypalClicks - a.paypalClicks || b.totalClicks - a.totalClicks;
      }
      if (sortMode === 'zero') return a.productName.localeCompare(b.productName);
      return b.totalClicks - a.totalClicks || b.paypalClicks - a.paypalClicks;
    });

    return filtered;
  }, [analytics.products, products, productLookup, productQuery, sortMode]);

  const maxProductClicks = useMemo(
    () => Math.max(1, ...mergedProductRows.map((r) => r.totalClicks)),
    [mergedProductRows],
  );

  const highIntentClicks = useMemo(() => {
    let total = 0;
    for (const p of Object.values(analytics.products || {})) {
      total += (p.cartClicks || 0) + (p.paypalClicks || 0);
    }
    return total;
  }, [analytics.products]);

  const zeroClickCount = useMemo(() => {
    const clicked = analytics.products || {};
    return products.filter((p) => !clicked[p.id] || clicked[p.id].totalClicks === 0)
      .length;
  }, [analytics.products, products]);

  const clickThroughRate = useMemo(() => {
    if (analytics.totalPageViews <= 0) return '0.0%';
    const pct = (analytics.totalProductClicks / analytics.totalPageViews) * 100;
    return `${pct.toFixed(1)}%`;
  }, [analytics.totalProductClicks, analytics.totalPageViews]);

  const animVisitors = useAnimatedNumber(analytics.totalVisitors);
  const animClicks = useAnimatedNumber(analytics.totalProductClicks);
  const animHighIntent = useAnimatedNumber(highIntentClicks);

  const dailySeries = useMemo(
    () => buildFilledDailySeries(analytics.daily || [], chartRange === '7d' ? 7 : 14),
    [analytics.daily, chartRange],
  );

  const chartMaxVal = useMemo(() => {
    const peak = dailySeries.reduce(
      (acc, d) =>
        Math.max(
          acc,
          seriesFilter === 'clicks' ? 0 : d.visitors,
          seriesFilter === 'visitors' ? 0 : d.productClicks,
        ),
      0,
    );
    return Math.max(4, peak);
  }, [dailySeries, seriesFilter]);

  const svgGeometry = useMemo(() => {
    const W = 720;
    const H = 220;
    const padX = 28;
    const padTop = 18;
    const padBottom = 30;
    const plotW = W - padX * 2;
    const plotH = H - padTop - padBottom;
    const stepX = dailySeries.length > 1 ? plotW / (dailySeries.length - 1) : plotW;

    const points = dailySeries.map((d, idx) => {
      const x = padX + idx * stepX;
      const yVisitors =
        padTop + plotH - (d.visitors / chartMaxVal) * plotH;
      const yClicks =
        padTop + plotH - (d.productClicks / chartMaxVal) * plotH;
      return { x, yVisitors, yClicks, d };
    });

    const visitorPath = points
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.yVisitors.toFixed(1)}`)
      .join(' ');
    const visitorArea = points.length
      ? `${visitorPath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

    const clickPath = points
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.yClicks.toFixed(1)}`)
      .join(' ');
    const clickArea = points.length
      ? `${clickPath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

    return {
      W,
      H,
      padX,
      padTop,
      padBottom,
      plotH,
      points,
      visitorPath,
      visitorArea,
      clickPath,
      clickArea,
    };
  }, [dailySeries, chartMaxVal]);

  const pageRows: Array<{ id: PageView; label: string; color: string; count: number }> = [
    {
      id: 'home',
      label: 'Shop Gallery & Home',
      color: 'from-[#00D4FF] to-[#7B2FFF]',
      count: analytics.pageViews?.home || 0,
    },
    {
      id: 'product',
      label: 'Product Pages',
      color: 'from-[#FF6FB5] to-[#00D4FF]',
      count: analytics.pageViews?.product || 0,
    },
    {
      id: 'custom',
      label: 'Custom Dream & Sun Catchers',
      color: 'from-[#FF2E9A] to-[#FFD166]',
      count: analytics.pageViews?.custom || 0,
    },
    {
      id: 'about',
      label: 'About Tamra Story',
      color: 'from-[#FFD166] to-[#00FF9D]',
      count: analytics.pageViews?.about || 0,
    },
    {
      id: 'contact',
      label: 'Email Tam Directly',
      color: 'from-[#00FF9D] to-[#00D4FF]',
      count: analytics.pageViews?.contact || 0,
    },
  ];
  const maxPageViews = Math.max(1, ...pageRows.map((r) => r.count));

  const hoveredPoint =
    hoveredDayIndex !== null ? svgGeometry.points[hoveredDayIndex] || null : null;

  const handleConfirmReset = async () => {
    setResetting(true);
    await onReset();
    setResetting(false);
    setConfirmReset(false);
  };

  return (
    <div className="space-y-6">
      {/* Command Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2 text-xs font-display font-bold uppercase tracking-[0.18em] text-[#00D4FF]">
            <Activity className="w-4 h-4 text-[#00FF9D]" />
            Storefront Telemetry &amp; Merchandising
          </div>
          <h3 className="font-display font-black uppercase text-xl sm:text-2xl text-white mt-1">
            Live Visitor &amp; Product Click Tracker
          </h3>
          <p className="text-xs text-[#E9D5FF]/80 mt-0.5">
            Tracks real storefront visits, page navigation, product views, cart additions, and PayPal checkout taps.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={loading}
            onClick={() => void onRefresh()}
            className="min-h-[40px] px-4 py-2 rounded-full bg-white/5 hover:bg-[#00D4FF]/15 border border-[#00D4FF]/45 text-xs font-display font-bold uppercase tracking-wider text-[#00D4FF] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          {confirmReset ? (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FF2E9A]/15 border border-[#FF2E9A]/60 px-2 py-1">
              <button
                type="button"
                disabled={resetting}
                onClick={() => void handleConfirmReset()}
                className="px-3 py-1 rounded-full bg-[#FF2E9A] text-white text-[11px] font-display font-black uppercase cursor-pointer whitespace-nowrap"
              >
                {resetting ? 'Clearing...' : 'Confirm Reset'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1 text-[11px] font-display font-bold uppercase text-[#E9D5FF] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[40px] px-4 py-2 rounded-full bg-white/5 hover:bg-[#FF2E9A]/15 border border-white/15 hover:border-[#FF2E9A]/60 text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF] hover:text-[#FF6FB5] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Stats
            </button>
          )}
        </div>
      </div>

      {/* 4-Column Cosmic KPI Strip (Tabular Numerals, Single Elevation) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-[#0B0420] border border-[#00D4FF]/40 p-4 sm:p-5 space-y-2 shadow-[0_0_24px_rgba(0,212,255,0.1)]">
          <div className="flex items-center justify-between text-xs font-display font-bold uppercase tracking-wider text-[#00D4FF]">
            <span>Site Visitors</span>
            <Users className="w-4 h-4 shrink-0" />
          </div>
          <p className="font-mono font-black text-3xl sm:text-4xl text-white tabular-nums">
            {animVisitors.toLocaleString()}
          </p>
          <p className="text-xs text-[#E9D5FF]/75 font-mono tabular-nums">
            {analytics.totalPageViews.toLocaleString()} page views ·{' '}
            {analytics.totalSessions.toLocaleString()} sessions
          </p>
        </div>

        <div className="rounded-2xl bg-[#0B0420] border border-[#FF2E9A]/45 p-4 sm:p-5 space-y-2 shadow-[0_0_24px_rgba(255,46,154,0.12)]">
          <div className="flex items-center justify-between text-xs font-display font-bold uppercase tracking-wider text-[#FF6FB5]">
            <span>Product Clicks</span>
            <MousePointerClick className="w-4 h-4 shrink-0" />
          </div>
          <p className="font-mono font-black text-3xl sm:text-4xl text-white tabular-nums">
            {animClicks.toLocaleString()}
          </p>
          <p className="text-xs text-[#E9D5FF]/75 font-mono tabular-nums">
            {Object.values(analytics.products || {}).filter((p) => p.totalClicks > 0).length} of{' '}
            {products.length} pieces explored
          </p>
        </div>

        <div className="rounded-2xl bg-[#0B0420] border border-[#00FF9D]/40 p-4 sm:p-5 space-y-2 shadow-[0_0_24px_rgba(0,255,157,0.1)]">
          <div className="flex items-center justify-between text-xs font-display font-bold uppercase tracking-wider text-[#00FF9D]">
            <span>Click Rate</span>
            <TrendingUp className="w-4 h-4 shrink-0" />
          </div>
          <p className="font-mono font-black text-3xl sm:text-4xl text-white tabular-nums">
            {clickThroughRate}
          </p>
          <p className="text-xs text-[#E9D5FF]/75">
            Product clicks per page view
          </p>
        </div>

        <div className="rounded-2xl bg-[#0B0420] border border-[#FFD166]/45 p-4 sm:p-5 space-y-2 shadow-[0_0_24px_rgba(255,209,102,0.12)]">
          <div className="flex items-center justify-between text-xs font-display font-bold uppercase tracking-wider text-[#FFD166]">
            <span>Buy &amp; Cart Taps</span>
            <ShoppingBag className="w-4 h-4 shrink-0" />
          </div>
          <p className="font-mono font-black text-3xl sm:text-4xl text-white tabular-nums">
            {animHighIntent.toLocaleString()}
          </p>
          <p className="text-xs text-[#E9D5FF]/75">
            Add to Cart + Pay with PayPal clicks
          </p>
        </div>
      </div>

      {/* Interactive SVG Traffic & Product Clicks Chart */}
      <div className="rounded-2xl bg-[#08031A] border border-white/15 p-4 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h4 className="font-display font-extrabold uppercase text-sm sm:text-base text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#00D4FF]" />
              Traffic &amp; Product Engagement Timeline
            </h4>
            <p className="text-xs text-[#E9D5FF]/70">
              Hover or tap any day along the timeline to inspect exact visitors and product clicks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Metric Toggle */}
            <div className="inline-flex items-center p-1 rounded-xl bg-white/5 border border-white/10">
              {([
                { id: 'both', label: 'Both' },
                { id: 'visitors', label: 'Visitors' },
                { id: 'clicks', label: 'Clicks' },
              ] as const).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSeriesFilter(m.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-display font-bold uppercase transition-colors cursor-pointer whitespace-nowrap ${
                    seriesFilter === m.id
                      ? 'bg-[#00D4FF] text-[#070312]'
                      : 'text-[#E9D5FF] hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Date Range Toggle */}
            <div className="inline-flex items-center p-1 rounded-xl bg-white/5 border border-white/10">
              {(['7d', '14d'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setChartRange(r)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-display font-bold uppercase transition-colors cursor-pointer whitespace-nowrap ${
                    chartRange === r
                      ? 'bg-[#FF2E9A] text-white'
                      : 'text-[#E9D5FF] hover:text-white'
                  }`}
                >
                  {r === '7d' ? '7 Days' : '14 Days'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Legend + Interactive Readout Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs border-y border-white/10 py-2.5">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-2 text-[#00D4FF] font-semibold">
              <span className="w-3 h-0.5 bg-[#00D4FF] inline-block" />
              Site Visitors
            </span>
            <span className="inline-flex items-center gap-2 text-[#FF6FB5] font-semibold">
              <span className="w-3 h-0.5 bg-[#FF2E9A] inline-block" />
              Product Clicks
            </span>
          </div>

          <div className="font-mono tabular-nums text-[#E9D5FF]">
            {hoveredPoint ? (
              <span>
                <strong className="text-white">{formatShortDate(hoveredPoint.d.date)}</strong>
                {' · '}
                <span className="text-[#00D4FF]">{hoveredPoint.d.visitors} visitors</span>
                {' · '}
                <span className="text-[#FF6FB5]">{hoveredPoint.d.productClicks} clicks</span>
                {' · '}
                <span className="text-[#7CF2C0]">{hoveredPoint.d.pageViews} views</span>
              </span>
            ) : (
              <span className="text-[#E9D5FF]/65">
                Last updated {formatRelativeTime(analytics.updatedAt)}
              </span>
            )}
          </div>
        </div>

        {/* Responsive SVG Chart */}
        <div className="w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${svgGeometry.W} ${svgGeometry.H}`}
            className="w-full h-48 sm:h-56 overflow-visible select-none"
            role="img"
            aria-label="14-day site visitors and product clicks chart"
          >
            <defs>
              <linearGradient id="tdwVisitorFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00D4FF" stopOpacity="0.38" />
                <stop offset="100%" stopColor="#00D4FF" stopOpacity="0.0" />
              </linearGradient>
              <linearGradient id="tdwClickFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FF2E9A" stopOpacity="0.36" />
                <stop offset="100%" stopColor="#FF2E9A" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Horizontal Grid Hairlines */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
              const y = svgGeometry.padTop + svgGeometry.plotH * ratio;
              const tickVal = Math.round(chartMaxVal * (1 - ratio));
              return (
                <g key={idx}>
                  <line
                    x1={svgGeometry.padX}
                    y1={y}
                    x2={svgGeometry.W - svgGeometry.padX}
                    y2={y}
                    stroke="rgba(255,255,255,0.08)"
                    strokeDasharray="3 4"
                  />
                  <text
                    x={svgGeometry.padX - 6}
                    y={y + 3}
                    textAnchor="end"
                    fill="rgba(233,213,255,0.5)"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    {tickVal}
                  </text>
                </g>
              );
            })}

            {/* Area & Line: Product Clicks */}
            {seriesFilter !== 'visitors' && svgGeometry.clickArea && (
              <>
                <path d={svgGeometry.clickArea} fill="url(#tdwClickFill)" />
                <path
                  d={svgGeometry.clickPath}
                  fill="none"
                  stroke="#FF2E9A"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              </>
            )}

            {/* Area & Line: Visitors */}
            {seriesFilter !== 'clicks' && svgGeometry.visitorArea && (
              <>
                <path d={svgGeometry.visitorArea} fill="url(#tdwVisitorFill)" />
                <path
                  d={svgGeometry.visitorPath}
                  fill="none"
                  stroke="#00D4FF"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              </>
            )}

            {/* Vertical Hover Crosshair */}
            {hoveredPoint && (
              <line
                x1={hoveredPoint.x}
                y1={svgGeometry.padTop}
                x2={hoveredPoint.x}
                y2={svgGeometry.padTop + svgGeometry.plotH}
                stroke="rgba(255,209,102,0.55)"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
            )}

            {/* Data Points + Date Axis Labels + Invisible Hover Columns */}
            {svgGeometry.points.map((pt, idx) => {
              const showLabel =
                dailySeries.length <= 7 ||
                idx === 0 ||
                idx === dailySeries.length - 1 ||
                idx % 2 === 0;
              const isHovered = hoveredDayIndex === idx;
              const colWidth =
                svgGeometry.points.length > 1
                  ? (svgGeometry.W - svgGeometry.padX * 2) /
                    (svgGeometry.points.length - 1)
                  : 40;

              return (
                <g
                  key={pt.d.date}
                  onMouseEnter={() => setHoveredDayIndex(idx)}
                  onMouseLeave={() => setHoveredDayIndex(null)}
                  onClick={() => setHoveredDayIndex(idx)}
                  className="cursor-pointer"
                >
                  <rect
                    x={pt.x - colWidth / 2}
                    y={svgGeometry.padTop}
                    width={colWidth}
                    height={svgGeometry.plotH + svgGeometry.padBottom}
                    fill="transparent"
                  />

                  {seriesFilter !== 'visitors' && (
                    <circle
                      cx={pt.x}
                      cy={pt.yClicks}
                      r={isHovered ? 5.5 : 3.2}
                      fill="#FF2E9A"
                      stroke="#070312"
                      strokeWidth="1.5"
                    />
                  )}
                  {seriesFilter !== 'clicks' && (
                    <circle
                      cx={pt.x}
                      cy={pt.yVisitors}
                      r={isHovered ? 5.5 : 3.2}
                      fill="#00D4FF"
                      stroke="#070312"
                      strokeWidth="1.5"
                    />
                  )}

                  {showLabel && (
                    <text
                      x={pt.x}
                      y={svgGeometry.H - 8}
                      textAnchor="middle"
                      fill={
                        isHovered ? '#FFD166' : 'rgba(233,213,255,0.6)'
                      }
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      {formatShortDate(pt.d.date)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Bottom Split: Top Clicked Pieces (7 cols) + Page Split & Activity Stream (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Product Click Leaderboard */}
        <div className="lg:col-span-7 rounded-2xl bg-[#08031A] border border-white/15 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="font-display font-extrabold uppercase text-sm sm:text-base text-white flex items-center gap-2">
                <Flame className="w-4 h-4 text-[#FF6FB5]" />
                Product Click Leaderboard
              </h4>
              <p className="text-xs text-[#E9D5FF]/70">
                Every click on product cards, Quick View, Add to Cart &amp; Pay with PayPal.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#7CF2C0]">
              {zeroClickCount} unclicked pieces
            </span>
          </div>

          {/* Search & Sort Bar */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#00D4FF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={productQuery}
                onChange={(e) => setProductQuery(e.target.value)}
                placeholder="Search products by name..."
                aria-label="Filter tracked products"
                className="cosmic-input !py-2 !pl-10 text-xs sm:text-sm"
              />
            </div>
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as ProductSortMode)}
              aria-label="Sort tracked products"
              className="cosmic-input sm:w-48 !py-2 text-xs sm:text-sm cursor-pointer"
            >
              <option value="total">Sort: Most Clicked</option>
              <option value="views">Sort: Most Viewed</option>
              <option value="cart">Sort: Most Cart Taps</option>
              <option value="paypal">Sort: Most PayPal Taps</option>
              <option value="zero">Filter: Zero Clicks ({zeroClickCount})</option>
            </select>
          </div>

          {mergedProductRows.length === 0 ? (
            <div className="py-10 px-4 text-center space-y-2 border-t border-white/10">
              <Sparkles className="w-7 h-7 text-[#FFD166] mx-auto" />
              <p className="font-display font-bold text-sm text-white">
                {sortMode === 'zero'
                  ? 'Every single creation has been clicked!'
                  : 'No product clicks recorded yet'}
              </p>
              <p className="text-xs text-[#E9D5FF]/75 max-w-sm mx-auto">
                {sortMode === 'zero'
                  ? 'Try switching back to Most Clicked to compare your top performers.'
                  : 'As soon as shoppers click a dream catcher or sun catcher card, view its details, or tap PayPal, live click rankings appear here.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/10 max-h-[420px] overflow-y-auto pr-1">
              {mergedProductRows.slice(0, 30).map((row, index) => {
                const barWidth =
                  row.totalClicks > 0
                    ? Math.max(6, Math.round((row.totalClicks / maxProductClicks) * 100))
                    : 0;
                return (
                  <div
                    key={row.productId}
                    className="py-3 flex items-center gap-3 hover:bg-white/[0.03] px-2 rounded-xl transition-colors"
                  >
                    <span
                      className={`w-6 text-center font-mono font-bold text-xs tabular-nums shrink-0 ${
                        index === 0 && row.totalClicks > 0
                          ? 'text-[#FFD166]'
                          : index < 3 && row.totalClicks > 0
                            ? 'text-[#00FF9D]'
                            : 'text-[#E9D5FF]/50'
                      }`}
                    >
                      #{index + 1}
                    </span>

                    {row.imageUrl ? (
                      <img
                        src={row.imageUrl}
                        alt={row.productName}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-11 h-11 rounded-xl object-cover border border-white/15 shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#FF2E9A]/25 to-[#00D4FF]/25 border border-white/15 flex items-center justify-center shrink-0">
                        <Sparkles className="w-4 h-4 text-[#FFD166]" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-display font-bold text-xs sm:text-sm text-white truncate">
                          {row.productName}
                        </p>
                        <span className="font-mono font-black text-sm text-[#00FF9D] tabular-nums shrink-0">
                          {row.totalClicks.toLocaleString()} clicks
                        </span>
                      </div>

                      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#FF2E9A] via-[#00D4FF] to-[#00FF9D] transition-all duration-300"
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#E9D5FF]/75 font-mono tabular-nums">
                        <span className="font-sans text-[#00D4FF]">
                          {categoryLabel(row.category)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{row.views} views</span>
                        <span aria-hidden="true">·</span>
                        <span>{row.cartClicks} cart</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#FFD166]">{row.paypalClicks} PayPal</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Page Views Breakdown + Live Activity Feed */}
        <div className="lg:col-span-5 space-y-5">
          {/* Page Traffic Split */}
          <div className="rounded-2xl bg-[#08031A] border border-white/15 p-4 sm:p-5 space-y-3.5">
            <h4 className="font-display font-extrabold uppercase text-sm text-white flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#00FF9D]" />
              Page Visits by Section
            </h4>

            <div className="space-y-3">
              {pageRows.map((p) => {
                const pct =
                  p.count > 0 ? Math.max(5, Math.round((p.count / maxPageViews) * 100)) : 0;
                return (
                  <div key={p.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#E9D5FF] font-medium">{p.label}</span>
                      <span className="font-mono font-bold text-white tabular-nums">
                        {p.count.toLocaleString()}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${p.color} transition-all duration-300`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Activity Feed */}
          <div className="rounded-2xl bg-[#08031A] border border-white/15 p-4 sm:p-5 space-y-3.5">
            <h4 className="font-display font-extrabold uppercase text-sm text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#FFD166]" />
              Recent Storefront Activity
            </h4>

            {(!analytics.recentActivity || analytics.recentActivity.length === 0) ? (
              <p className="text-xs text-[#E9D5FF]/70 py-4 text-center">
                No recent visits or product clicks logged yet. Open the Shop Gallery to test live tracking!
              </p>
            ) : (
              <div className="divide-y divide-white/10 max-h-[250px] overflow-y-auto pr-1">
                {analytics.recentActivity.slice(0, 15).map((item) => {
                  const accent =
                    item.action === 'paypal'
                      ? 'text-[#FFD166]'
                      : item.action === 'cart'
                        ? 'text-[#00FF9D]'
                        : item.type === 'visit'
                          ? 'text-[#00D4FF]'
                          : 'text-[#FF6FB5]';
                  return (
                    <div
                      key={item.id}
                      className="py-2.5 flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className={`font-display font-bold uppercase tracking-wide text-[11px] ${accent}`}>
                          {item.label}
                        </p>
                        <p className="text-white/90 truncate">{item.detail}</p>
                      </div>
                      <span className="font-mono text-[11px] text-[#E9D5FF]/60 tabular-nums shrink-0">
                        {formatRelativeTime(item.timestamp)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
