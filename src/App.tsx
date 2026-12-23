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
import {
  findProductBySlug,
  slugifyText,
} from './utils/productSlug';
import {
  findSeoCollectionBySlug,
  getProductsForCollection,
  isCollectionRouteSlug,
} from './data/seoCollections';
import { findSeoGuideBySlug } from './data/guidesData';
import { applyDynamicSeoMeta } from './utils/seoMeta';
import type {
  ActiveModal,
  AnalyticsProductAction,
  CartItem,
  CustomSpec,
  MessageRecord,
  OrderRecord,
  PageView,
  PolicyModalType,
  Product,
  PublicAnalyticsSummary,
  ShopCategoryFilter,
  StoreAnalytics,
  StoreSettings,
  SubscriberRecord,
} from './types';

// Lazy-load secondary pages & heavy modals to keep initial Home load super fast
const ProductPageSection = lazy(() =>
  import('./components/ProductPageSection').then((m) => ({
    default: m.ProductPageSection,
  })),
);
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
const PolicyModals = lazy(() =>
  import('./components/PolicyModals').then((m) => ({
    default: m.PolicyModals,
  })),
);
const ContactCustomModal = lazy(() =>
  import('./components/ContactCustomModal').then((m) => ({
    default: m.ContactCustomModal,
  })),
);
const DreamQuizModal = lazy(() =>
  import('./components/DreamQuizModal').then((m) => ({
    default: m.DreamQuizModal,
  })),
);
const PerthSeoFaqSection = lazy(() =>
  import('./components/PerthSeoFaqSection').then((m) => ({
    default: m.PerthSeoFaqSection,
  })),
);
const PromoHelperPage = lazy(() =>
  import('./components/PromoHelperPage').then((m) => ({
    default: m.PromoHelperPage,
  })),
);
const SeoCollectionPage = lazy(() =>
  import('./components/SeoCollectionPage').then((m) => ({
    default: m.SeoCollectionPage,
  })),
);
const RoomVisualizerPage = lazy(() =>
  import('./components/RoomVisualizerPage').then((m) => ({
    default: m.RoomVisualizerPage,
  })),
);
const MeaningsGuidePage = lazy(() =>
  import('./components/MeaningsGuidePage').then((m) => ({
    default: m.MeaningsGuidePage,
  })),
);
const GiftHintConfiguratorPage = lazy(() =>
  import('./components/GiftHintConfiguratorPage').then((m) => ({
    default: m.GiftHintConfiguratorPage,
  })),
);
const SeoGuidesHubPage = lazy(() =>
  import('./components/SeoGuidesHubPage').then((m) => ({
    default: m.SeoGuidesHubPage,
  })),
);

const CART_STORAGE_KEY = 'tdw_cart_v1';
const WISHLIST_STORAGE_KEY = 'tdw_wishlist_v1';

const PAGE_PATHS: Record<
  Exclude<PageView, 'product' | 'collection' | 'guide_article'>,
  string
> = {
  home: '/',
  visualizer: '/visualizer',
  meanings: '/meanings',
  hint: '/hint',
  guides: '/guides',
  about: '/about',
  custom: '/custom',
  contact: '/contact',
  promo_helper: '/promo-helper',
};

