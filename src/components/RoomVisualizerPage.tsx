import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Download,
  ExternalLink,
  Move,
  RotateCcw,
  Ruler,
  Search,
  ShoppingCart,
  Sparkles,
  Upload,
  ZoomIn,
} from 'lucide-react';
import { categoryLabel, formatProductPrice } from '../data/defaults';
import { getProductSlug } from '../utils/productSlug';
import type {
  AnalyticsProductAction,
  PageView,
  Product,
  ShopCategoryFilter,
  StoreSettings,
} from '../types';

interface RoomVisualizerPageProps {
  products: Product[];
  settings: StoreSettings;
  onNavigate: (
    page: PageView,
    opts?: {
      category?: ShopCategoryFilter;
      scrollToShop?: boolean;
      productSlug?: string;
    },
  ) => void;
  onAddToCart: (product: Product, qty?: number) => void;
  onTrackProductClick?: (product: Product, action: AnalyticsProductAction) => void;
}

interface RoomBackdrop {
  id: string;
  label: string;
  subtitle: string;
  imageUrl: string;
  /** Calibrated visible height of the room wall in centimetres for real 32cm-80cm scale */
  wallHeightCm: number;
  defaultPos: { x: number; y: number };
  fallbackGradient: string;
}

const CURATED_BACKDROPS: RoomBackdrop[] = [
  {
    id: 'sunlit-window',
    label: 'Sunlit Bedroom Window',
    subtitle: 'Coastal Perth afternoon light — ideal for crystal sun catchers',
    imageUrl: '/src/assets/images/room_sunlit_window_1797268267925.jpg',
    wallHeightCm: 215,
    defaultPos: { x: 64, y: 38 },
    fallbackGradient: 'linear-gradient(160deg, #e7d7c1 0%, #c8b69e 100%)',
  },
  {
    id: 'linen-bedhead',
    label: 'Linen Bedhead Wall',
    subtitle: 'Wide plaster wall above oatmeal linen bedding',
    imageUrl: '/src/assets/images/room_linen_bedhead_1797268269927.jpg',
    wallHeightCm: 235,
    defaultPos: { x: 62, y: 30 },
    fallbackGradient: 'linear-gradient(160deg, #ece6dc 0%, #cfc5b6 100%)',
  },
  {
    id: 'pastel-nursery',
    label: 'Pastel Nursery Nook',
    subtitle: 'Soft blush-cream wall above natural oak drawers',
    imageUrl: '/src/assets/images/room_pastel_nursery_1797268269917.jpg',
    wallHeightCm: 225,
    defaultPos: { x: 54, y: 31 },
    fallbackGradient: 'linear-gradient(160deg, #ebd9cf 0%, #d8c0b4 100%)',
  },
  {
    id: 'boho-lounge',
    label: 'Earthy Boho Lounge',
    subtitle: 'Warm textured limewash wall above a cream sofa',
    imageUrl: '/src/assets/images/room_boho_lounge_1797268269290.jpg',
    wallHeightCm: 245,
    defaultPos: { x: 48, y: 32 },
    fallbackGradient: 'linear-gradient(160deg, #e6dbc9 0%, #c9b99f 100%)',
  },
];

function parseDropCm(dimensions?: string): number {
  const match = /(\d{2,3})\s*cm/i.exec(dimensions || '');
  if (!match) return 68;
  const val = Number(match[1]);
  if (!Number.isFinite(val)) return 68;
  return Math.max(28, Math.min(90, val));
}

