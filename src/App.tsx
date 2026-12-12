import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, CheckCircle2 } from 'lucide-react';
import {
  DEFAULT_PRODUCTS,
  DEFAULT_SETTINGS,
  getCustomOrderPrice,
} from './data/defaults';
import {
  createEmptyStoreAnalytics,
  loadAdminAnalytics,
  loadAdminStore,
  loadPublicAnalytics,
  loadPublicStore,
  readSyncedLocalStore,
  resetAdminAnalytics,
  subscribeStoreSync,
  trackPageView,
  trackProductClick,
  trackSiteVisit,
} from './utils/storeApi';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CosmicBackdrop } from './components/CosmicBackdrop';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { ShopSection } from './components/ShopSection';
import { TestimonialsNewsletterFooter } from './components/TestimonialsNewsletterFooter';
import type {
  ActiveModal,
  AnalyticsProductAction,
  CartItem,
  CustomSpec,
  MessageRecord,
  OrderRecord,
  PageView,
  Product,
  ProductCategory,
  PublicAnalyticsSummary,
  StoreAnalytics,
  StoreSettings,
  SubscriberRecord,
} from './types';

// Lazy-load secondary pages & heavy modals to keep initial Home load super fast
const AboutTamSection = lazy(() =>
  import('./components/AboutTamSection').then((m) => ({
    default: m.AboutTamSection,
  })),
);
const CustomOrderSection = lazy(() =>
  import('./components/CustomOrderSection').then((m) => ({
    default: m.CustomOrderSection,
  })),
);
const ContactSection = lazy(() =>
  import('./components/ContactSection').then((m) => ({
    default: m.ContactSection,
  })),
);
const CartAndOverlays = lazy(() =>
  import('./components/CartAndOverlays').then((m) => ({
    default: m.CartAndOverlays,
  })),
);
const AdminPanel = lazy(() =>
  import('./components/AdminPanel').then((m) => ({
    default: m.AdminPanel,
  })),
);

const CART_STORAGE_KEY = 'tdw_cart_v1';
const WISHLIST_STORAGE_KEY = 'tdw_wishlist_v1';

const PAGE_PATHS: Record<PageView, string> = {
  home: '/',
  about: '/about',
  custom: '/custom',
  contact: '/contact',
};

const PAGE_TITLES: Record<PageView, string> = {
  home: "Tam's Dream World — Handmade Sun Catchers & Dream Catchers",
  about: "About Tamra — Tam's Dream World",
  custom: "Custom Dream Catchers & Sun Catchers — Tam's Dream World",
  contact: "Email Tam Directly — Tam's Dream World",
};

function getPageFromPathname(pathname: string): PageView {
  const clean = pathname.replace(/\/+$/, '').toLowerCase();
  if (clean === '/about' || clean === '/about-tam' || clean === '/about-tamra') {
    return 'about';
  }
  if (clean === '/custom' || clean === '/custom-orders') {
    return 'custom';
  }
  if (clean === '/contact' || clean === '/email-tam') {
    return 'contact';
  }
  return 'home';
}

function syncCartWithProducts(prevCart: CartItem[], latestProducts: Product[]): CartItem[] {
  const productMap = new Map(latestProducts.map((p) => [p.id, p]));
  let changed = false;
  const nextCart: CartItem[] = [];

  for (const item of prevCart) {
    if (item.isCustom || !item.productId) {
      nextCart.push(item);
      continue;
    }
    const prod = productMap.get(item.productId);
    if (!prod) {
      // Product was removed in Admin Panel — drop it from cart cleanly
      changed = true;
      continue;
    }
    if (
      item.name !== prod.name ||
      item.category !== prod.category ||
      item.imageUrl !== prod.imageUrl ||
      item.colours !== prod.colours ||
      item.size !== prod.size ||
      item.price !== prod.price
    ) {
      changed = true;
      nextCart.push({
        ...item,
        name: prod.name,
        category: prod.category,
        imageUrl: prod.imageUrl,
        colours: prod.colours,
        size: prod.size,
        price: prod.price,
      });
    } else {
      nextCart.push(item);
    }
  }

  return changed ? nextCart : prevCart;
}