function getRouteFromPathname(pathname: string): {
  page: PageView;
  productSlug: string | null;
  collectionSlug: string | null;
  guideSlug: string | null;
  isFinder: boolean;
  isAdmin: boolean;
} {
  const clean = pathname.replace(/\/+$/, '');
  const lower = clean.toLowerCase();
  const productMatch = /^\/product\/([^/]+)$/i.exec(clean);
  if (productMatch) {
    let decoded = productMatch[1];
    try {
      decoded = decodeURIComponent(productMatch[1]);
    } catch {
      decoded = productMatch[1];
    }
    return {
      page: 'product',
      productSlug: slugifyText(decoded) || 'handmade-piece',
      collectionSlug: null,
      guideSlug: null,
      isFinder: false,
      isAdmin: false,
    };
  }
  const guideMatch = /^\/guides\/([^/]+)$/i.exec(lower);
  if (guideMatch) {
    const matchedGuide = findSeoGuideBySlug(guideMatch[1]);
    if (matchedGuide) {
      return {
        page: 'guide_article',
        productSlug: null,
        collectionSlug: null,
        guideSlug: matchedGuide.slug,
        isFinder: false,
        isAdmin: false,
      };
    }
    return {
      page: 'guides',
      productSlug: null,
      collectionSlug: null,
      guideSlug: null,
      isFinder: false,
      isAdmin: false,
    };
  }
  if (lower === '/guides') {
    return { page: 'guides', productSlug: null, collectionSlug: null, guideSlug: null, isFinder: false, isAdmin: false };
  }
  if (lower === '/visualizer') {
    return { page: 'visualizer', productSlug: null, collectionSlug: null, guideSlug: null, isFinder: false, isAdmin: false };
  }
  if (lower === '/meanings') {
    return { page: 'meanings', productSlug: null, collectionSlug: null, guideSlug: null, isFinder: false, isAdmin: false };
  }
  if (lower === '/hint') {
    return { page: 'hint', productSlug: null, collectionSlug: null, guideSlug: null, isFinder: false, isAdmin: false };
  }
  const matchedCollectionSlug = isCollectionRouteSlug(lower);
  if (matchedCollectionSlug) {
    return {
      page: 'collection',
      productSlug: null,
      collectionSlug: matchedCollectionSlug,
      guideSlug: null,
      isFinder: false,
      isAdmin: false,
    };
  }
  if (lower === '/finder') {
    return { page: 'home', productSlug: null, collectionSlug: null, guideSlug: null, isFinder: true, isAdmin: false };
  }
  if (lower === '/admin' || lower === '/admin-panel') {
    return { page: 'home', productSlug: null, collectionSlug: null, guideSlug: null, isFinder: false, isAdmin: true };
  }
  if (lower === '/promo-helper') {
    return { page: 'promo_helper', productSlug: null, collectionSlug: null, guideSlug: null, isFinder: false, isAdmin: false };
  }
  if (lower === '/about' || lower === '/about-tam' || lower === '/about-tamra') {
    return { page: 'about', productSlug: null, collectionSlug: null, guideSlug: null, isFinder: false, isAdmin: false };
  }
  if (lower === '/custom' || lower === '/custom-orders') {
    return { page: 'custom', productSlug: null, collectionSlug: null, guideSlug: null, isFinder: false, isAdmin: false };
  }
  if (lower === '/contact' || lower === '/email-tam') {
    return { page: 'contact', productSlug: null, collectionSlug: null, guideSlug: null, isFinder: false, isAdmin: false };
  }
  return { page: 'home', productSlug: null, collectionSlug: null, guideSlug: null, isFinder: false, isAdmin: false };
}

function getInitialQueryState(): {
  category: ShopCategoryFilter;
  quizCode: string | null;
} {
  if (typeof window === 'undefined') {
    return { category: 'all', quizCode: null };
  }
  try {
    const params = new URLSearchParams(window.location.search);
    const rawCat = (params.get('category') || '').toLowerCase();
    const validCats: ShopCategoryFilter[] = [
      'all',
      'dream_catcher',
      'sun_catcher',
      'crystal_gem',
      'custom',
    ];
    const category = validCats.includes(rawCat as ShopCategoryFilter)
      ? (rawCat as ShopCategoryFilter)
      : 'all';
    const quizCode = params.get('quiz');
    return { category, quizCode: quizCode ? quizCode.trim() : null };
  } catch {
    return { category: 'all', quizCode: null };
  }
}

function getProductMaxStock(prod: Product): number {
  if (prod.inStock === false) return 0;
  if (typeof prod.stockCount === 'number' && Number.isFinite(prod.stockCount)) {
    return Math.max(0, Math.floor(prod.stockCount));
  }
  return 1;
}

