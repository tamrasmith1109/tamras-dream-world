import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import { CheckCircle2 } from 'lucide-react';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { DEFAULT_PRODUCTS, DEFAULT_SETTINGS } from './data/defaults';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CosmicBackdrop } from './components/CosmicBackdrop';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { ShopSection } from './components/ShopSection';
import { AboutTamSection } from './components/AboutTamSection';
import { CustomOrderSection } from './components/CustomOrderSection';
import { ContactSection } from './components/ContactSection';
import { TestimonialsNewsletterFooter } from './components/TestimonialsNewsletterFooter';
import { CartAndOverlays } from './components/CartAndOverlays';
import { AdminPanel } from './components/AdminPanel';
import type {
  ActiveModal,
  CartItem,
  CustomSpec,
  MessageRecord,
  OrderRecord,
  Product,
  ProductCategory,
  StoreSettings,
} from './types';

const CART_STORAGE_KEY = 'tdw_cart_v1';
const WISHLIST_STORAGE_KEY = 'tdw_wishlist_v1';

function StorefrontApp() {
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [firestoreProducts, setFirestoreProducts] = useState<Product[]>([]);
  const [productsLoaded, setProductsLoaded] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState<'all' | ProductCategory>(
    'all',
  );
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [toast, setToast] = useState('');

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

  // Firebase Auth & Admin live data
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [messages, setMessages] = useState<MessageRecord[]>([]);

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

  // Listen to public storefront settings
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'public'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<StoreSettings>;
          setSettings({
            ...DEFAULT_SETTINGS,
            ...data,
          });
        }
      },
      (err) => {
        console.warn('Settings listener warning:', err.message);
      },
    );
    return unsub;
  }, []);

  // Listen to public products catalogue
  useEffect(() => {
    const q = query(collection(db, 'products'), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Product, 'id'>),
        }));
        setFirestoreProducts(list);
        setProductsLoaded(true);
      },
      (err) => {
        setProductsLoaded(true);
        console.warn('Products listener warning:', err.message);
      },
    );
    return unsub;
  }, []);

  // Auth listener & admin role check
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setOrders([]);
        setMessages([]);
        return;
      }

      if (
        nextUser.email === BOOTSTRAPPED_ADMIN_EMAIL &&
        nextUser.emailVerified
      ) {
        setIsAdmin(true);
        return;
      }

      try {
        const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsAdmin(adminSnap.exists());
      } catch {
        setIsAdmin(false);
      }
    });
    return unsub;
  }, []);

  // Live Orders & Messages listeners ONLY when authenticated Admin
  useEffect(() => {
    if (!isAdmin) return;

    const ordersQuery = query(
      collection(db, 'orders'),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const unsubOrders = onSnapshot(
      ordersQuery,
      (snap) => {
        setOrders(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<OrderRecord, 'id'>),
          })),
        );
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'orders');
      },
    );

    const messagesQuery = query(
      collection(db, 'messages'),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const unsubMessages = onSnapshot(
      messagesQuery,
      (snap) => {
        setMessages(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<MessageRecord, 'id'>),
          })),
        );
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'messages');
      },
    );

    return () => {
      unsubOrders();
      unsubMessages();
    };
  }, [isAdmin]);

  // Display Firestore products once seeded, otherwise starter gallery with blank prices
  const hasFirestoreProducts = firestoreProducts.length > 0;
  const displayProducts =
    productsLoaded && hasFirestoreProducts ? firestoreProducts : DEFAULT_PRODUCTS;

  const notifyUser = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlistIds((prev) => {
      const exists = prev.includes(productId);
      notifyUser(
        exists ? 'Removed from your favourites.' : 'Saved to your favourites!',
      );
      return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
  };

  const handleAddToCart = (product: Product, qty = 1) => {
    setCart((prev) => {
      const existingIndex = prev.findIndex(
        (item) => !item.isCustom && item.productId === product.id,
      );
      if (existingIndex >= 0) {
        const next = [...prev];
        next[existingIndex] = {
          ...next[existingIndex],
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
    notifyUser(`Added "${product.name}" to your Dream Cart!`);
  };

  const handleAddCustomToCart = (
    spec: CustomSpec,
    openCheckoutImmediately: boolean,
  ) => {
    const customItem: CartItem = {
      cartItemId: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: `Custom ${spec.pieceType}`,
      category: 'custom',
      imageUrl: '',
      colours: spec.coloursWanted,
      size: spec.size,
      price: '',
      quantity: 1,
      isCustom: true,
      customSpec: spec,
    };
    setCart((prev) => [...prev, customItem]);
    notifyUser(`Added Custom ${spec.pieceType} to your Dream Cart!`);
    if (openCheckoutImmediately) {
      setActiveModal('checkout');
    } else {
      setActiveModal('cart');
    }
  };

  const handleUpdateCartQty = (cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.cartItemId === cartItemId
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const handleRemoveCartItem = (cartItemId: string) => {
    setCart((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  };

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const unreadAdminCount = isAdmin
    ? orders.filter((o) => !o.isReadByAdmin).length +
      messages.filter((m) => !m.isReadByAdmin).length
    : 0;

  return (
    <div className="min-h-screen relative text-white selection:bg-[#FF2E9A] selection:text-white">
      <CosmicBackdrop />

      {/* 1. Announcement Bar & 2. Sticky Navbar */}
      <Navbar
        announcementText={settings.announcementText}
        logoUrl={settings.logoUrl}
        cartCount={cartCount}
        wishlistCount={wishlistIds.length}
        unreadAdminCount={unreadAdminCount}
        onSelectCategory={setSelectedCategory}
        onOpenSearch={() => setActiveModal('search')}
        onOpenWishlist={() => setActiveModal('wishlist')}
        onOpenCart={() => setActiveModal('cart')}
        onOpenAdmin={() => setActiveModal('admin')}
      />

      {/* Main Storefront Sections */}
      <main>
        {/* 3. Hero & 4. Trust Strip */}
        <HeroSection
          logoUrl={settings.logoUrl}
          onShopCategory={setSelectedCategory}
        />

        {/* 5. Shop / Gallery & 6. Product Detail Modal */}
        <ShopSection
          products={displayProducts}
          settings={settings}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          wishlistIds={wishlistIds}
          onToggleWishlist={handleToggleWishlist}
          onAddToCart={handleAddToCart}
        />

        {/* 7. About Tam (Placeholder Story Box) */}
        <AboutTamSection settings={settings} />

        {/* 8. Custom Dream Catchers & Sun Catchers Order Builder */}
        <CustomOrderSection onAddCustomToCart={handleAddCustomToCart} />

        {/* 9. Message Tam / Contact */}
        <ContactSection settings={settings} />

        {/* 10. Testimonials, 11. Newsletter, 12. Footer */}
        <TestimonialsNewsletterFooter
          settings={settings}
          onSelectCategory={setSelectedCategory}
          onOpenAdmin={() => setActiveModal('admin')}
        />
      </main>

      {/* Search, Wishlist, Cart, Checkout & Thank You Overlays */}
      <CartAndOverlays
        activeModal={activeModal}
        onClose={() => setActiveModal('none')}
        onSetModal={setActiveModal}
        products={displayProducts}
        settings={settings}
        cart={cart}
        wishlistIds={wishlistIds}
        onToggleWishlist={handleToggleWishlist}
        onAddToCart={handleAddToCart}
        onUpdateCartQty={handleUpdateCartQty}
        onRemoveCartItem={handleRemoveCartItem}
        onClearCart={() => setCart([])}
      />

      {/* Protected Admin Panel */}
      <AdminPanel
        isOpen={activeModal === 'admin'}
        onClose={() => setActiveModal('none')}
        user={user}
        isAdmin={isAdmin}
        products={displayProducts}
        hasFirestoreProducts={hasFirestoreProducts}
        settings={settings}
        orders={orders}
        messages={messages}
      />

      {/* Floating Cosmic Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-full bg-[#0C0524]/95 border-2 border-[#00FF9D] px-5 py-3 text-xs sm:text-sm font-display font-bold text-white shadow-[0_0_28px_rgba(0,255,157,0.45)] flex items-center gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 text-[#00FF9D] shrink-0" />
          {toast}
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
