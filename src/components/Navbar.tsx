import React, { useEffect, useState } from 'react';
import {
  Search,
  Heart,
  ShoppingCart,
  Menu,
  X,
  Lock,
  Home,
  Sun,
  Moon,
  Wand2,
  UserRound,
  MessageSquareHeart,
  Sparkles,
  ChevronRight,
  ChevronDown,
  Gem,
  Frame,
  BookOpen,
  Gift,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { PERTH_TRUST_BANNER } from '../data/defaults';
import type { PageView, ShopCategoryFilter } from '../types';

interface NavbarProps {
  announcementText: string;
  logoUrl?: string;
  activePage: PageView;
  selectedCategory: ShopCategoryFilter;
  cartCount: number;
  wishlistCount: number;
  unreadAdminCount: number;
  onNavigate: (
    page: PageView,
    opts?: { category?: ShopCategoryFilter; scrollToShop?: boolean },
  ) => void;
  onOpenSearch: () => void;
  onOpenWishlist: () => void;
  onOpenCart: () => void;
  onOpenContactModal: (tab?: 'contact' | 'custom') => void;
  onOpenAdmin: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  announcementText,
  logoUrl,
  activePage,
  selectedCategory,
  cartCount,
  wishlistCount,
  unreadAdminCount,
  onNavigate,
  onOpenSearch,
  onOpenWishlist,
  onOpenCart,
  onOpenContactModal,
  onOpenAdmin,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  const go = (
    page: PageView,
    opts?: { category?: ShopCategoryFilter; scrollToShop?: boolean },
  ) => {
    setDrawerOpen(false);
    setExploreOpen(false);
    onNavigate(page, opts);
  };

  const isExploreActive =
    activePage === 'visualizer' ||
    activePage === 'meanings' ||
    activePage === 'hint' ||
    activePage === 'guides' ||
    activePage === 'guide_article';

  return (
    <>
      <header className="sticky top-0 z-40">
        {/* 1. Slim Dismissible Announcement Bar */}
        {!bannerDismissed && (
          <div className="relative bg-neon-tri text-[#070312] font-display font-black text-[10px] sm:text-xs tracking-[0.12em] uppercase text-center py-1 px-9 shadow-[0_2px_14px_rgba(255,46,154,0.35)]">
            <span className="block truncate">
              {announcementText || PERTH_TRUST_BANNER}
            </span>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss announcement"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-[#070312]/80 hover:bg-black/15 hover:text-[#070312] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 2. Sticky Responsive 3-Zone Navigation Bar */}
        <nav
          aria-label="Primary navigation"
          className="bg-[#070312]/94 backdrop-blur-xl border-b border-[#FF2E9A]/35 shadow-[0_6px_26px_rgba(0,0,0,0.65)]"
        >
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-[70px] flex items-center justify-between gap-2 sm:gap-4">
            {/* Zone 1: Brand Logo Top Left */}
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                go('home', { category: 'all' });
              }}
              className="flex items-center gap-2 sm:gap-3 group min-w-0 shrink"
            >
              <BrandLogo
                logoUrl={logoUrl}
                size="nav"
                className="!w-10 !h-10 sm:!w-12 sm:!h-12"
              />
              <span className="font-display font-black uppercase tracking-wider text-xs sm:text-base heading-cosmic whitespace-nowrap truncate">
                Tam&apos;s Dream World
              </span>
            </a>

            {/* Zone 2: Clean Single-Line Desktop Navigation Links */}
            <div className="hidden lg:flex items-center gap-5 xl:gap-7 text-xs xl:text-sm font-display font-bold uppercase tracking-wider">
              <button
                type="button"
                onClick={() => go('home', { category: 'all', scrollToShop: true })}
                className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors cursor-pointer ${
                  activePage === 'home' && selectedCategory === 'all'
                    ? 'text-[#00D4FF] border-[#00D4FF]'
                    : 'text-[#E9D5FF] border-transparent hover:text-[#00D4FF]'
                }`}
              >
                All Products
              </button>
              <button
                type="button"
                onClick={() =>
                  go('home', { category: 'dream_catcher', scrollToShop: true })
                }
                className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors cursor-pointer ${
                  activePage === 'home' && selectedCategory === 'dream_catcher'
                    ? 'text-[#00FF9D] border-[#00FF9D]'
                    : 'text-[#E9D5FF] border-transparent hover:text-[#00FF9D]'
                }`}
              >
                Dream Catchers
              </button>
              <button
                type="button"
                onClick={() =>
                  go('home', { category: 'sun_catcher', scrollToShop: true })
                }
                className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors cursor-pointer ${
                  activePage === 'home' && selectedCategory === 'sun_catcher'
                    ? 'text-[#FF6FB5] border-[#FF6FB5]'
                    : 'text-[#E9D5FF] border-transparent hover:text-[#FF6FB5]'
                }`}
              >
                Sun Catchers
              </button>
              <button
                type="button"
                onClick={() => go('custom')}
                className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors cursor-pointer ${
                  activePage === 'custom'
                    ? 'text-[#FF2E9A] border-[#FF2E9A]'
                    : 'text-[#E9D5FF] border-transparent hover:text-[#FF2E9A]'
                }`}
              >
                Custom Orders
              </button>
              <button
                type="button"
                onClick={() => go('about')}
                className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors cursor-pointer ${
                  activePage === 'about'
                    ? 'text-[#FFD166] border-[#FFD166]'
                    : 'text-[#E9D5FF] border-transparent hover:text-[#FFD166]'
                }`}
              >
                About Tamra
              </button>

              {/* Clean Explore Dropdown for Interactive Tools & Guides */}
              <div
                className="relative"
                onMouseLeave={() => setExploreOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => setExploreOpen((v) => !v)}
                  onMouseEnter={() => setExploreOpen(true)}
                  aria-expanded={exploreOpen}
                  aria-haspopup="menu"
                  className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 inline-flex items-center gap-1 transition-colors cursor-pointer ${
                    isExploreActive
                      ? 'text-[#7CF2C0] border-[#7CF2C0]'
                      : 'text-[#E9D5FF] border-transparent hover:text-[#7CF2C0]'
                  }`}
                >
                  <span>Explore</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      exploreOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {exploreOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-full pt-2 w-64 z-50"
                  >
                    <div className="rounded-2xl bg-[#0C0524]/98 backdrop-blur-xl border border-[#00D4FF]/45 shadow-[0_18px_40px_rgba(0,0,0,0.75)] p-2 space-y-1 normal-case tracking-normal">
                      <a
                        href="/visualizer"
                        role="menuitem"
                        onClick={(e) => {
                          e.preventDefault();
                          go('visualizer');
                        }}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/10 text-left transition-colors"
                      >
                        <Frame className="w-4 h-4 text-[#00D4FF] shrink-0" />
                        <div>
                          <span className="block font-display font-bold text-xs uppercase tracking-wider text-white">
                            Room Visualizer
                          </span>
                          <span className="block text-[11px] text-[#E9D5FF]/70">
                            Preview pieces on your wall
                          </span>
                        </div>
                      </a>
                      <a
                        href="/meanings"
                        role="menuitem"
                        onClick={(e) => {
                          e.preventDefault();
                          go('meanings');
                        }}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/10 text-left transition-colors"
                      >
                        <Gem className="w-4 h-4 text-[#C084FC] shrink-0" />
                        <div>
                          <span className="block font-display font-bold text-xs uppercase tracking-wider text-white">
                            Crystal Meanings
                          </span>
                          <span className="block text-[11px] text-[#E9D5FF]/70">
                            Stones, colours &amp; motifs
                          </span>
                        </div>
                      </a>
                      <a
                        href="/hint"
                        role="menuitem"
                        onClick={(e) => {
                          e.preventDefault();
                          go('hint');
                        }}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/10 text-left transition-colors"
                      >
                        <Gift className="w-4 h-4 text-[#FF6FB5] shrink-0" />
                        <div>
                          <span className="block font-display font-bold text-xs uppercase tracking-wider text-white">
                            Gift Hint &amp; Builder
                          </span>
                          <span className="block text-[11px] text-[#E9D5FF]/70">
                            Share a hint or design custom
                          </span>
                        </div>
                      </a>
                      <a
                        href="/guides"
                        role="menuitem"
                        onClick={(e) => {
                          e.preventDefault();
                          go('guides');
                        }}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/10 text-left transition-colors"
                      >
                        <BookOpen className="w-4 h-4 text-[#00FF9D] shrink-0" />
                        <div>
                          <span className="block font-display font-bold text-xs uppercase tracking-wider text-white">
                            Decor Guides
                          </span>
                          <span className="block text-[11px] text-[#E9D5FF]/70">
                            Perth sizing, gifting &amp; sun tips
                          </span>
                        </div>
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Zone 3: Utility Icons + Live Shopping Cart Badge + Hamburger Drawer */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenSearch}
                aria-label="Search products"
                title="Search products"
                className="icon-btn-neon !w-10 !h-10 sm:!w-11 sm:!h-11"
              >
                <Search className="w-4 h-4 sm:w-5 sm:h-5 text-[#00D4FF]" />
              </button>

              <button
                type="button"
                onClick={onOpenWishlist}
                aria-label="View saved favourites"
                title="Saved favourites"
                className="icon-btn-neon !w-10 !h-10 sm:!w-11 sm:!h-11"
              >
                <Heart className="w-4 h-4 sm:w-5 sm:h-5 text-[#FF6FB5]" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[19px] h-[19px] px-1 rounded-full bg-[#FF2E9A] text-white text-[10px] font-black tabular-nums flex items-center justify-center shadow-[0_0_12px_rgba(255,46,154,0.85)]">
                    {wishlistCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={onOpenCart}
                aria-label={`Open shopping cart${cartCount > 0 ? ` (${cartCount} items)` : ''}`}
                title="Shopping Cart"
                className="icon-btn-neon !w-10 !h-10 sm:!w-11 sm:!h-11"
              >
                <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5 text-[#00FF9D]" />
                {cartCount > 0 && (
                  <span
                    aria-live="polite"
                    className="absolute -top-1 -right-1 min-w-[19px] h-[19px] px-1 rounded-full bg-[#00FF9D] text-[#070312] text-[10px] font-black tabular-nums flex items-center justify-center shadow-[0_0_12px_rgba(0,255,157,0.9)]"
                  >
                    {cartCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={onOpenAdmin}
                aria-label="Tam's Admin Panel"
                title="Tam's Admin Panel"
                className="icon-btn-neon hidden md:inline-flex border-[#FFD166]/55"
              >
                <Lock className="w-4 h-4 text-[#FFD166]" />
                {unreadAdminCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[19px] h-[19px] px-1 rounded-full bg-[#FF2E9A] text-white text-[10px] font-black tabular-nums flex items-center justify-center shadow-[0_0_14px_rgba(255,46,154,0.9)]">
                    {unreadAdminCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={drawerOpen}
                aria-controls="slideout-nav-drawer"
                title="Open Menu"
                className="inline-flex items-center justify-center gap-1.5 h-10 sm:h-11 px-2.5 sm:px-3.5 rounded-full bg-[#140A30]/90 border-[1.5px] border-[#FF2E9A]/75 hover:border-[#00D4FF] text-white font-display font-extrabold uppercase text-xs tracking-wider shadow-[0_0_14px_rgba(255,46,154,0.3)] hover:shadow-[0_0_20px_rgba(0,212,255,0.45)] transition-all cursor-pointer"
              >
                <Menu className="w-5 h-5 text-white shrink-0" />
                <span className="hidden sm:inline">Menu</span>
              </button>
            </div>
          </div>
        </nav>
      </header>

      {/* Slide-Out Mobile & Quick Navigation Drawer */}
      <div
        id="slideout-nav-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Site navigation menu"
        className={`fixed inset-0 z-50 transition-opacity duration-200 ${
          drawerOpen
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
      >
        <div
          className="absolute inset-0 bg-[#04010C]/82 backdrop-blur-sm"
          onClick={() => setDrawerOpen(false)}
        />

        <aside
          className={`absolute top-0 right-0 h-full w-[min(90vw,380px)] bg-[#09031A] border-l border-[#00D4FF]/45 shadow-[-16px_0_50px_rgba(0,0,0,0.75)] flex flex-col transition-transform duration-200 ease-out ${
            drawerOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <BrandLogo logoUrl={logoUrl} size="nav" className="!w-11 !h-11" />
              <div className="min-w-0">
                <p className="font-display font-black uppercase text-sm sm:text-base heading-cosmic truncate">
                  Tam&apos;s Dream World
                </p>
                <p className="text-[11px] uppercase tracking-widest text-[#7CF2C0] font-semibold">
                  Handmade in Perth, WA
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation menu"
              className="icon-btn-neon !w-10 !h-10 shrink-0"
            >
              <X className="w-5 h-5 text-[#FF6FB5]" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-6">
            {/* Shop Categories */}
            <div className="space-y-2">
              <p className="px-2 text-[11px] font-display font-extrabold uppercase tracking-[0.18em] text-[#00D4FF]">
                Shop Collection
              </p>

              <button
                type="button"
                onClick={() => go('home', { category: 'all', scrollToShop: true })}
                className={`w-full min-h-[48px] flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  activePage === 'home' && selectedCategory === 'all'
                    ? 'bg-[#00D4FF]/20 border-[#00D4FF] text-white'
                    : 'bg-white/5 border-white/10 text-[#E9D5FF] hover:border-[#00D4FF]/60 hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Home className="w-4 h-4 text-[#00D4FF]" />
                  <span className="font-display font-bold uppercase text-sm tracking-wide">
                    All Products
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 opacity-70" />
              </button>

              <button
                type="button"
                onClick={() =>
                  go('home', { category: 'dream_catcher', scrollToShop: true })
                }
                className={`w-full min-h-[48px] flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  activePage === 'home' && selectedCategory === 'dream_catcher'
                    ? 'bg-[#00FF9D]/20 border-[#00FF9D] text-white'
                    : 'bg-white/5 border-white/10 text-[#E9D5FF] hover:border-[#00FF9D]/60 hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Moon className="w-4 h-4 text-[#00FF9D]" />
                  <span className="font-display font-bold uppercase text-sm tracking-wide">
                    Dream Catchers
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 opacity-70" />
              </button>

              <button
                type="button"
                onClick={() =>
                  go('home', { category: 'sun_catcher', scrollToShop: true })
                }
                className={`w-full min-h-[48px] flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  activePage === 'home' && selectedCategory === 'sun_catcher'
                    ? 'bg-[#FF6FB5]/20 border-[#FF6FB5] text-white'
                    : 'bg-white/5 border-white/10 text-[#E9D5FF] hover:border-[#FF6FB5]/60 hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Sun className="w-4 h-4 text-[#FF6FB5]" />
                  <span className="font-display font-bold uppercase text-sm tracking-wide">
                    Sun Catchers
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 opacity-70" />
              </button>

              <button
                type="button"
                onClick={() =>
                  go('home', { category: 'crystal_gem', scrollToShop: true })
                }
                className={`w-full min-h-[48px] flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  activePage === 'home' && selectedCategory === 'crystal_gem'
                    ? 'bg-[#A855F7]/25 border-[#A855F7] text-white'
                    : 'bg-white/5 border-white/10 text-[#E9D5FF] hover:border-[#A855F7]/60 hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Gem className="w-4 h-4 text-[#C084FC]" />
                  <span className="font-display font-bold uppercase text-sm tracking-wide">
                    Crystal &amp; Gem Pieces
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 opacity-70" />
              </button>
            </div>

            {/* Custom Orders, About & Message Tamra */}
            <div className="space-y-2.5">
              <p className="px-2 text-[11px] font-display font-extrabold uppercase tracking-[0.18em] text-[#FFD166]">
                Studio &amp; Custom
              </p>

              <button
                type="button"
                onClick={() => go('custom')}
                className={`w-full min-h-[50px] flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  activePage === 'custom'
                    ? 'bg-[#FF2E9A]/25 border-[#FF2E9A] text-white'
                    : 'bg-white/5 border-white/10 text-[#FF6FB5] hover:border-[#FF2E9A]/70 hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Wand2 className="w-5 h-5 shrink-0" />
                  <span className="font-display font-extrabold uppercase text-sm tracking-wide">
                    Custom Orders
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 shrink-0 opacity-75" />
              </button>

              <button
                type="button"
                onClick={() => go('about')}
                className={`w-full min-h-[50px] flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  activePage === 'about'
                    ? 'bg-[#FFD166]/20 border-[#FFD166] text-white'
                    : 'bg-white/5 border-white/10 text-[#FFD166] hover:border-[#FFD166]/70 hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <UserRound className="w-5 h-5 shrink-0" />
                  <span className="font-display font-extrabold uppercase text-sm tracking-wide">
                    About Tamra
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 shrink-0 opacity-75" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onOpenContactModal('contact');
                }}
                className="w-full min-h-[50px] flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border bg-white/5 border-white/10 text-[#7CF2C0] hover:border-[#00FF9D]/70 hover:bg-white/10 text-left transition-all cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <MessageSquareHeart className="w-5 h-5 shrink-0" />
                  <span className="font-display font-extrabold uppercase text-sm tracking-wide">
                    Message &amp; Custom Inquiry
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 shrink-0 opacity-75" />
              </button>
            </div>

            {/* Interactive Tools & Perth Decor Guides */}
            <div className="space-y-2">
              <p className="px-2 text-[11px] font-display font-extrabold uppercase tracking-[0.18em] text-[#7CF2C0]">
                Interactive Tools &amp; Guides
              </p>

              <a
                href="/visualizer"
                onClick={(e) => {
                  e.preventDefault();
                  go('visualizer');
                }}
                className={`w-full min-h-[48px] flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border text-left transition-all ${
                  activePage === 'visualizer'
                    ? 'bg-[#00D4FF]/20 border-[#00D4FF] text-white'
                    : 'bg-white/5 border-white/10 text-[#E9D5FF] hover:border-[#00D4FF]/60 hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Frame className="w-4 h-4 text-[#00D4FF]" />
                  <span className="font-display font-bold uppercase text-sm tracking-wide">
                    Room Visualizer
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 opacity-70" />
              </a>

              <a
                href="/meanings"
                onClick={(e) => {
                  e.preventDefault();
                  go('meanings');
                }}
                className={`w-full min-h-[48px] flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border text-left transition-all ${
                  activePage === 'meanings'
                    ? 'bg-[#A855F7]/25 border-[#C084FC] text-white'
                    : 'bg-white/5 border-white/10 text-[#E9D5FF] hover:border-[#C084FC]/60 hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Gem className="w-4 h-4 text-[#C084FC]" />
                  <span className="font-display font-bold uppercase text-sm tracking-wide">
                    Crystal &amp; Colour Meanings
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 opacity-70" />
              </a>

              <a
                href="/hint"
                onClick={(e) => {
                  e.preventDefault();
                  go('hint');
                }}
                className={`w-full min-h-[48px] flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border text-left transition-all ${
                  activePage === 'hint'
                    ? 'bg-[#FF2E9A]/20 border-[#FF2E9A] text-white'
                    : 'bg-white/5 border-white/10 text-[#E9D5FF] hover:border-[#FF6FB5]/60 hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Gift className="w-4 h-4 text-[#FF6FB5]" />
                  <span className="font-display font-bold uppercase text-sm tracking-wide">
                    Drop a Gift Hint
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 opacity-70" />
              </a>

              <a
                href="/guides"
                onClick={(e) => {
                  e.preventDefault();
                  go('guides');
                }}
                className={`w-full min-h-[48px] flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border text-left transition-all ${
                  activePage === 'guides' || activePage === 'guide_article'
                    ? 'bg-[#00FF9D]/20 border-[#00FF9D] text-white'
                    : 'bg-white/5 border-white/10 text-[#E9D5FF] hover:border-[#00FF9D]/60 hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-3">
                  <BookOpen className="w-4 h-4 text-[#00FF9D]" />
                  <span className="font-display font-bold uppercase text-sm tracking-wide">
                    Perth Decor Guides
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 opacity-70" />
              </a>
            </div>

            {/* Quick Shopping Actions */}
            <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onOpenWishlist();
                }}
                className="min-h-[46px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl bg-white/5 border border-[#FF6FB5]/40 text-xs font-display font-bold uppercase text-[#FF6FB5] hover:bg-[#FF2E9A]/15 cursor-pointer"
              >
                <Heart className="w-4 h-4" />
                Saved ({wishlistCount})
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onOpenCart();
                }}
                className="min-h-[46px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl bg-white/5 border border-[#00FF9D]/40 text-xs font-display font-bold uppercase text-[#00FF9D] hover:bg-[#00FF9D]/15 cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                Cart ({cartCount})
              </button>
            </div>
          </div>

          <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-white/10 bg-[#070312]">
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                onOpenAdmin();
              }}
              className="w-full min-h-[48px] py-3 px-4 rounded-2xl border border-[#FFD166]/45 bg-[#FFD166]/10 hover:bg-[#FFD166]/20 text-[#FFD166] font-display font-bold uppercase tracking-wider text-xs flex items-center justify-between cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-2">
                <Lock className="w-4 h-4" />
                Tam&apos;s Admin Panel
              </span>
              {unreadAdminCount > 0 ? (
                <span className="px-2.5 py-0.5 rounded-full bg-[#FF2E9A] text-white text-[11px] font-black tabular-nums">
                  {unreadAdminCount} New
                </span>
              ) : (
                <Sparkles className="w-4 h-4 opacity-75" />
              )}
            </button>
          </div>
        </aside>
      </div>
    </>
  );
};