function syncCartWithProducts(prevCart: CartItem[], latestProducts: Product[]): CartItem[] {
  const productMap = new Map(latestProducts.map((p) => [p.id, p]));
  let changed = false;
  const nextCart: CartItem[] = [];

  for (const item of prevCart) {
    if (item.isCustom || !item.productId) {
      const clampedCustomQty = Math.max(1, Math.min(5, item.quantity));
      if (clampedCustomQty !== item.quantity) {
        changed = true;
        nextCart.push({ ...item, quantity: clampedCustomQty });
      } else {
        nextCart.push(item);
      }
      continue;
    }
    const prod = productMap.get(item.productId);
    if (!prod) {
      // Product was removed in Admin Panel — drop it from cart cleanly
      changed = true;
      continue;
    }
    const maxStock = getProductMaxStock(prod);
    if (maxStock <= 0) {
      changed = true;
      continue;
    }
    const clampedQty = Math.max(1, Math.min(maxStock, item.quantity));
    if (
      item.name !== prod.name ||
      item.category !== prod.category ||
      item.imageUrl !== prod.imageUrl ||
      item.colours !== prod.colours ||
      item.size !== prod.size ||
      item.price !== prod.price ||
      item.quantity !== clampedQty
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
        quantity: clampedQty,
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
  const initialRoute =
    typeof window !== 'undefined'
      ? getRouteFromPathname(window.location.pathname)
      : {
          page: 'home' as PageView,
          productSlug: null,
          collectionSlug: null,
          guideSlug: null,
          isFinder: false,
          isAdmin: false,
        };
  const [activePage, setActivePage] = useState<PageView>(initialRoute.page);
  const [activeProductSlug, setActiveProductSlug] = useState<string | null>(
    initialRoute.productSlug,
  );
  const [activeCollectionSlug, setActiveCollectionSlug] = useState<string | null>(
    initialRoute.collectionSlug,
  );
  const [activeGuideSlug, setActiveGuideSlug] = useState<string | null>(
    initialRoute.guideSlug,
  );
  const [isFinderRoute, setIsFinderRoute] = useState<boolean>(initialRoute.isFinder);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);

  const initialQuery = getInitialQueryState();
  const [selectedCategory, setSelectedCategory] = useState<ShopCategoryFilter>(
    initialQuery.category,
  );
  const [initialQuizCode, setInitialQuizCode] = useState<string | null>(
    initialQuery.quizCode,
  );
  const [activeModal, setActiveModal] = useState<ActiveModal>(
    initialRoute.isAdmin
      ? 'admin'
      : initialQuery.quizCode || initialRoute.isFinder
        ? 'quiz'
        : 'none',
  );
  const [activePolicy, setActivePolicy] = useState<PolicyModalType | null>(null);
  const [contactModalTab, setContactModalTab] = useState<'contact' | 'custom'>(
    'contact',
  );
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
  const lastTrackedRouteRef = useRef<string | null>(null);

  const activeProduct =
    activePage === 'product' && activeProductSlug
      ? findProductBySlug(products, activeProductSlug)
      : undefined;

  const activeCollection =
    activePage === 'collection' && activeCollectionSlug
      ? findSeoCollectionBySlug(activeCollectionSlug)
      : undefined;

  const activeGuide =
    activePage === 'guide_article' && activeGuideSlug
      ? findSeoGuideBySlug(activeGuideSlug)
      : undefined;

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

  // Sync dynamic SEO title, meta description, Open Graph, Twitter cards & JSON-LD schemas
  useEffect(() => {
    applyDynamicSeoMeta({
      page: activePage,
      isFinderRoute,
      product: activeProduct,
      productSlug: activeProductSlug,
      collection: activeCollection,
      collectionProducts: activeCollection
        ? getProductsForCollection(products, activeCollection)
        : undefined,
      guide: activeGuide,
      settings,
      productsCount: products.length,
    });
  }, [
    activePage,
    isFinderRoute,
    activeProduct,
    activeProductSlug,
    activeCollection,
    activeGuide,
    products,
    settings,
  ]);

  useEffect(() => {
    const onPopState = () => {
      const next = getRouteFromPathname(window.location.pathname);
      setActivePage(next.page);
      setActiveProductSlug(next.productSlug);
      setActiveCollectionSlug(next.collectionSlug);
      setActiveGuideSlug(next.guideSlug);
      setIsFinderRoute(next.isFinder);
      if (next.isAdmin) {
        setActiveModal('admin');
      } else if (next.isFinder) {
        setActiveModal('quiz');
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setActiveModal('admin');
      }
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('keydown', onKeyDown);
    };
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
      options?: {
        category?: ShopCategoryFilter;
        scrollToShop?: boolean;
        productSlug?: string;
        collectionSlug?: string;
        guideSlug?: string;
      },
    ) => {
      if (options?.category) {
        setSelectedCategory(options.category);
      }
      setIsFinderRoute(false);

      if (page === 'product' && options?.productSlug) {
        const cleanSlug = slugifyText(options.productSlug) || 'handmade-piece';
        const targetPath = `/product/${cleanSlug}`;
        if (window.location.pathname !== targetPath) {
          window.history.pushState(
            { page: 'product', productSlug: cleanSlug },
            '',
            targetPath,
          );
        }
        setActiveProductSlug(cleanSlug);
        setActiveCollectionSlug(null);
        setActiveGuideSlug(null);
        setActivePage('product');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (page === 'collection' && options?.collectionSlug) {
        const matched = findSeoCollectionBySlug(options.collectionSlug);
        if (matched) {
          const targetPath = `/${matched.slug}`;
          if (window.location.pathname !== targetPath) {
            window.history.pushState(
              { page: 'collection', collectionSlug: matched.slug },
              '',
              targetPath,
            );
          }
          setActiveProductSlug(null);
          setActiveCollectionSlug(matched.slug);
          setActiveGuideSlug(null);
          setActivePage('collection');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
      }

      if (page === 'guide_article' && options?.guideSlug) {
        const matchedGuide = findSeoGuideBySlug(options.guideSlug);
        if (matchedGuide) {
          const targetPath = `/guides/${matchedGuide.slug}`;
          if (window.location.pathname !== targetPath) {
            window.history.pushState(
              { page: 'guide_article', guideSlug: matchedGuide.slug },
              '',
              targetPath,
            );
          }
          setActiveProductSlug(null);
          setActiveCollectionSlug(null);
          setActiveGuideSlug(matchedGuide.slug);
          setActivePage('guide_article');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
      }

      const fallbackPage: Exclude<
        PageView,
        'product' | 'collection' | 'guide_article'
      > =
        page === 'product' || page === 'collection' || page === 'guide_article'
          ? 'home'
          : page;
      const targetPath = PAGE_PATHS[fallbackPage];
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ page: fallbackPage }, '', targetPath);
      }
      setActiveProductSlug(null);
      setActiveCollectionSlug(null);
      setActiveGuideSlug(null);
      setActivePage(fallbackPage);

      if (fallbackPage === 'home' && options?.scrollToShop) {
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
      lastTrackedRouteRef.current = `${activePage}:${activeProductSlug || ''}`;
      if (activePage !== 'promo_helper') {
        trackSiteVisit(activePage).then((summary) => {
          if (active) setAnalyticsSummary(summary);
        });
      }
    } else {
      loadPublicAnalytics().then((summary) => {
        if (active) setAnalyticsSummary(summary);
      });
    }

    return () => {
      active = false;
    };
  }, [handleProductsChange]); // eslint-disable-line react-hooks/exhaustive-deps

  // Track clean page navigations (skip unlisted /promo-helper tool)
  useEffect(() => {
    if (!initialVisitTrackedRef.current) return;
    const routeKey = `${activePage}:${activeProductSlug || ''}`;
    if (lastTrackedRouteRef.current === routeKey) return;
    lastTrackedRouteRef.current = routeKey;
    if (activePage === 'promo_helper') return;
    let active = true;
    trackPageView(activePage).then((summary) => {
      if (active) setAnalyticsSummary(summary);
    });
    return () => {
      active = false;
    };
  }, [activePage, activeProductSlug]);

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

  const addCartLine = useCallback(
    (product: Product, qty = 1): { added: boolean; maxStock: number; currentQty: number } => {
      const maxStock = getProductMaxStock(product);
      if (maxStock <= 0) {
        return { added: false, maxStock: 0, currentQty: 0 };
      }
      const existing = cart.find(
        (item) => !item.isCustom && item.productId === product.id,
      );
      const currentQty = existing?.quantity ?? 0;
      if (currentQty >= maxStock) {
        return { added: false, maxStock, currentQty };
      }
      const nextQty = Math.min(maxStock, currentQty + Math.max(1, qty));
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
            quantity: Math.min(maxStock, next[existingIndex].quantity + Math.max(1, qty)),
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
            quantity: Math.min(maxStock, Math.max(1, qty)),
            isCustom: false,
          },
        ];
      });
      return { added: true, maxStock, currentQty: nextQty };
    },
    [cart],
  );

  const handleAddToCart = useCallback(
    (product: Product, qty = 1) => {
      const maxStock = getProductMaxStock(product);
      if (maxStock <= 0) {
        notifyUser(`"${product.name}" is currently sold out.`);
        return;
      }
      const res = addCartLine(product, qty);
      if (!res.added) {
        notifyUser(
          maxStock === 1
            ? `Only 1 handmade piece available — "${product.name}" is already in your Dream Cart.`
            : `Only ${maxStock} available — max quantity already in your Dream Cart.`,
        );
        return;
      }
      handleTrackProductClick(product, 'cart');
      notifyUser(`Added "${product.name}" to your Dream Cart!`);
    },
    [addCartLine, handleTrackProductClick, notifyUser],
  );

  const handleBuyNowWithPayPal = useCallback(
    (product: Product, qty = 1) => {
      const maxStock = getProductMaxStock(product);
      if (maxStock <= 0) {
        notifyUser(`"${product.name}" is currently sold out.`);
        return;
      }
      const res = addCartLine(product, qty);
      handleTrackProductClick(product, 'paypal');
      notifyUser(
        res.added
          ? `Added "${product.name}" — ready for PayPal checkout!`
          : `"${product.name}" is in your Dream Cart — opening PayPal checkout.`,
      );
      setActiveModal('checkout');
    },
    [addCartLine, handleTrackProductClick, notifyUser],
  );

  const handleOpenContactModal = useCallback(
    (tab: 'contact' | 'custom' = 'contact') => {
      setActivePolicy(null);
      setContactModalTab(tab);
      setActiveModal('contact_custom');
    },
    [],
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

  const handleUpdateCartQty = useCallback(
    (cartItemId: string, delta: number) => {
      const target = cart.find((item) => item.cartItemId === cartItemId);
      if (!target) return;

      if (delta > 0) {
        const prod =
          !target.isCustom && target.productId
            ? products.find((p) => p.id === target.productId)
            : undefined;
        const maxStock = target.isCustom ? 5 : prod ? getProductMaxStock(prod) : 1;
        if (target.quantity >= maxStock) {
          notifyUser(
            maxStock === 1
              ? `Only 1 handmade piece available for "${target.name}".`
              : `Maximum available quantity (${maxStock}) reached for "${target.name}".`,
          );
          return;
        }
      }

      setCart((prev) =>
        prev
          .map((item) => {
            if (item.cartItemId !== cartItemId) return item;
            const prod =
              !item.isCustom && item.productId
                ? products.find((p) => p.id === item.productId)
                : undefined;
            const maxStock = item.isCustom ? 5 : prod ? getProductMaxStock(prod) : 1;
            const nextQty = Math.min(maxStock, item.quantity + delta);
            return { ...item, quantity: nextQty };
          })
          .filter((item) => item.quantity > 0),
      );
    },
    [cart, products, notifyUser],
  );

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
        onOpenContactModal={handleOpenContactModal}
        onOpenAdmin={() => setActiveModal('admin')}
      />

      {/* Main Routed Page View */}
      <main className="flex-1">
        {activePage === 'home' && (
          <>
            <HeroSection
              logoUrl={settings.logoUrl}
              products={products}
              settings={settings}
              onNavigate={handleNavigate}
              onOpenQuiz={() => {
                setInitialQuizCode(null);
                setActiveModal('quiz');
              }}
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
              onOpenCart={() => setActiveModal('cart')}
              onBuyNowWithPayPal={handleBuyNowWithPayPal}
              analyticsSummary={analyticsSummary}
              onTrackProductClick={handleTrackProductClick}
              focusedProductId={focusedProductId}
              onClearFocusedProduct={() => setFocusedProductId(null)}
            />
            <Suspense fallback={null}>
              <PerthSeoFaqSection onNavigate={handleNavigate} />
            </Suspense>
          </>
        )}

        {activePage === 'product' && (
          <Suspense fallback={<PageLoaderFallback />}>
            {activeProduct ? (
              <ProductPageSection
                product={activeProduct}
                allProducts={products}
                settings={settings}
                cart={cart}
                wishlistIds={wishlistIds}
                analyticsSummary={analyticsSummary}
                onNavigate={handleNavigate}
                onToggleWishlist={handleToggleWishlist}
                onAddToCart={handleAddToCart}
                onOpenCart={() => setActiveModal('cart')}
                onBuyNowWithPayPal={handleBuyNowWithPayPal}
                onOpenPolicy={setActivePolicy}
                onTrackProductClick={handleTrackProductClick}
              />
            ) : (
              <section className="py-16 px-4 text-center max-w-xl mx-auto space-y-5">
                <h1 className="font-display font-black uppercase text-2xl sm:text-3xl heading-cosmic">
                  Piece Not Found
                </h1>
                <p className="text-sm text-[#E9D5FF]">
                  This handmade piece may have sold out or moved. Browse all ready-to-ship
                  sun catchers and dream catchers in the gallery, or request a custom version.
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      handleNavigate('home', { category: 'all', scrollToShop: true })
                    }
                    className="btn-neon-primary text-xs px-6"
                  >
                    Back to Gallery
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('custom')}
                    className="btn-neon-green text-xs px-6"
                  >
                    Order Custom Piece
                  </button>
                </div>
              </section>
            )}
          </Suspense>
        )}

        {activePage === 'collection' && activeCollection && (
          <Suspense fallback={<PageLoaderFallback />}>
            <SeoCollectionPage
              collection={activeCollection}
              products={products}
              settings={settings}
              cart={cart}
              wishlistIds={wishlistIds}
              onNavigate={handleNavigate}
              onToggleWishlist={handleToggleWishlist}
              onAddToCart={handleAddToCart}
              onOpenCart={() => setActiveModal('cart')}
              onBuyNowWithPayPal={handleBuyNowWithPayPal}
              onOpenPolicy={setActivePolicy}
              onTrackProductClick={handleTrackProductClick}
            />
          </Suspense>
        )}

        {activePage === 'visualizer' && (
          <Suspense fallback={<PageLoaderFallback />}>
            <RoomVisualizerPage
              products={products}
              settings={settings}
              onNavigate={handleNavigate}
              onAddToCart={handleAddToCart}
              onTrackProductClick={handleTrackProductClick}
            />
          </Suspense>
        )}

        {activePage === 'meanings' && (
          <Suspense fallback={<PageLoaderFallback />}>
            <MeaningsGuidePage
              products={products}
              settings={settings}
              onNavigate={handleNavigate}
              onTrackProductClick={handleTrackProductClick}
            />
          </Suspense>
        )}

        {activePage === 'hint' && (
          <Suspense fallback={<PageLoaderFallback />}>
            <GiftHintConfiguratorPage
              products={products}
              settings={settings}
              onNavigate={handleNavigate}
              onAddToCart={handleAddToCart}
              onBuyNowWithPayPal={handleBuyNowWithPayPal}
              onAddCustomToCart={handleAddCustomToCart}
              onTrackProductClick={handleTrackProductClick}
            />
          </Suspense>
        )}

        {(activePage === 'guides' || activePage === 'guide_article') && (
          <Suspense fallback={<PageLoaderFallback />}>
            <SeoGuidesHubPage
              article={activePage === 'guide_article' ? activeGuide : undefined}
              products={products}
              settings={settings}
              onNavigate={handleNavigate}
              onTrackProductClick={handleTrackProductClick}
            />
          </Suspense>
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

        {activePage === 'promo_helper' && (
          <Suspense fallback={<PageLoaderFallback />}>
            <PromoHelperPage
              products={products}
              settings={settings}
              onNavigate={handleNavigate}
            />
          </Suspense>
        )}

        {/* Testimonials & Newsletter on Home + Full Navigation Footer on Every Page */}
        <TestimonialsNewsletterFooter
          settings={settings}
          showHomeExtras={activePage === 'home'}
          onNavigate={handleNavigate}
          onOpenPolicy={setActivePolicy}
          onOpenContactModal={handleOpenContactModal}
          onOpenAdmin={() => setActiveModal('admin')}
        />
      </main>

      {/* Lazy-Loaded Search, Wishlist, Cart, Checkout & Thank You Overlays */}
      {activeModal !== 'none' &&
        activeModal !== 'admin' &&
        activeModal !== 'contact_custom' &&
        activeModal !== 'quiz' && (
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

      {/* Interactive Contact & Custom Order Modal */}
      {activeModal === 'contact_custom' && (
        <Suspense fallback={null}>
          <ContactCustomModal
            isOpen={activeModal === 'contact_custom'}
            initialTab={contactModalTab}
            settings={settings}
            onClose={() => setActiveModal('none')}
            onAddCustomToCart={handleAddCustomToCart}
          />
        </Suspense>
      )}

      {/* Interactive "Find Your Dream Piece" 3-Question Gift & Room Quiz */}
      {activeModal === 'quiz' && (
        <Suspense fallback={null}>
          <DreamQuizModal
            isOpen={activeModal === 'quiz'}
            initialQuizCode={initialQuizCode}
            products={products}
            settings={settings}
            onClose={() => {
              setActiveModal('none');
              setInitialQuizCode(null);
              if (isFinderRoute) {
                setIsFinderRoute(false);
                if (typeof window !== 'undefined' && window.location.pathname === '/finder') {
                  window.history.replaceState({ page: 'home' }, '', '/');
                }
              }
            }}
            onNavigate={handleNavigate}
            onAddToCart={handleAddToCart}
            onTrackProductClick={handleTrackProductClick}
          />
        </Suspense>
      )}

      {/* Australian Compliance Policy Modals (Shipping, Returns/ACL, Privacy & Safety/Care) */}
      {activePolicy && (
        <Suspense fallback={null}>
          <PolicyModals
            activePolicy={activePolicy}
            onSelectPolicy={setActivePolicy}
            onClose={() => setActivePolicy(null)}
            onOpenContact={() => handleOpenContactModal('contact')}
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

      {/* Floating Smooth Back-to-Top Button (hidden whenever any modal/policy is open) */}
      {showBackToTop && activeModal === 'none' && !activePolicy && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className={`fixed left-3 sm:left-5 z-30 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#0C0524]/82 backdrop-blur-md border border-[#00D4FF]/60 text-[#00D4FF] hover:text-white hover:border-[#FF2E9A] hover:bg-[#0C0524] shadow-[0_0_16px_rgba(0,212,255,0.3)] flex items-center justify-center transition-all hover:-translate-y-0.5 cursor-pointer ${
            toast ? 'bottom-20 sm:bottom-5' : 'bottom-4 sm:bottom-5'
          }`}
        >
          <ArrowUp className="w-4 h-4" />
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