const PageLoaderFallback: React.FC = () => (
  <div className="min-h-[60vh] flex items-center justify-center px-4">
    <div className="inline-flex items-center gap-3 px-6 py-3 rounded-full bg-[#120729] border border-[#00D4FF]/50 text-xs font-display font-bold uppercase tracking-widest text-[#7CF2C0]">
      <span className="w-2.5 h-2.5 rounded-full bg-[#FF2E9A] animate-ping" />
      Loading Dream World...
    </div>
  </div>
);

function StorefrontApp() {
  const [activePage, setActivePage] = useState<PageView>(() =>
    typeof window !== 'undefined'
      ? getPageFromPathname(window.location.pathname)
      : 'home',
  );
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);

  const [selectedCategory, setSelectedCategory] = useState<'all' | ProductCategory>(
    'all',
  );
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [toast, setToast] = useState('');
  const [showBackToTop, setShowBackToTop] = useState(false);

  // Client cart & wishlist persisted in localStorage
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  // Admin keypad session token (kept strictly in React memory, never localStorage)
  const [adminToken, setAdminToken] = useState('');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [messages, setMessages] = useState<MessageRecord[]>([]);
  const [subscribers, setSubscribers] = useState<SubscriberRecord[]>([]);
  const [analytics, setAnalytics] = useState<StoreAnalytics>(() =>
    createEmptyStoreAnalytics(),
  );
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [analyticsSummary, setAnalyticsSummary] = useState<PublicAnalyticsSummary>({
    totalVisitors: 0,
    totalPageViews: 0,
    totalProductClicks: 0,
    productClicks: {},
    topProducts: [],
    updatedAt: '',
  });
  const [focusedProductId, setFocusedProductId] = useState<string | null>(null);
  const initialVisitTrackedRef = useRef(false);
  const lastTrackedPageRef = useRef<PageView | null>(null);

  // Apply products update AND immediately sync any matching items in Cart & Wishlist
  const handleProductsChange = useCallback((nextProducts: Product[]) => {
    setProducts(nextProducts);
    setCart((prevCart) => syncCartWithProducts(prevCart, nextProducts));
    const validIds = new Set(nextProducts.map((p) => p.id));
    setWishlistIds((prevIds) => {
      const filtered = prevIds.filter((id) => validIds.has(id));
      return filtered.length === prevIds.length ? prevIds : filtered;
    });
  }, []);

  // Update browser tab title & listen for Back/Forward navigation
  useEffect(() => {
    document.title = PAGE_TITLES[activePage];
  }, [activePage]);

  useEffect(() => {
    const onPopState = () => {
      setActivePage(getPageFromPathname(window.location.pathname));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Floating Back-to-Top button visibility
  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 450);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNavigate = useCallback(
    (
      page: PageView,
      options?: { category?: 'all' | ProductCategory; scrollToShop?: boolean },
    ) => {
      if (options?.category) {
        setSelectedCategory(options.category);
      }

      const targetPath = PAGE_PATHS[page];
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ page }, '', targetPath);
      }
      setActivePage(page);

      if (page === 'home' && options?.scrollToShop) {
        requestAnimationFrame(() => {
          setTimeout(() => {
            const shopEl = document.getElementById('shop');
            if (shopEl) {
              shopEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
            } else {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }, 40);
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [],
  );

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlistIds]);

  // Initial public storefront load + site visit tracking (deduped across StrictMode)
  useEffect(() => {
    let active = true;
    loadPublicStore().then(({ products: loadedProducts, settings: loadedSettings }) => {
      if (!active) return;
      handleProductsChange(loadedProducts);
      setSettings(loadedSettings);
    });

    if (!initialVisitTrackedRef.current) {
      initialVisitTrackedRef.current = true;
      lastTrackedPageRef.current = activePage;
      trackSiteVisit(activePage).then((summary) => {
        if (active) setAnalyticsSummary(summary);
      });
    } else {
      loadPublicAnalytics().then((summary) => {
        if (active) setAnalyticsSummary(summary);
      });
    }

    return () => {
      active = false;
    };
  }, [handleProductsChange]); // eslint-disable-line react-hooks/exhaustive-deps

  // Track clean page navigations (About, Custom, Contact, Home)
  useEffect(() => {
    if (!initialVisitTrackedRef.current) return;
    if (lastTrackedPageRef.current === activePage) return;
    lastTrackedPageRef.current = activePage;
    let active = true;
    trackPageView(activePage).then((summary) => {
      if (active) setAnalyticsSummary(summary);
    });
    return () => {
      active = false;
    };
  }, [activePage]);

  // Real-time cross-tab & same-tab sync so Admin edits update all storefront views instantly
  useEffect(() => {
    const unsubscribe = subscribeStoreSync({
      onProducts: (syncedProducts) => handleProductsChange(syncedProducts),
      onSettings: (syncedSettings) => setSettings(syncedSettings),
    });

    const onVisibility = () => {
      if (document.visibilityState !== 'visible') return;
      const latest = readSyncedLocalStore();
      if (latest.products) handleProductsChange(latest.products);
      if (latest.settings) setSettings(latest.settings);
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      unsubscribe();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [handleProductsChange]);

  // Load private Admin data ONLY when unlocked and opening Admin Panel
  // (never re-fetch/clobber state when closing Admin Panel!)
  useEffect(() => {
    if (!adminToken) {
      setOrders([]);
      setMessages([]);
      setSubscribers([]);
      setAnalytics(createEmptyStoreAnalytics());
      return;
    }
    if (activeModal !== 'admin') return;

    let active = true;
    const syncAdmin = async () => {
      setLoadingAnalytics(true);
      const [data, fullAnalytics] = await Promise.all([
        loadAdminStore(adminToken),
        loadAdminAnalytics(adminToken),
      ]);
      if (!active) return;
      handleProductsChange(data.products);
      setSettings(data.settings);
      setOrders(data.orders);
      setMessages(data.messages);
      setSubscribers(data.subscribers);
      setAnalytics(fullAnalytics);
      setLoadingAnalytics(false);
    };
    void syncAdmin();
    return () => {
      active = false;
    };
  }, [adminToken, activeModal, handleProductsChange]);

  const handleRefreshAnalytics = useCallback(async () => {
    if (!adminToken) return;
    setLoadingAnalytics(true);
    const full = await loadAdminAnalytics(adminToken);
    setAnalytics(full);
    const pub = await loadPublicAnalytics();
    setAnalyticsSummary(pub);
    setLoadingAnalytics(false);
  }, [adminToken]);

  const handleResetAnalytics = useCallback(async () => {
    if (!adminToken) return;
    const fresh = await resetAdminAnalytics(adminToken);
    setAnalytics(fresh);
    setAnalyticsSummary({
      totalVisitors: 0,
      totalPageViews: 0,
      totalProductClicks: 0,
      productClicks: {},
      topProducts: [],
      updatedAt: fresh.updatedAt,
    });
  }, [adminToken]);

  const handleTrackProductClick = useCallback(
    (product: Product, action: AnalyticsProductAction) => {
      trackProductClick(
        { id: product.id, name: product.name, category: product.category },
        action,
      ).then((summary) => {
        setAnalyticsSummary(summary);
      });
    },
    [],
  );

  const handleJumpToTrendingProduct = useCallback(
    (productId: string) => {
      handleNavigate('home', { category: 'all', scrollToShop: true });
      setFocusedProductId(productId);
    },
    [handleNavigate],
  );

  const notifyUser = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }, []);

  const handleToggleWishlist = useCallback(
    (productId: string) => {
      setWishlistIds((prev) => {
        const exists = prev.includes(productId);
        notifyUser(
          exists ? 'Removed from your favourites.' : 'Saved to your favourites!',
        );
        return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      });
    },
    [notifyUser],
  );

  const addCartLine = useCallback((product: Product, qty = 1) => {
    setCart((prev) => {
      const existingIndex = prev.findIndex(
        (item) => !item.isCustom && item.productId === product.id,
      );
      if (existingIndex >= 0) {
        const next = [...prev];
        next[existingIndex] = {
          ...next[existingIndex],
          name: product.name,
          category: product.category,
          imageUrl: product.imageUrl,
          colours: product.colours,
          size: product.size,
          price: product.price,
          quantity: Math.min(20, next[existingIndex].quantity + qty),
        };
        return next;
      }
      return [
        ...prev,
        {
          cartItemId: `item_${product.id}`,
          productId: product.id,
          name: product.name,
          category: product.category,
          imageUrl: product.imageUrl,
          colours: product.colours,
          size: product.size,
          price: product.price,
          quantity: qty,
          isCustom: false,
        },
      ];
    });
  }, []);

  const handleAddToCart = useCallback(
    (product: Product, qty = 1) => {
      if (product.inStock === false) {
        notifyUser(`"${product.name}" is currently sold out.`);
        return;
      }
      addCartLine(product, qty);
      handleTrackProductClick(product, 'cart');
      notifyUser(`Added "${product.name}" to your Dream Cart!`);
    },
    [addCartLine, handleTrackProductClick, notifyUser],
  );

  const handleBuyNowWithPayPal = useCallback(
    (product: Product, qty = 1) => {
      if (product.inStock === false) {
        notifyUser(`"${product.name}" is currently sold out.`);
        return;
      }
      addCartLine(product, qty);
      handleTrackProductClick(product, 'paypal');
      notifyUser(`Added "${product.name}" — ready for PayPal checkout!`);
      setActiveModal('checkout');
    },
    [addCartLine, handleTrackProductClick, notifyUser],
  );

  const handleAddCustomToCart = useCallback(
    (spec: CustomSpec, openCheckoutImmediately: boolean) => {
      const customItem: CartItem = {
        cartItemId: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: `Custom ${spec.pieceType}`,
        category: 'custom',
        imageUrl: '',
        colours: spec.coloursWanted,
        size: spec.size,
        price: getCustomOrderPrice(spec.size),
        quantity: 1,
        isCustom: true,
        customSpec: spec,
      };
      setCart((prev) => [...prev, customItem]);
      notifyUser(`Added Custom ${spec.pieceType} to your Dream Cart!`);
      setActiveModal(openCheckoutImmediately ? 'checkout' : 'cart');
    },
    [notifyUser],
  );

  const handleUpdateCartQty = useCallback((cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.cartItemId === cartItemId
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }, []);

  const handleRemoveCartItem = useCallback((cartItemId: string) => {
    setCart((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  }, []);

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const unreadAdminCount = adminToken
    ? orders.filter((o) => !o.isReadByAdmin).length +
      messages.filter((m) => !m.isReadByAdmin).length
    : 0;

  return (
    <div className="min-h-screen flex flex-col relative text-white selection:bg-[#FF2E9A] selection:text-white">
      <CosmicBackdrop />

      {/* 1. Announcement Bar & 2. Sticky Navbar with Slide-Out Hamburger Menu */}
      <Navbar
        announcementText={settings.announcementText}
        logoUrl={settings.logoUrl}
        activePage={activePage}
        selectedCategory={selectedCategory}
        cartCount={cartCount}
        wishlistCount={wishlistIds.length}
        unreadAdminCount={unreadAdminCount}
        onNavigate={handleNavigate}
        onOpenSearch={() => setActiveModal('search')}
        onOpenWishlist={() => setActiveModal('wishlist')}
        onOpenCart={() => setActiveModal('cart')}
        onOpenAdmin={() => setActiveModal('admin')}
      />

      {/* Main Routed Page View */}
      <main className="flex-1">
        {activePage === 'home' && (
          <>
            <HeroSection
              logoUrl={settings.logoUrl}
              analyticsSummary={analyticsSummary}
              onNavigate={handleNavigate}
              onSelectTrendingProduct={handleJumpToTrendingProduct}
            />
            <ShopSection
              products={products}
              settings={settings}
              cart={cart}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              onNavigate={handleNavigate}
              wishlistIds={wishlistIds}
              onToggleWishlist={handleToggleWishlist}
              onAddToCart={handleAddToCart}
              onBuyNowWithPayPal={handleBuyNowWithPayPal}
              analyticsSummary={analyticsSummary}
              onTrackProductClick={handleTrackProductClick}
              focusedProductId={focusedProductId}
              onClearFocusedProduct={() => setFocusedProductId(null)}
            />
          </>
        )}

        {activePage === 'about' && (
          <Suspense fallback={<PageLoaderFallback />}>
            <AboutTamSection settings={settings} onNavigate={handleNavigate} />
          </Suspense>
        )}

        {activePage === 'custom' && (
          <Suspense fallback={<PageLoaderFallback />}>
            <CustomOrderSection
              onAddCustomToCart={handleAddCustomToCart}
              onNavigate={handleNavigate}
            />
          </Suspense>
        )}

        {activePage === 'contact' && (
          <Suspense fallback={<PageLoaderFallback />}>
            <ContactSection settings={settings} onNavigate={handleNavigate} />
          </Suspense>
        )}

        {/* Testimonials & Newsletter on Home + Full Navigation Footer on Every Page */}
        <TestimonialsNewsletterFooter
          settings={settings}
          showHomeExtras={activePage === 'home'}
          onNavigate={handleNavigate}
          onOpenAdmin={() => setActiveModal('admin')}
        />
      </main>

      {/* Lazy-Loaded Search, Wishlist, Cart, Checkout & Thank You Overlays */}
      {activeModal !== 'none' && activeModal !== 'admin' && (
        <Suspense fallback={null}>
          <CartAndOverlays
            activeModal={activeModal}
            onClose={() => setActiveModal('none')}
            onSetModal={setActiveModal}
            onNavigate={handleNavigate}
            products={products}
            settings={settings}
            cart={cart}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onUpdateCartQty={handleUpdateCartQty}
            onRemoveCartItem={handleRemoveCartItem}
            onClearCart={() => setCart([])}
            onBuyNowWithPayPal={handleBuyNowWithPayPal}
          />
        </Suspense>
      )}

      {/* Lazy-Loaded Keypad-Protected Admin Panel */}
      {activeModal === 'admin' && (
        <Suspense fallback={null}>
          <AdminPanel
            isOpen={activeModal === 'admin'}
            onClose={() => setActiveModal('none')}
            adminToken={adminToken}
            onUnlockSuccess={(token) => setAdminToken(token)}
            onLockAdmin={() => setAdminToken('')}
            products={products}
            onProductsChange={handleProductsChange}
            settings={settings}
            onSettingsChange={setSettings}
            orders={orders}
            onOrdersChange={setOrders}
            messages={messages}
            onMessagesChange={setMessages}
            subscribers={subscribers}
            analytics={analytics}
            loadingAnalytics={loadingAnalytics}
            onRefreshAnalytics={handleRefreshAnalytics}
            onResetAnalytics={handleResetAnalytics}
          />
        </Suspense>
      )}

      {/* Floating Smooth Back-to-Top Button */}
      {showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className={`fixed left-4 sm:left-5 z-40 w-11 h-11 rounded-full bg-[#0C0524]/92 border-2 border-[#00D4FF]/70 text-[#00D4FF] hover:text-white hover:border-[#FF2E9A] shadow-[0_0_22px_rgba(0,212,255,0.45)] flex items-center justify-center transition-all hover:-translate-y-1 cursor-pointer ${
            toast ? 'bottom-20 sm:bottom-5' : 'bottom-5'
          }`}
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}

      {/* Floating Cosmic Toast Feedback (Mobile Safe-Area & Non-Overlapping) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-md z-50 rounded-full bg-[#0C0524]/96 border-2 border-[#00FF9D] px-5 py-3 text-xs sm:text-sm font-display font-bold text-white shadow-[0_0_28px_rgba(0,255,157,0.45)] flex items-center gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 text-[#00FF9D] shrink-0" />
          <span className="truncate">{toast}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StorefrontApp />
    </ErrorBoundary>
  );
}