export const RoomVisualizerPage: React.FC<RoomVisualizerPageProps> = ({
  products,
  settings,
  onNavigate,
  onAddToCart,
  onTrackProductClick,
}) => {
  const [selectedBackdropId, setSelectedBackdropId] = useState<string>(
    CURATED_BACKDROPS[0].id,
  );
  const [customPhotoUrl, setCustomPhotoUrl] = useState<string | null>(null);
  const [customPhotoName, setCustomPhotoName] = useState<string>('');
  const [selectedProductId, setSelectedProductId] = useState<string>(
    () => products[0]?.id || '',
  );
  const [piecePos, setPiecePos] = useState<{ x: number; y: number }>(
    CURATED_BACKDROPS[0].defaultPos,
  );
  const [scaleMultiplier, setScaleMultiplier] = useState<number>(1);
  const [showRuler, setShowRuler] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<
    'all' | 'dream_catcher' | 'sun_catcher'
  >('all');
  const [isDragging, setIsDragging] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadNote, setDownloadNote] = useState('');
  const [backdropLoadError, setBackdropLoadError] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragOffsetRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!selectedProductId && products[0]) {
      setSelectedProductId(products[0].id);
    }
  }, [products, selectedProductId]);

  useEffect(() => {
    return () => {
      if (customPhotoUrl && customPhotoUrl.startsWith('blob:')) {
        URL.revokeObjectURL(customPhotoUrl);
      }
    };
  }, [customPhotoUrl]);

  const activeBackdrop = useMemo(
    () =>
      CURATED_BACKDROPS.find((b) => b.id === selectedBackdropId) ||
      CURATED_BACKDROPS[0],
    [selectedBackdropId],
  );

  const activeProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) || products[0],
    [products, selectedProductId],
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!q) return true;
      const hay = `${p.name} ${p.colours} ${p.materials} ${p.size}`.toLowerCase();
      return hay.includes(q);
    });
  }, [products, searchQuery, categoryFilter]);

  const dropCm = useMemo(
    () => parseDropCm(activeProduct?.dimensions || activeProduct?.size),
    [activeProduct],
  );

  // Calibrated percentage height of stage based on real piece drop vs calibrated wall height
  const calibratedHeightPct = useMemo(() => {
    const wallCm = customPhotoUrl ? 230 : activeBackdrop.wallHeightCm;
    const rawPct = (dropCm / wallCm) * 100 * scaleMultiplier;
    return Math.max(14, Math.min(72, rawPct));
  }, [dropCm, customPhotoUrl, activeBackdrop.wallHeightCm, scaleMultiplier]);

  const handleSelectBackdrop = (backdrop: RoomBackdrop) => {
    setBackdropLoadError(false);
    setSelectedBackdropId(backdrop.id);
    if (customPhotoUrl) {
      if (customPhotoUrl.startsWith('blob:')) {
        URL.revokeObjectURL(customPhotoUrl);
      }
      setCustomPhotoUrl(null);
      setCustomPhotoName('');
    }
    setPiecePos(backdrop.defaultPos);
    setScaleMultiplier(1);
  };

  const handleUploadPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    if (customPhotoUrl && customPhotoUrl.startsWith('blob:')) {
      URL.revokeObjectURL(customPhotoUrl);
    }
    const nextUrl = URL.createObjectURL(file);
    setBackdropLoadError(false);
    setCustomPhotoUrl(nextUrl);
    setCustomPhotoName(file.name);
    setPiecePos({ x: 50, y: 38 });
    setScaleMultiplier(1);
    e.target.value = '';
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!stageRef.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = stageRef.current.getBoundingClientRect();
    const pointerX = ((e.clientX - rect.left) / rect.width) * 100;
    const pointerY = ((e.clientY - rect.top) / rect.height) * 100;
    dragOffsetRef.current = {
      dx: pointerX - piecePos.x,
      dy: pointerY - piecePos.y,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const pointerX = ((e.clientX - rect.left) / rect.width) * 100;
    const pointerY = ((e.clientY - rect.top) / rect.height) * 100;
    const nextX = Math.max(8, Math.min(92, pointerX - dragOffsetRef.current.dx));
    const nextY = Math.max(10, Math.min(86, pointerY - dragOffsetRef.current.dy));
    setPiecePos({ x: nextX, y: nextY });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const handleResetPlacement = () => {
    setPiecePos(customPhotoUrl ? { x: 50, y: 38 } : activeBackdrop.defaultPos);
    setScaleMultiplier(1);
  };

  const handleDownloadPreview = useCallback(async () => {
    if (!activeProduct) return;
    setDownloading(true);
    setDownloadNote('');
    try {
      const loadImage = (src: string): Promise<HTMLImageElement> =>
        new Promise((resolve, reject) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error(`Could not load ${src}`));
          img.src = src;
        });

      const canvas = document.createElement('canvas');
      const W = 1200;
      const H = 900;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      // Draw room backdrop cover-fit
      const bgSrc = customPhotoUrl || activeBackdrop.imageUrl;
      try {
        const bgImg = await loadImage(bgSrc);
        const bgRatio = bgImg.width / bgImg.height;
        const canvasRatio = W / H;
        let sx = 0;
        let sy = 0;
        let sw = bgImg.width;
        let sh = bgImg.height;
        if (bgRatio > canvasRatio) {
          sw = bgImg.height * canvasRatio;
          sx = (bgImg.width - sw) / 2;
        } else {
          sh = bgImg.width / canvasRatio;
          sy = (bgImg.height - sh) / 2;
        }
        ctx.drawImage(bgImg, sx, sy, sw, sh, 0, 0, W, H);
      } catch {
        const grad = ctx.createLinearGradient(0, 0, W, H);
        grad.addColorStop(0, '#ece3d5');
        grad.addColorStop(1, '#cfc0aa');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }

      // Draw positioned & calibrated product image with soft realistic drop shadow
      const prodImg = await loadImage(activeProduct.imageUrl);
      const drawH = (calibratedHeightPct / 100) * H;
      const aspect = prodImg.width / prodImg.height || 0.75;
      const drawW = drawH * aspect;
      const cx = (piecePos.x / 100) * W;
      const cy = (piecePos.y / 100) * H;
      const x = cx - drawW / 2;
      const y = cy - drawH / 2;

      ctx.save();
      ctx.shadowColor = 'rgba(15, 8, 28, 0.42)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetX = 6;
      ctx.shadowOffsetY = 14;
      const radius = 16;
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + drawW - radius, y);
      ctx.quadraticCurveTo(x + drawW, y, x + drawW, y + radius);
      ctx.lineTo(x + drawW, y + drawH - radius);
      ctx.quadraticCurveTo(x + drawW, y + drawH, x + drawW - radius, y + drawH);
      ctx.lineTo(x + radius, y + drawH);
      ctx.quadraticCurveTo(x, y + drawH, x, y + drawH - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(prodImg, x, y, drawW, drawH);
      ctx.restore();

      // Subtle caption strip along bottom for easy sharing
      const priceLabel = formatProductPrice(activeProduct.price, settings).label;
      ctx.fillStyle = 'rgba(7, 3, 18, 0.78)';
      ctx.fillRect(0, H - 56, W, 56);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 20px "Outfit", sans-serif';
      ctx.fillText(`${activeProduct.name} (${priceLabel} · ~${dropCm}cm drop)`, 28, H - 21);
      ctx.fillStyle = '#7CF2C0';
      ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText("Tam's Dream World · tamsdreamworld.com", W - 28, H - 21);

      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `tams-dream-world-${getProductSlug(activeProduct)}-room-preview.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setDownloadNote('Room preview PNG saved to your device!');
      window.setTimeout(() => setDownloadNote(''), 3200);
    } catch {
      setDownloadNote('Preview ready—try screenshotting if your browser blocked download.');
    } finally {
      setDownloading(false);
    }
  }, [
    activeProduct,
    activeBackdrop.imageUrl,
    customPhotoUrl,
    calibratedHeightPct,
    piecePos.x,
    piecePos.y,
    dropCm,
    settings,
  ]);

  const activeSlug = activeProduct ? getProductSlug(activeProduct) : '';
  const activePrice = activeProduct
    ? formatProductPrice(activeProduct.price, settings).label
    : '';
  const backdropUrl = customPhotoUrl || activeBackdrop.imageUrl;

  return (
    <section
      aria-labelledby="room-visualizer-heading"
      className="relative py-8 sm:py-12 px-3.5 sm:px-6 lg:px-8"
    >
      <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8">
        {/* Top Back & Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('home', { category: 'all', scrollToShop: true })}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-[#00D4FF]/45 hover:border-[#FF2E9A] text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF] hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#00D4FF]" />
            Back to Full Gallery
          </button>

          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs text-[#E9D5FF]/75 font-display uppercase tracking-wider"
          >
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('home');
              }}
              className="hover:text-[#00D4FF]"
            >
              Home
            </a>
            <span aria-hidden="true">/</span>
            <span className="text-[#FFD166] font-bold">Room Wall Visualizer</span>
          </nav>
        </div>

        {/* Header */}
        <header className="space-y-2.5 max-w-3xl">
          <p className="text-xs font-display font-extrabold uppercase tracking-[0.2em] text-[#00FF9D]">
            Interactive Scale Preview · Calibrated 32cm–80cm Drops
          </p>
          <h1
            id="room-visualizer-heading"
            className="font-display font-black uppercase text-2xl sm:text-4xl lg:text-5xl heading-cosmic leading-tight"
          >
            ROOM WALL &amp; WINDOW VISUALIZER
          </h1>
          <p className="text-sm sm:text-base text-[#E9D5FF] leading-relaxed">
            Try any of Tamra&apos;s {products.length} handmade dream catchers or crystal sun catchers
            inside 4 sunlit Australian rooms—or upload a photo of your own wall or window, drag to
            hang, and download your room preview.
          </p>
        </header>

        {/* Main 2-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Interactive Canvas Stage & Controls (8 cols) */}
          <div className="lg:col-span-8 space-y-4">
            {/* Room Backdrop Selector Strip */}
            <div className="flex flex-wrap items-center gap-2">
              {CURATED_BACKDROPS.map((room) => {
                const isActive = !customPhotoUrl && selectedBackdropId === room.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => handleSelectBackdrop(room)}
                    className={`min-h-[40px] px-3.5 py-2 rounded-full text-xs font-display font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#00D4FF] text-[#070312] shadow-[0_0_16px_rgba(0,212,255,0.5)]'
                        : 'bg-white/5 border border-white/15 text-[#E9D5FF] hover:border-[#00D4FF]/60 hover:text-white'
                    }`}
                  >
                    {room.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`min-h-[40px] px-3.5 py-2 rounded-full text-xs font-display font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  customPhotoUrl
                    ? 'bg-[#FF2E9A] text-white shadow-[0_0_16px_rgba(255,46,154,0.5)]'
                    : 'bg-[#FF2E9A]/15 border border-[#FF2E9A]/60 text-[#FF6FB5] hover:bg-[#FF2E9A]/25 hover:text-white'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                {customPhotoUrl ? 'Change My Wall Photo' : 'Upload Your Wall'}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadPhoto}
                className="hidden"
                aria-label="Upload a photo of your own wall or window"
              />
            </div>

            {/* Interactive Room Stage */}
            <div className="cosmic-panel p-2.5 sm:p-3.5 border-[#00D4FF]/45">
              <div
                ref={stageRef}
                className="relative w-full aspect-[4/3] rounded-[18px] overflow-hidden select-none bg-[#120729]"
                style={{ backgroundImage: activeBackdrop.fallbackGradient }}
              >
                {!backdropLoadError && (
                  <img
                    src={backdropUrl}
                    alt={
                      customPhotoUrl
                        ? `Uploaded room wall preview (${customPhotoName})`
                        : activeBackdrop.label
                    }
                    referrerPolicy="no-referrer"
                    onError={() => setBackdropLoadError(true)}
                    className="w-full h-full object-cover pointer-events-none"
                  />
                )}

                {/* Subtle top-left helper bar */}
                <div className="absolute top-3 left-3 z-10 px-3 py-1.5 rounded-lg bg-[#070312]/78 backdrop-blur-sm border border-white/15 text-[11px] font-medium text-white flex items-center gap-2 pointer-events-none">
                  <Move className="w-3.5 h-3.5 text-[#00D4FF]" />
                  <span>Drag piece anywhere on wall</span>
                </div>

                {/* Draggable Handmade Piece */}
                {activeProduct && (
                  <div
                    role="slider"
                    tabIndex={0}
                    aria-label={`Position ${activeProduct.name} on room wall`}
                    aria-valuenow={Math.round(piecePos.x)}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    style={{
                      left: `${piecePos.x}%`,
                      top: `${piecePos.y}%`,
                      height: `${calibratedHeightPct}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                    className={`absolute z-20 touch-none group cursor-grab active:cursor-grabbing transition-shadow ${
                      isDragging ? 'ring-2 ring-[#00D4FF] rounded-2xl' : ''
                    }`}
                  >
                    {/* Hanging string indicator */}
                    <div
                      aria-hidden="true"
                      className="mx-auto w-[1.5px] h-5 -mt-5 bg-white/75 shadow-sm"
                    />
                    <img
                      src={activeProduct.imageUrl}
                      alt={activeProduct.imageAltText || activeProduct.name}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="h-full w-auto max-w-none rounded-xl object-contain shadow-[0_14px_28px_rgba(7,3,18,0.52)] border border-white/25"
                    />

                    {/* Calibrated real-drop ruler badge */}
                    {showRuler && (
                      <div className="absolute -right-2 top-1/2 -translate-y-1/2 translate-x-full pl-2 pointer-events-none hidden sm:flex items-center gap-1.5">
                        <div className="w-2 h-16 border-y border-r border-white/85 rounded-r-sm" />
                        <span className="px-2 py-0.5 rounded bg-[#070312]/82 text-[#7CF2C0] text-[11px] font-mono tabular-nums whitespace-nowrap border border-white/15">
                          ~{Math.round(dropCm * scaleMultiplier)}cm drop
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Scale & Placement Controls Bar */}
              <div className="mt-3.5 px-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-1 max-w-md">
                  <ZoomIn className="w-4 h-4 text-[#00D4FF] shrink-0" />
                  <label
                    htmlFor="visualizer-scale"
                    className="text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF] whitespace-nowrap"
                  >
                    Scale ({Math.round(scaleMultiplier * 100)}%)
                  </label>
                  <input
                    id="visualizer-scale"
                    type="range"
                    min={0.6}
                    max={1.45}
                    step={0.05}
                    value={scaleMultiplier}
                    onChange={(e) => setScaleMultiplier(Number(e.target.value))}
                    className="flex-1 accent-[#FF2E9A] cursor-pointer"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowRuler((v) => !v)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-full text-xs font-display font-bold uppercase tracking-wider inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                      showRuler
                        ? 'bg-[#00FF9D]/15 border-[#00FF9D]/60 text-[#7CF2C0]'
                        : 'bg-white/5 border-white/15 text-[#E9D5FF]/80 hover:text-white'
                    }`}
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    Drop Ruler
                  </button>
                  <button
                    type="button"
                    onClick={handleResetPlacement}
                    className="min-h-[38px] px-3 py-1.5 rounded-full bg-white/5 border border-white/15 hover:border-[#00D4FF]/60 text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF] hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    True Scale
                  </button>
                </div>
              </div>
            </div>

            {/* Active Piece Details & Primary Actions */}
            {activeProduct && (
              <div className="cosmic-card p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-[#FF2E9A]/45">
                <div className="space-y-1 min-w-0">
                  <p className="text-xs text-[#7CF2C0] font-medium">
                    {categoryLabel(activeProduct.category)} · {activeProduct.dimensions || activeProduct.size}
                  </p>
                  <h2 className="font-display font-black text-lg sm:text-xl text-white truncate">
                    {activeProduct.name}
                  </h2>
                  <p className="text-sm text-[#FFD166] font-display font-black tabular-nums">
                    {activePrice} AUD
                    <span className="text-xs font-normal text-[#E9D5FF]/75 ml-2">
                      · {activeProduct.colours}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleDownloadPreview()}
                    disabled={downloading}
                    className="btn-neon-blue !min-h-[42px] !py-2 !px-4 text-xs disabled:opacity-60"
                  >
                    <Download className="w-4 h-4" />
                    {downloading ? 'Saving...' : 'Download Room Preview'}
                  </button>

                  <a
                    href={`/product/${activeSlug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onTrackProductClick?.(activeProduct, 'view');
                      onNavigate('product', { productSlug: activeSlug });
                    }}
                    className="btn-neon-primary !min-h-[42px] !py-2 !px-4 text-xs"
                  >
                    <ExternalLink className="w-4 h-4" />
                    View / Buy This Piece
                  </a>

                  <button
                    type="button"
                    onClick={() => onAddToCart(activeProduct, 1)}
                    className="btn-neon-green !min-h-[42px] !py-2 !px-4 text-xs"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    Add to Cart
                  </button>
                </div>
              </div>
            )}

            {downloadNote && (
              <p role="status" className="text-xs font-semibold text-[#00FF9D] px-1">
                {downloadNote}
              </p>
            )}
          </div>

          {/* Right: 48-Piece Catalog Picker (4 cols) */}
          <aside className="lg:col-span-4 cosmic-panel p-4 sm:p-5 space-y-4 border-[#7B2FFF]/45">
            <div className="space-y-1">
              <h2 className="font-display font-extrabold uppercase text-sm sm:text-base tracking-wider text-[#00D4FF] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#FF2E9A]" />
                Choose From {products.length} Handmade Pieces
              </h2>
              <p className="text-xs text-[#E9D5FF]/75">
                Tap any piece to swap it onto the wall at calibrated drop scale.
              </p>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#00D4FF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search pink, moon, sage, crystal..."
                aria-label="Filter pieces in Room Visualizer"
                className="cosmic-input !pl-10 !py-2.5 !text-sm"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'All (48)' },
                  { id: 'dream_catcher', label: 'Dream Catchers' },
                  { id: 'sun_catcher', label: 'Sun Catchers' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`flex-1 min-h-[36px] px-2.5 py-1.5 rounded-xl text-[11px] font-display font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                    categoryFilter === tab.id
                      ? 'bg-[#FF2E9A] text-white'
                      : 'bg-white/5 text-[#E9D5FF]/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5 max-h-[540px] overflow-y-auto pr-1">
              {filteredProducts.map((product) => {
                const isSelected = activeProduct?.id === product.id;
                const priceText = formatProductPrice(product.price, settings).label;
                const cm = parseDropCm(product.dimensions || product.size);
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => {
                      setSelectedProductId(product.id);
                      setScaleMultiplier(1);
                    }}
                    className={`rounded-2xl overflow-hidden text-left border transition-all cursor-pointer flex flex-col bg-[#0B0420] ${
                      isSelected
                        ? 'border-[#00FF9D] ring-2 ring-[#00FF9D]/40'
                        : 'border-white/12 hover:border-[#00D4FF]/60'
                    }`}
                  >
                    <div className="aspect-[3/4] w-full overflow-hidden bg-[#070312]">
                      <img
                        src={product.imageUrl}
                        alt={product.imageAltText || product.name}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-2 space-y-0.5">
                      <p className="font-display font-bold text-xs text-white line-clamp-2 leading-tight">
                        {product.name}
                      </p>
                      <p className="text-[11px] text-[#FFD166] font-bold tabular-nums">
                        {priceText} · {cm}cm
                      </p>
                    </div>
                  </button>
                );
              })}

              {filteredProducts.length === 0 && (
                <div className="col-span-2 py-8 text-center text-xs text-[#E9D5FF]/70">
                  No pieces match &ldquo;{searchQuery}&rdquo;. Try another colour or motif.
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
};
