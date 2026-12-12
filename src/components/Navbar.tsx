import React, { useEffect, useState } from 'react';
import {
  Search,
  Heart,
  ShoppingBag,
  Menu,
  X,
  Lock,
  Home,
  Sun,
  Moon,
  Wand2,
  UserRound,
  Mail,
  Sparkles,
  ChevronRight,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import type { PageView, ProductCategory } from '../types';

interface NavbarProps {
  announcementText: string;
  logoUrl?: string;
  activePage: PageView;
  selectedCategory: 'all' | ProductCategory;
  cartCount: number;
  wishlistCount: number;
  unreadAdminCount: number;
  onNavigate: (page: PageView, opts?: { category?: 'all' | ProductCategory; scrollToShop?: boolean }) => void;
  onOpenSearch: () => void;
  onOpenWishlist: () => void;
  onOpenCart: () => void;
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
  onOpenAdmin,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Close slide-out drawer on Escape key and lock background scroll while open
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
    opts?: { category?: 'all' | ProductCategory; scrollToShop?: boolean },
  ) => {
    setDrawerOpen(false);
    onNavigate(page, opts);
  };

  return (
    <>
      <header className="sticky top-0 z-40">
        {/* 1. Slim Announcement Bar */}
        <div className="bg-neon-tri text-[#070312] font-display font-black text-[11px] sm:text-xs tracking-[0.18em] uppercase text-center py-1.5 px-4 shadow-[0_2px_18px_rgba(255,46,154,0.4)]">
          {announcementText || "✦ ENTER TAM'S DREAM WORLD ✦"}
        </div>

        {/* 2. Sticky Navbar */}
        <nav
          aria-label="Primary navigation"
          className="bg-[#070312]/92 backdrop-blur-xl border-b border-[#FF2E9A]/35 shadow-[0_6px_28px_rgba(0,0,0,0.65)]"
        >
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4">
            {/* Brand Logo Top Left */}
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                go('home', { category: 'all' });
              }}
              className="flex items-center gap-2.5 sm:gap-3 group shrink-0"
            >
              <BrandLogo logoUrl={logoUrl} size="nav" />
              <span className="font-display font-black uppercase tracking-wider text-sm sm:text-base heading-cosmic whitespace-nowrap">
                Tam&apos;s Dream World
              </span>
            </a>

            {/* Clean Single-Line Desktop Navigation Links */}
            <div className="hidden lg:flex items-center gap-6 text-sm font-display font-bold uppercase tracking-wider">
              <button
                type="button"
                onClick={() => go('home', { category: 'all' })}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  activePage === 'home' && selectedCategory === 'all'
                    ? 'text-[#00D4FF] border-[#00D4FF]'
                    : 'text-[#E9D5FF] border-transparent hover:text-[#00D4FF]'
                }`}
              >
                Shop
              </button>
              <button
                type="button"
                onClick={() => go('home', { category: 'dream_catcher', scrollToShop: true })}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  activePage === 'home' && selectedCategory === 'dream_catcher'
                    ? 'text-[#00FF9D] border-[#00FF9D]'
                    : 'text-[#E9D5FF] border-transparent hover:text-[#00FF9D]'
                }`}
              >
                Dream Catchers
              </button>
              <button
                type="button"
                onClick={() => go('home', { category: 'sun_catcher', scrollToShop: true })}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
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
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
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
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  activePage === 'about'
                    ? 'text-[#FFD166] border-[#FFD166]'
                    : 'text-[#E9D5FF] border-transparent hover:text-[#FFD166]'
                }`}
              >
                About Tamra
              </button>
              <button
                type="button"
                onClick={() => go('contact')}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  activePage === 'contact'
                    ? 'text-[#7CF2C0] border-[#7CF2C0]'
                    : 'text-[#E9D5FF] border-transparent hover:text-[#7CF2C0]'
                }`}
              >
                Email Tam
              </button>
            </div>

            {/* Right Utility Icons + Always-Available Hamburger Slide-Out Menu */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onOpenSearch}
                aria-label="Search products"
                className="icon-btn-neon"
              >
                <Search className="w-4 h-4 sm:w-5 sm:h-5 text-[#00D4FF]" />
              </button>

              <button
                type="button"
                onClick={onOpenWishlist}
                aria-label="View saved favourites"
                className="icon-btn-neon"
              >
                <Heart className="w-4 h-4 sm:w-5 sm:h-5 text-[#FF6FB5]" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#FF2E9A] text-white text-[11px] font-black flex items-center justify-center shadow-[0_0_12px_rgba(255,46,154,0.85)]">
                    {wishlistCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={onOpenCart}
                aria-label="Open shopping cart"
                className="icon-btn-neon"
              >
                <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5 text-[#00FF9D]" />
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#00FF9D] text-[#070312] text-[11px] font-black flex items-center justify-center shadow-[0_0_12px_rgba(0,255,157,0.9)]">
                    {cartCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={onOpenAdmin}
                aria-label="Tam's Admin Panel"
                title="Tam's Admin Panel"
                className="icon-btn-neon hidden sm:inline-flex border-[#FFD166]/55"
              >
                <Lock className="w-4 h-4 text-[#FFD166]" />
                {unreadAdminCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#FF2E9A] text-white text-[11px] font-black flex items-center justify-center shadow-[0_0_14px_rgba(255,46,154,0.9)]">
                    {unreadAdminCount}
                  </span>
                )}
              </button>

              {/* Hamburger Slide-Out Menu Button (Always Accessible on Mobile & Desktop) */}
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open menu"
                aria-expanded={drawerOpen}
                aria-controls="slideout-nav-drawer"
                className="icon-btn-neon border-[#FF2E9A]/70"
              >
                <Menu className="w-5 h-5 text-white" />
              </button>
            </div>
          </div>
        </nav>
      </header>

      {/* Slide-Out Hamburger Drawer (Full-Height Side Panel) */}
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
        {/* Dark Backdrop */}
        <div
          className="absolute inset-0 bg-[#04010C]/80 backdrop-blur-sm"
          onClick={() => setDrawerOpen(false)}
        />

        {/* Slide-Out Panel */}
        <aside
          className={`absolute top-0 right-0 h-full w-full max-w-sm bg-[#09031A] border-l border-[#00D4FF]/45 shadow-[-16px_0_50px_rgba(0,0,0,0.75)] flex flex-col transition-transform duration-200 ease-out ${
            drawerOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          {/* Drawer Header */}
          <div className="p-5 border-b border-white/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <BrandLogo logoUrl={logoUrl} size="nav" />
              <div className="min-w-0">
                <p className="font-display font-black uppercase text-base heading-cosmic truncate">
                  Tam&apos;s Dream World
                </p>
                <p className="text-[11px] uppercase tracking-widest text-[#7CF2C0] font-semibold">
                  Menu &amp; Pages
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation menu"
              className="icon-btn-neon w-10 h-10 shrink-0"
            >
              <X className="w-5 h-5 text-[#FF6FB5]" />
            </button>
          </div>

          {/* Drawer Navigation Content */}
          <div className="flex-1 overflow-y-auto p-5 space-y-6">
            {/* Section 1: Dedicated Pages */}
            <div className="space-y-2">
              <p className="px-2 text-[11px] font-display font-extrabold uppercase tracking-[0.18em] text-[#FFD166]">
                Studio Pages
              </p>

              <button
                type="button"
                onClick={() => go('about')}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  activePage === 'about'
                    ? 'bg-[#FFD166]/20 border-[#FFD166] text-white shadow-[0_0_18px_rgba(255,209,102,0.3)]'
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
                onClick={() => go('custom')}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  activePage === 'custom'
                    ? 'bg-[#FF2E9A]/25 border-[#FF2E9A] text-white shadow-[0_0_20px_rgba(255,46,154,0.35)]'
                    : 'bg-white/5 border-white/10 text-[#FF6FB5] hover:border-[#FF2E9A]/70 hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Wand2 className="w-5 h-5 shrink-0" />
                  <span className="font-display font-extrabold uppercase text-sm tracking-wide leading-snug">
                    Custom Dream Catchers &amp; Sun Catchers
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 shrink-0 opacity-75" />
              </button>

              <button
                type="button"
                onClick={() => go('contact')}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  activePage === 'contact'
                    ? 'bg-[#00FF9D]/20 border-[#00FF9D] text-white shadow-[0_0_18px_rgba(0,255,157,0.3)]'
                    : 'bg-white/5 border-white/10 text-[#7CF2C0] hover:border-[#00FF9D]/70 hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Mail className="w-5 h-5 shrink-0" />
                  <span className="font-display font-extrabold uppercase text-sm tracking-wide">
                    Email Tam Directly
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 shrink-0 opacity-75" />
              </button>
            </div>

            {/* Section 2: Shop & Browse */}
            <div className="space-y-2">
              <p className="px-2 text-[11px] font-display font-extrabold uppercase tracking-[0.18em] text-[#00D4FF]">
                Shop Gallery
              </p>

              <button
                type="button"
                onClick={() => go('home', { category: 'all' })}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  activePage === 'home' && selectedCategory === 'all'
                    ? 'bg-[#00D4FF]/20 border-[#00D4FF] text-white'
                    : 'bg-white/5 border-white/10 text-[#E9D5FF] hover:border-[#00D4FF]/60 hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Home className="w-4 h-4 text-[#00D4FF]" />
                  <span className="font-display font-bold uppercase text-sm tracking-wide">
                    Home &amp; All Creations
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 opacity-70" />
              </button>

              <button
                type="button"
                onClick={() => go('home', { category: 'dream_catcher', scrollToShop: true })}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border text-left transition-all cursor-pointer ${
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
                onClick={() => go('home', { category: 'sun_catcher', scrollToShop: true })}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border text-left transition-all cursor-pointer ${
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
            </div>

            {/* Section 3: Quick Shopping Actions */}
            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onOpenWishlist();
                }}
                className="flex items-center justify-center gap-2 py-3 px-3 rounded-2xl bg-white/5 border border-[#FF6FB5]/40 text-xs font-display font-bold uppercase text-[#FF6FB5] hover:bg-[#FF2E9A]/15 cursor-pointer"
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
                className="flex items-center justify-center gap-2 py-3 px-3 rounded-2xl bg-white/5 border border-[#00FF9D]/40 text-xs font-display font-bold uppercase text-[#00FF9D] hover:bg-[#00FF9D]/15 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                Cart ({cartCount})
              </button>
            </div>
          </div>

          {/* Drawer Footer: Admin Panel Button */}
          <div className="p-4 border-t border-white/10 bg-[#070312]">
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                onOpenAdmin();
              }}
              className="w-full py-3 px-4 rounded-2xl border border-[#FFD166]/45 bg-[#FFD166]/10 hover:bg-[#FFD166]/20 text-[#FFD166] font-display font-bold uppercase tracking-wider text-xs flex items-center justify-between cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-2">
                <Lock className="w-4 h-4" />
                Tam&apos;s Admin Panel
              </span>
              {unreadAdminCount > 0 ? (
                <span className="px-2.5 py-0.5 rounded-full bg-[#FF2E9A] text-white text-[11px] font-black">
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
