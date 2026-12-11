import React, { useState } from 'react';
import {
  Search,
  Heart,
  ShoppingBag,
  Menu,
  X,
  Lock,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import type { ProductCategory } from '../types';

interface NavbarProps {
  announcementText: string;
  logoUrl?: string;
  cartCount: number;
  wishlistCount: number;
  unreadAdminCount: number;
  onSelectCategory: (cat: 'all' | ProductCategory) => void;
  onOpenSearch: () => void;
  onOpenWishlist: () => void;
  onOpenCart: () => void;
  onOpenAdmin: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  announcementText,
  logoUrl,
  cartCount,
  wishlistCount,
  unreadAdminCount,
  onSelectCategory,
  onOpenSearch,
  onOpenWishlist,
  onOpenCart,
  onOpenAdmin,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navigateToShopCategory = (cat: 'all' | ProductCategory) => {
    onSelectCategory(cat);
    setMobileOpen(false);
    const el = document.getElementById('shop');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const navigateToSection = (id: string) => {
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40">
      {/* 1. Announcement Bar */}
      <div className="bg-neon-tri text-[#070312] font-display font-black text-xs sm:text-sm tracking-[0.18em] uppercase text-center py-2 px-4 shadow-[0_2px_20px_rgba(255,46,154,0.45)]">
        {announcementText || "✦ ENTER TAMRA'S DREAM WORLD ✦"}
      </div>

      {/* 2. Sticky Navbar */}
      <nav className="bg-[#070312]/88 backdrop-blur-xl border-b border-[#FF2E9A]/35 shadow-[0_6px_30px_rgba(0,0,0,0.65),0_1px_18px_rgba(0,212,255,0.2)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-3">
          {/* Logo Top Left */}
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              navigateToSection('home');
            }}
            className="flex items-center gap-3 group shrink-0"
          >
            <BrandLogo logoUrl={logoUrl} size="nav" />
            <div className="hidden sm:flex flex-col leading-tight">
              <span className="font-display font-black uppercase tracking-wider text-base heading-cosmic">
                Tamra&apos;s Dream World
              </span>
              <span className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#7CF2C0]">
                Sun &amp; Dream Catchers
              </span>
            </div>
          </a>

          {/* Desktop Navigation Links */}
          <div className="hidden xl:flex items-center gap-5 text-sm font-display font-bold uppercase tracking-wider text-[#E9D5FF]">
            <button
              type="button"
              onClick={() => navigateToSection('home')}
              className="hover:text-[#00D4FF] transition-colors cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => navigateToShopCategory('all')}
              className="hover:text-[#FF6FB5] transition-colors cursor-pointer"
            >
              Shop
            </button>
            <button
              type="button"
              onClick={() => navigateToShopCategory('dream_catcher')}
              className="hover:text-[#00FF9D] transition-colors cursor-pointer"
            >
              Dream Catchers
            </button>
            <button
              type="button"
              onClick={() => navigateToShopCategory('sun_catcher')}
              className="hover:text-[#00D4FF] transition-colors cursor-pointer"
            >
              Sun Catchers
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('custom-orders')}
              className="hover:text-[#FF2E9A] transition-colors cursor-pointer"
            >
              Custom Orders
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('about')}
              className="hover:text-[#FFD166] transition-colors cursor-pointer"
            >
              About Tamra
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('contact')}
              className="hover:text-[#7CF2C0] transition-colors cursor-pointer"
            >
              Contact
            </button>
          </div>

          {/* Right Icon Buttons: Search, Heart, Cart + Mobile Menu */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Search products"
              className="icon-btn-neon"
            >
              <Search className="w-5 h-5 text-[#00D4FF]" />
            </button>

            <button
              type="button"
              onClick={onOpenWishlist}
              aria-label="View saved favourites"
              className="icon-btn-neon"
            >
              <Heart className="w-5 h-5 text-[#FF6FB5]" />
              {wishlistCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#FF2E9A] text-white text-[11px] font-black flex items-center justify-center shadow-[0_0_12px_rgba(255,46,154,0.85)]">
                  {wishlistCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label="Open cart"
              className="icon-btn-neon"
            >
              <ShoppingBag className="w-5 h-5 text-[#00FF9D]" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#00FF9D] text-[#070312] text-[11px] font-black flex items-center justify-center shadow-[0_0_12px_rgba(0,255,157,0.9)]">
                  {cartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenAdmin}
              aria-label="Admin Panel"
              title="Tam's Admin Panel"
              className="icon-btn-neon hidden sm:inline-flex border-[#FFD166]/55"
            >
              <Lock className="w-4 h-4 text-[#FFD166]" />
              {unreadAdminCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#FF2E9A] text-white text-[11px] font-black flex items-center justify-center animate-pulse shadow-[0_0_14px_rgba(255,46,154,0.9)]">
                  {unreadAdminCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="icon-btn-neon xl:hidden"
            >
              {mobileOpen ? (
                <X className="w-5 h-5 text-[#FF2E9A]" />
              ) : (
                <Menu className="w-5 h-5 text-white" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        {mobileOpen && (
          <div className="xl:hidden border-t border-[#00D4FF]/30 bg-[#0A041C]/98 backdrop-blur-2xl px-5 py-5 space-y-2.5">
            {[
              { label: 'Home', action: () => navigateToSection('home'), color: 'text-[#00D4FF]' },
              { label: 'Shop All', action: () => navigateToShopCategory('all'), color: 'text-[#FF6FB5]' },
              { label: 'Dream Catchers', action: () => navigateToShopCategory('dream_catcher'), color: 'text-[#00FF9D]' },
              { label: 'Sun Catchers', action: () => navigateToShopCategory('sun_catcher'), color: 'text-[#00D4FF]' },
              { label: 'Custom Orders', action: () => navigateToSection('custom-orders'), color: 'text-[#FF2E9A]' },
              { label: 'About Tamra', action: () => navigateToSection('about'), color: 'text-[#FFD166]' },
              { label: 'Contact Tam', action: () => navigateToSection('contact'), color: 'text-[#7CF2C0]' },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.action}
                className={`w-full text-left py-3 px-4 rounded-2xl bg-white/5 hover:bg-white/10 font-display font-extrabold uppercase tracking-wider text-base ${item.color} transition-colors`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAdmin();
              }}
              className="w-full mt-2 py-3 px-4 rounded-2xl border border-[#FFD166]/45 bg-[#FFD166]/10 text-[#FFD166] font-display font-bold uppercase tracking-wider text-sm flex items-center justify-between"
            >
              <span className="flex items-center gap-2">
                <Lock className="w-4 h-4" />
                Tam&apos;s Admin Panel
              </span>
              {unreadAdminCount > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#FF2E9A] text-white text-xs font-black">
                  {unreadAdminCount} New
                </span>
              )}
            </button>
          </div>
        )}
      </nav>
    </header>
  );
};
