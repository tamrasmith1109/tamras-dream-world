import React, { useEffect, useState } from 'react';
import {
  X,
  Lock,
  LogOut,
  Bell,
  Package,
  DollarSign,
  ShoppingBag,
  Mail,
  Settings,
  Globe,
  Plus,
  Pencil,
  Trash2,
  Upload,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  Copy,
  ShieldCheck,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
  signInAdminWithGoogle,
  signOutAdmin,
} from '../firebase';
import { DEFAULT_PRODUCTS } from '../data/defaults';
import { compressImageFile } from '../utils/imageCompress';
import type {
  DnsLookupResult,
  DomainProbeResult,
  MessageRecord,
  OrderRecord,
  OrderStatus,
  Product,
  ProductCategory,
  StoreSettings,
  SubscriberRecord,
} from '../types';

interface AdminPanelProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  isAdmin: boolean;
  products: Product[];
  hasFirestoreProducts: boolean;
  settings: StoreSettings;
  orders: OrderRecord[];
  messages: MessageRecord[];
}

type AdminTab =
  | 'orders'
  | 'products'
  | 'prices'
  | 'messages'
  | 'settings'
  | 'cloudflare';

interface ProductFormState {
  id?: string;
  name: string;
  category: ProductCategory;
  colours: string;
  size: string;
  materials: string;
  details: string;
  imageUrl: string;
  price: string;
  featured: boolean;
  inStock: boolean;
}

const EMPTY_PRODUCT_FORM: ProductFormState = {
  name: '',
  category: 'dream_catcher',
  colours: '',
  size: 'Medium',
  materials: '',
  details: '',
  imageUrl: '',
  price: '',
  featured: true,
  inStock: true,
};

export const AdminPanel: React.FC<AdminPanelProps> = ({
  isOpen,
  onClose,
  user,
  isAdmin,
  products,
  hasFirestoreProducts,
  settings,
  orders,
  messages,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  // Subscribers live list (loaded when admin is open & authenticated)
  const [subscribers, setSubscribers] = useState<SubscriberRecord[]>([]);

  // Product editor state
  const [showProductForm, setShowProductForm] = useState(false);
  const [productForm, setProductForm] =
    useState<ProductFormState>(EMPTY_PRODUCT_FORM);
  const [savingProduct, setSavingProduct] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [statusToast, setStatusToast] = useState('');

  // Quick Price Editor local drafts
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [enableRealPricesDraft, setEnableRealPricesDraft] = useState(
    settings.enableRealPrices,
  );
  const [currencyDraft, setCurrencyDraft] = useState(
    settings.currencySymbol || '$',
  );
  const [savingPrices, setSavingPrices] = useState(false);

  // Store Settings drafts
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  // Cloudflare live DNS check & deploy state
  const [cfDomain, setCfDomain] = useState(
    settings.domain || 'tamsdreamworld.com',
  );
  const [checkingDns, setCheckingDns] = useState(false);
  const [dnsResult, setDnsResult] = useState<DnsLookupResult | null>(null);
  const [probeResult, setProbeResult] = useState<DomainProbeResult | null>(null);
  const [cfError, setCfError] = useState('');
  const [ghRepoName, setGhRepoName] = useState('tamras-dream-world');
  const [pushingGh, setPushingGh] = useState(false);
  const [publishingCf, setPublishingCf] = useState(false);
  const [deployNotice, setDeployNotice] = useState('');

  useEffect(() => {
    setSettingsDraft(settings);
    setEnableRealPricesDraft(settings.enableRealPrices);
    setCurrencyDraft(settings.currencySymbol || '$');
    if (settings.domain) setCfDomain(settings.domain);
  }, [settings]);

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const p of products) {
      next[p.id] = p.price || '';
    }
    setPriceDrafts(next);
  }, [products]);

  // Load newsletter subscribers only when Admin Panel is open & verified
  useEffect(() => {
    if (!isOpen || !isAdmin) return;
    const subQuery = query(
      collection(db, 'subscribers'),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    const unsub = onSnapshot(
      subQuery,
      (snap) => {
        setSubscribers(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<SubscriberRecord, 'id'>),
          })),
        );
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'subscribers');
      },
    );
    return unsub;
  }, [isOpen, isAdmin]);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setStatusToast(msg);
    setTimeout(() => setStatusToast(''), 3500);
  };

  const unreadOrders = orders.filter((o) => !o.isReadByAdmin);
  const unreadMessages = messages.filter((m) => !m.isReadByAdmin);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInAdminWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Sign-in was cancelled or failed.',
      );
    } finally {
      setSigningIn(false);
    }
  };

  // Seed default products into Firestore so Admin can edit/price them live
  const seedStarterCatalogue = async () => {
    setSeeding(true);
    try {
      const batch = writeBatch(db);
      for (const item of DEFAULT_PRODUCTS) {
        const ref = doc(db, 'products', item.id);
        batch.set(ref, {
          name: item.name,
          category: item.category,
          colours: item.colours,
          size: item.size,
          materials: item.materials,
          details: item.details,
          imageUrl: item.imageUrl,
          price: '',
          featured: item.featured,
          inStock: item.inStock,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      showToast('Starter catalogue synced to database! You can now edit or add pieces.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'products');
    } finally {
      setSeeding(false);
    }
  };

  const handleProductImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 960, 0.82);
      setProductForm((prev) => ({ ...prev, imageUrl: dataUrl }));
      showToast('Photo uploaded & optimized!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Photo upload failed.');
    }
  };

  const handleSettingsImageUpload = async (
    field: 'logoUrl' | 'aboutPhotoUrl',
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 900, 0.85);
      setSettingsDraft((prev) => ({ ...prev, [field]: dataUrl }));
      showToast(
        field === 'logoUrl'
          ? 'New logo ready — click Save Settings to apply everywhere!'
          : 'About Tam photo ready — click Save Settings to publish!',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.name.trim() || !productForm.imageUrl.trim()) {
      showToast('Please provide a product name and photo.');
      return;
    }

    setSavingProduct(true);
    const isEdit = Boolean(productForm.id);
    const productId =
      productForm.id ||
      `prod_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    try {
      if (isEdit && hasFirestoreProducts) {
        await updateDoc(doc(db, 'products', productId), {
          name: productForm.name.trim().slice(0, 120),
          category: productForm.category,
          colours: (productForm.colours.trim() || 'Custom Colours').slice(0, 160),
          size: (productForm.size.trim() || 'Medium').slice(0, 80),
          materials: (productForm.materials.trim() || 'Handmade mixed media').slice(
            0,
            240,
          ),
          details: (productForm.details.trim() || 'Handmade by Tamra.').slice(
            0,
            1500,
          ),
          imageUrl: productForm.imageUrl.trim(),
          price: productForm.price.trim().slice(0, 40),
          featured: productForm.featured,
          inStock: productForm.inStock,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'products', productId), {
          name: productForm.name.trim().slice(0, 120),
          category: productForm.category,
          colours: (productForm.colours.trim() || 'Custom Colours').slice(0, 160),
          size: (productForm.size.trim() || 'Medium').slice(0, 80),
          materials: (productForm.materials.trim() || 'Handmade mixed media').slice(
            0,
            240,
          ),
          details: (productForm.details.trim() || 'Handmade by Tamra.').slice(
            0,
            1500,
          ),
          imageUrl: productForm.imageUrl.trim(),
          price: productForm.price.trim().slice(0, 40),
          featured: productForm.featured,
          inStock: productForm.inStock,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setShowProductForm(false);
      setProductForm(EMPTY_PRODUCT_FORM);
      showToast(isEdit ? 'Product updated live!' : 'New product published to Shop!');
    } catch (err) {
      handleFirestoreError(
        err,
        isEdit ? OperationType.UPDATE : OperationType.CREATE,
        `products/${productId}`,
      );
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      await deleteDoc(doc(db, 'products', productId));
      showToast('Product removed from catalogue.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `products/${productId}`);
    }
  };

  // One-place Quick Price Editor save
  const handleSaveAllPrices = async () => {
    setSavingPrices(true);
    try {
      const batch = writeBatch(db);
      // Save pricing mode toggle + currency in settings/public
      batch.set(doc(db, 'settings', 'public'), {
        tamEmail: (settingsDraft.tamEmail || '').trim().slice(0, 160),
        domain: (settingsDraft.domain || 'tamsdreamworld.com').trim().slice(0, 120),
        announcementText: (
          settingsDraft.announcementText || "✦ ENTER TAMRA'S DREAM WORLD ✦"
        )
          .trim()
          .slice(0, 160),
        aboutStory: (settingsDraft.aboutStory || '').slice(0, 3000),
        aboutPhotoUrl: settingsDraft.aboutPhotoUrl || '',
        logoUrl: settingsDraft.logoUrl || '',
        enableRealPrices: enableRealPricesDraft,
        currencySymbol: (currencyDraft || '$').trim().slice(0, 5),
        updatedAt: serverTimestamp(),
      });

      // Save each product's price (creates in Firestore if still using defaults)
      for (const prod of products) {
        const ref = doc(db, 'products', prod.id);
        const newPrice = (priceDrafts[prod.id] || '').trim().slice(0, 40);
        if (hasFirestoreProducts) {
          batch.update(ref, {
            price: newPrice,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(ref, {
            name: prod.name,
            category: prod.category,
            colours: prod.colours,
            size: prod.size,
            materials: prod.materials,
            details: prod.details,
            imageUrl: prod.imageUrl,
            price: newPrice,
            featured: prod.featured,
            inStock: prod.inStock,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();
      showToast('All prices & storefront pricing mode saved!');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'products');
    } finally {
      setSavingPrices(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await setDoc(doc(db, 'settings', 'public'), {
        tamEmail: (settingsDraft.tamEmail || '').trim().slice(0, 160),
        domain: (settingsDraft.domain || 'tamsdreamworld.com').trim().slice(0, 120),
        announcementText: (
          settingsDraft.announcementText || "✦ ENTER TAMRA'S DREAM WORLD ✦"
        )
          .trim()
          .slice(0, 160),
        aboutStory: (settingsDraft.aboutStory || '').slice(0, 3000),
        aboutPhotoUrl: settingsDraft.aboutPhotoUrl || '',
        logoUrl: settingsDraft.logoUrl || '',
        enableRealPrices: settingsDraft.enableRealPrices,
        currencySymbol: (settingsDraft.currencySymbol || '$').trim().slice(0, 5),
        updatedAt: serverTimestamp(),
      });
      showToast('Store settings saved & live across the website!');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/public');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleUpdateOrder = async (
    orderId: string,
    patch: { status?: OrderStatus; isReadByAdmin?: boolean; adminNotes?: string },
  ) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
      showToast('Order updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    try {
      await deleteDoc(doc(db, 'orders', orderId));
      showToast('Order deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `orders/${orderId}`);
    }
  };

  const handleUpdateMessage = async (
    messageId: string,
    patch: { status?: 'new' | 'replied' | 'archived'; isReadByAdmin?: boolean },
  ) => {
    try {
      await updateDoc(doc(db, 'messages', messageId), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `messages/${messageId}`);
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    try {
      await deleteDoc(doc(db, 'messages', messageId));
      showToast('Message removed.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `messages/${messageId}`);
    }
  };

  const handleCheckCloudflareDns = async () => {
    setCfError('');
    setCheckingDns(true);
    try {
      const target = cfDomain.trim() || 'tamsdreamworld.com';
      const [dnsRes, probeRes] = await Promise.all([
        fetch(`/api/dns/lookup?domain=${encodeURIComponent(target)}`),
        fetch(`/api/domain/probe?domain=${encodeURIComponent(target)}`),
      ]);
      const dnsJson = await dnsRes.json();
      const probeJson = await probeRes.json();
      if (!dnsRes.ok) {
        setCfError(dnsJson.error || 'Unable to query DNS.');
      } else {
        setDnsResult(dnsJson);
        setProbeResult(probeJson);
      }
    } catch (err) {
      setCfError(
        err instanceof Error ? err.message : 'Failed to reach DNS checker.',
      );
    } finally {
      setCheckingDns(false);
    }
  };

  const handlePushToGithub = async () => {
    setCfError('');
    setDeployNotice('');
    setPushingGh(true);
    try {
      const idToken = user ? await user.getIdToken() : '';
      const res = await fetch('/api/deploy/github-push', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
        },
        body: JSON.stringify({ repoName: ghRepoName.trim() || 'tamras-dream-world' }),
      });
      const json = await res.json();
      if (!res.ok) {
        setCfError(json.error || 'GitHub push failed.');
      } else {
        setDeployNotice(
          `Pushed ${json.filesPushed} files to ${json.repoUrl} (branch: ${json.branch}).`,
        );
      }
    } catch (err) {
      setCfError(err instanceof Error ? err.message : 'GitHub push failed.');
    } finally {
      setPushingGh(false);
    }
  };

  const handlePublishToCloudflare = async () => {
    setCfError('');
    setDeployNotice('');
    setPublishingCf(true);
    try {
      const idToken = user ? await user.getIdToken() : '';
      const res = await fetch('/api/deploy/cloudflare-publish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
        },
        body: JSON.stringify({ projectName: 'tamras-dream-world' }),
      });
      const json = await res.json();
      if (!res.ok) {
        setCfError(json.error || 'Cloudflare publish failed.');
      } else {
        setDeployNotice(
          `Published live to Cloudflare Pages (${json.deploymentUrl}) & ${cfDomain}!`,
        );
      }
    } catch (err) {
      setCfError(err instanceof Error ? err.message : 'Cloudflare publish failed.');
    } finally {
      setPublishingCf(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-[#04010C]/92 backdrop-blur-lg flex items-center justify-center p-2 sm:p-5 overflow-y-auto"
    >
      <div className="cosmic-panel w-full max-w-6xl max-h-[94vh] flex flex-col overflow-hidden border-[#FFD166]/55 shadow-[0_0_65px_rgba(123,47,255,0.38)]">
        {/* Top Admin Header */}
        <div className="p-4 sm:p-6 border-b border-white/10 bg-[#0A041E]/95 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FF2E9A] via-[#7B2FFF] to-[#00D4FF] flex items-center justify-center shadow-[0_0_20px_rgba(255,46,154,0.5)]">
              <Lock className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-display font-black uppercase text-lg sm:text-2xl heading-cosmic">
                Tamra&apos;s Admin Panel
              </h2>
              <p className="text-xs text-[#7CF2C0]">
                {isAdmin
                  ? `Signed in as ${user?.email}`
                  : 'Protected Studio Dashboard — Customers Cannot Access'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {user && (
              <button
                type="button"
                onClick={() => signOutAdmin()}
                className="px-3.5 py-2 rounded-full bg-white/5 border border-white/15 hover:border-[#FF2E9A] text-xs font-display font-bold uppercase text-[#E9D5FF] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Admin Panel"
              className="icon-btn-neon w-10 h-10"
            >
              <X className="w-5 h-5 text-[#FF6FB5]" />
            </button>
          </div>
        </div>

        {/* Auth Gate if not Admin */}
        {!isAdmin ? (
          <div className="p-8 sm:p-14 text-center max-w-lg mx-auto space-y-6">
            <div className="mx-auto w-16 h-16 rounded-full bg-[#FFD166]/15 border border-[#FFD166] flex items-center justify-center shadow-[0_0_28px_rgba(255,209,102,0.35)]">
              <ShieldCheck className="w-8 h-8 text-[#FFD166]" />
            </div>
            <h3 className="font-display font-black uppercase text-2xl sm:text-3xl heading-cosmic">
              Store Owner Sign-In
            </h3>
            <p className="text-sm sm:text-base text-[#E9D5FF] leading-relaxed">
              Sign in with your authorized owner Google account (
              <span className="text-[#00D4FF] font-semibold">
                {BOOTSTRAPPED_ADMIN_EMAIL}
              </span>
              ) to manage products, update prices, upload photos &amp; logo, and view
              real-time customer orders.
            </p>

            {user && !isAdmin && (
              <div className="rounded-2xl bg-[#FF2E9A]/20 border border-[#FF2E9A] p-4 text-sm text-white">
                Signed in as <strong>{user.email}</strong>, which is not on the store
                admin list. Sign out and sign in with {BOOTSTRAPPED_ADMIN_EMAIL}.
              </div>
            )}

            {authError && (
              <div className="rounded-2xl bg-[#FF2E9A]/20 border border-[#FF2E9A] p-3 text-sm text-white">
                {authError}
              </div>
            )}

            <button
              type="button"
              disabled={signingIn}
              onClick={handleGoogleSignIn}
              className="btn-neon-primary w-full sm:w-auto px-8 text-sm"
            >
              <Lock className="w-4 h-4" />
              {signingIn ? 'Opening Google Sign-In...' : 'Unlock Admin With Google'}
            </button>
          </div>
        ) : (
          <>
            {/* Live New Order Notification Banner */}
            {(unreadOrders.length > 0 || unreadMessages.length > 0) && (
              <div className="px-4 sm:px-6 py-3 bg-gradient-to-r from-[#FF2E9A]/30 via-[#7B2FFF]/35 to-[#00FF9D]/25 border-b border-[#FF2E9A]/50 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                <div className="flex items-center gap-2 font-display font-bold text-white">
                  <Bell className="w-4 h-4 text-[#00FF9D] animate-bounce" />
                  <span>
                    {unreadOrders.length > 0
                      ? `New Order Alert! ${unreadOrders.length} unread order${
                          unreadOrders.length > 1 ? 's' : ''
                        }`
                      : ''}
                    {unreadOrders.length > 0 && unreadMessages.length > 0 ? ' • ' : ''}
                    {unreadMessages.length > 0
                      ? `${unreadMessages.length} new customer message${
                          unreadMessages.length > 1 ? 's' : ''
                        }`
                      : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setActiveTab(unreadOrders.length > 0 ? 'orders' : 'messages')
                  }
                  className="px-3 py-1 rounded-full bg-[#00FF9D] text-[#070312] font-display font-black uppercase text-xs cursor-pointer"
                >
                  View Now
                </button>
              </div>
            )}

            {/* Admin Navigation Tabs */}
            <div className="px-4 sm:px-6 py-3 border-b border-white/10 bg-[#080318] flex items-center gap-2 overflow-x-auto">
              {[
                {
                  id: 'orders' as const,
                  label: 'Orders',
                  icon: ShoppingBag,
                  badge: unreadOrders.length,
                },
                {
                  id: 'products' as const,
                  label: 'Products',
                  icon: Package,
                  badge: 0,
                },
                {
                  id: 'prices' as const,
                  label: 'Quick Price Editor',
                  icon: DollarSign,
                  badge: 0,
                },
                {
                  id: 'messages' as const,
                  label: 'Messages & Club',
                  icon: Mail,
                  badge: unreadMessages.length,
                },
                {
                  id: 'settings' as const,
                  label: 'Store Settings',
                  icon: Settings,
                  badge: 0,
                },
                {
                  id: 'cloudflare' as const,
                  label: 'Cloudflare & Domain',
                  icon: Globe,
                  badge: 0,
                },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-full font-display font-bold uppercase text-xs tracking-wider border transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-[#FF2E9A] to-[#00D4FF] text-white border-white shadow-[0_0_18px_rgba(255,46,154,0.45)]'
                        : 'bg-white/5 text-[#E9D5FF] border-white/10 hover:border-[#00D4FF]/60'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                    {tab.badge > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#00FF9D] text-[#070312] text-[10px] font-black">
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {statusToast && (
              <div className="mx-6 mt-4 rounded-xl bg-[#00FF9D]/15 border border-[#00FF9D] px-4 py-2.5 text-sm text-[#7CF2C0] font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#00FF9D]" />
                {statusToast}
              </div>
            )}

            {/* Main Scrollable Tab Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
              {/* TAB 1: ORDERS */}
              {activeTab === 'orders' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display font-black uppercase text-xl text-white">
                      Incoming Orders &amp; Custom Requests ({orders.length})
                    </h3>
                  </div>

                  {orders.length === 0 ? (
                    <div className="rounded-3xl bg-white/5 border border-white/10 p-10 text-center text-[#E9D5FF]">
                      No orders yet. When a shopper submits a normal or custom order, it
                      appears here in real time!
                    </div>
                  ) : (
                    orders.map((ord) => (
                      <div
                        key={ord.id}
                        className={`rounded-3xl p-5 border space-y-4 ${
                          !ord.isReadByAdmin
                            ? 'bg-[#FF2E9A]/10 border-[#FF2E9A] shadow-[0_0_24px_rgba(255,46,154,0.22)]'
                            : 'bg-white/5 border-white/15'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display font-black text-lg text-[#FFD166]">
                                {ord.orderNumber}
                              </span>
                              {!ord.isReadByAdmin && (
                                <span className="px-2.5 py-0.5 rounded-full bg-[#FF2E9A] text-white text-[11px] font-black uppercase">
                                  New Order!
                                </span>
                              )}
                              {ord.hasCustomItems && (
                                <span className="px-2.5 py-0.5 rounded-full bg-[#00FF9D]/20 border border-[#00FF9D] text-[#00FF9D] text-[11px] font-black uppercase">
                                  Custom Creation
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-white font-semibold">
                              {ord.customerName} •{' '}
                              <a
                                href={`mailto:${ord.customerEmail}`}
                                className="text-[#00D4FF] hover:underline"
                              >
                                {ord.customerEmail}
                              </a>
                              {ord.customerPhone ? ` • ${ord.customerPhone}` : ''}
                            </p>
                            <p className="text-xs text-[#E9D5FF]">
                              <strong>Delivery:</strong> {ord.deliveryAddress}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              value={ord.status}
                              onChange={(e) =>
                                handleUpdateOrder(ord.id, {
                                  status: e.target.value as OrderStatus,
                                  isReadByAdmin: true,
                                })
                              }
                              className="rounded-full bg-[#070312] border border-[#00D4FF]/60 px-3.5 py-2 text-xs font-display font-bold uppercase text-white"
                            >
                              <option value="new">New</option>
                              <option value="contacted">Contacted</option>
                              <option value="in_progress">In Progress</option>
                              <option value="shipped">Shipped</option>
                              <option value="completed">Completed</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                            {!ord.isReadByAdmin && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateOrder(ord.id, { isReadByAdmin: true })
                                }
                                className="px-3 py-2 rounded-full bg-[#00FF9D] text-[#070312] text-xs font-black uppercase cursor-pointer"
                              >
                                Mark Read
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteOrder(ord.id)}
                              className="p-2 rounded-full bg-white/5 hover:bg-[#FF2E9A]/25 text-[#FF6FB5] cursor-pointer"
                              aria-label="Delete order"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Items inside Order */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {ord.items.map((it, idx) => (
                            <div
                              key={idx}
                              className="rounded-2xl bg-[#070312]/80 border border-white/10 p-3.5 text-xs space-y-1"
                            >
                              <p className="font-bold text-white text-sm">
                                {it.name} ×{it.quantity} —{' '}
                                <span className="text-[#00FF9D]">{it.price}</span>
                              </p>
                              <p className="text-[#00D4FF]">
                                Colours: {it.colours} | Size: {it.size}
                              </p>
                              {it.budgetOrDate && (
                                <p className="text-[#FFD166]">
                                  Budget/Date: {it.budgetOrDate}
                                </p>
                              )}
                              {it.customDescription && (
                                <p className="text-[#E9D5FF] pt-1 border-t border-white/10 whitespace-pre-line">
                                  <strong className="text-[#FF6FB5]">
                                    Custom Description:
                                  </strong>{' '}
                                  {it.customDescription}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>

                        {ord.notes && (
                          <p className="text-xs text-[#E9D5FF] bg-white/5 rounded-xl p-3">
                            <strong className="text-[#00D4FF]">Customer Notes:</strong>{' '}
                            {ord.notes}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 2: PRODUCTS CRUD */}
              {activeTab === 'products' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display font-black uppercase text-xl text-white">
                        Manage Shop Catalogue ({products.length})
                      </h3>
                      <p className="text-xs text-[#E9D5FF]">
                        Add new pieces, swap photos, or edit specs. Changes appear
                        immediately in the Shop!
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      {!hasFirestoreProducts && (
                        <button
                          type="button"
                          disabled={seeding}
                          onClick={seedStarterCatalogue}
                          className="btn-neon-blue text-xs px-5 min-h-[42px]"
                        >
                          <Sparkles className="w-4 h-4" />
                          {seeding ? 'Syncing...' : 'Save Starter Pieces To DB'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setProductForm(EMPTY_PRODUCT_FORM);
                          setShowProductForm(true);
                        }}
                        className="btn-neon-green text-xs px-5 min-h-[42px]"
                      >
                        <Plus className="w-4 h-4" />
                        Add New Product
                      </button>
                    </div>
                  </div>

                  {/* Product Create/Edit Form */}
                  {showProductForm && (
                    <form
                      onSubmit={handleSaveProduct}
                      className="rounded-3xl bg-[#11062B] border border-[#00D4FF]/60 p-5 sm:p-6 space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="font-display font-black uppercase text-base text-[#00D4FF]">
                          {productForm.id ? 'Edit Product' : 'Add New Handmade Piece'}
                        </h4>
                        <button
                          type="button"
                          onClick={() => setShowProductForm(false)}
                          className="text-xs text-[#FF6FB5] hover:underline cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <input
                          type="text"
                          required
                          value={productForm.name}
                          onChange={(e) =>
                            setProductForm((p) => ({ ...p, name: e.target.value }))
                          }
                          placeholder="Product Name *"
                          className="cosmic-input"
                        />
                        <select
                          value={productForm.category}
                          onChange={(e) =>
                            setProductForm((p) => ({
                              ...p,
                              category: e.target.value as ProductCategory,
                            }))
                          }
                          className="cosmic-input"
                        >
                          <option value="sun_catcher">Sun Catcher</option>
                          <option value="dream_catcher">Dream Catcher</option>
                          <option value="custom">Custom</option>
                        </select>
                        <input
                          type="text"
                          value={productForm.colours}
                          onChange={(e) =>
                            setProductForm((p) => ({ ...p, colours: e.target.value }))
                          }
                          placeholder="Colours (e.g. Electric Blue, Hot Pink, Gold)"
                          className="cosmic-input"
                        />
                        <input
                          type="text"
                          value={productForm.size}
                          onChange={(e) =>
                            setProductForm((p) => ({ ...p, size: e.target.value }))
                          }
                          placeholder="Size (e.g. Medium — 22cm hoop)"
                          className="cosmic-input"
                        />
                        <input
                          type="text"
                          value={productForm.materials}
                          onChange={(e) =>
                            setProductForm((p) => ({
                              ...p,
                              materials: e.target.value,
                            }))
                          }
                          placeholder="Materials (e.g. K9 crystal prisms, feathers, brass)"
                          className="cosmic-input"
                        />
                        <input
                          type="text"
                          value={productForm.price}
                          onChange={(e) =>
                            setProductForm((p) => ({ ...p, price: e.target.value }))
                          }
                          placeholder="Price (leave blank for 'Price Coming Soon')"
                          className="cosmic-input"
                        />
                      </div>

                      <textarea
                        rows={3}
                        value={productForm.details}
                        onChange={(e) =>
                          setProductForm((p) => ({ ...p, details: e.target.value }))
                        }
                        placeholder="Full product description & special details..."
                        className="cosmic-input"
                      />

                      {/* Photo Upload or URL */}
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                        <div className="sm:col-span-5">
                          <label className="btn-neon-outline w-full text-xs cursor-pointer">
                            <Upload className="w-4 h-4" />
                            Upload Product Photo
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleProductImageUpload}
                              className="hidden"
                            />
                          </label>
                        </div>
                        <div className="sm:col-span-7">
                          <input
                            type="text"
                            value={productForm.imageUrl}
                            onChange={(e) =>
                              setProductForm((p) => ({
                                ...p,
                                imageUrl: e.target.value,
                              }))
                            }
                            placeholder="...or paste an image URL"
                            className="cosmic-input text-xs"
                          />
                        </div>
                      </div>

                      {productForm.imageUrl && (
                        <img
                          src={productForm.imageUrl}
                          alt="Preview"
                          className="w-28 h-20 rounded-xl object-cover border border-[#00D4FF]"
                        />
                      )}

                      <button
                        type="submit"
                        disabled={savingProduct}
                        className="btn-neon-primary text-xs px-8"
                      >
                        {savingProduct ? 'Saving...' : 'Save Product Live'}
                      </button>
                    </form>
                  )}

                  {/* Product List */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {products.map((prod) => (
                      <div
                        key={prod.id}
                        className="rounded-2xl bg-white/5 border border-white/15 p-4 flex gap-4 items-center"
                      >
                        <img
                          src={prod.imageUrl}
                          alt={prod.name}
                          className="w-20 h-20 rounded-xl object-cover shrink-0"
                        />
                        <div className="flex-1 min-w-0 space-y-1">
                          <p className="font-display font-bold text-white truncate">
                            {prod.name}
                          </p>
                          <p className="text-xs text-[#00D4FF] truncate">
                            {prod.colours}
                          </p>
                          <p className="text-xs font-bold text-[#00FF9D]">
                            {prod.price
                              ? `${settings.currencySymbol}${prod.price}`
                              : 'Price Coming Soon'}
                          </p>
                        </div>
                        <div className="flex flex-col gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setProductForm({
                                id: prod.id,
                                name: prod.name,
                                category: prod.category,
                                colours: prod.colours,
                                size: prod.size,
                                materials: prod.materials,
                                details: prod.details,
                                imageUrl: prod.imageUrl,
                                price: prod.price || '',
                                featured: prod.featured,
                                inStock: prod.inStock,
                              });
                              setShowProductForm(true);
                            }}
                            className="p-2 rounded-full bg-[#00D4FF]/20 text-[#00D4FF] hover:bg-[#00D4FF]/35 cursor-pointer"
                            aria-label="Edit product"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          {hasFirestoreProducts && (
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(prod.id)}
                              className="p-2 rounded-full bg-[#FF2E9A]/20 text-[#FF6FB5] hover:bg-[#FF2E9A]/35 cursor-pointer"
                              aria-label="Delete product"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: ONE-PLACE QUICK PRICE EDITOR */}
              {activeTab === 'prices' && (
                <div className="space-y-6">
                  <div className="rounded-3xl bg-gradient-to-r from-[#FF2E9A]/15 via-[#7B2FFF]/20 to-[#00FF9D]/15 border border-[#00FF9D]/55 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h3 className="font-display font-black uppercase text-lg text-white">
                        Full E-Commerce Pricing Mode
                      </h3>
                      <p className="text-xs sm:text-sm text-[#E9D5FF]">
                        Turn OFF to display &ldquo;Price Coming Soon&rdquo; everywhere.
                        Turn ON whenever Tam is ready to show live prices!
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <select
                        value={currencyDraft}
                        onChange={(e) => setCurrencyDraft(e.target.value)}
                        className="rounded-full bg-[#070312] border border-[#FFD166]/60 px-3 py-2 text-sm font-bold text-[#FFD166]"
                        aria-label="Currency symbol"
                      >
                        <option value="$">$ (USD/NZD/AUD)</option>
                        <option value="NZ$">NZ$</option>
                        <option value="A$">A$</option>
                        <option value="£">£</option>
                        <option value="€">€</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setEnableRealPricesDraft((v) => !v)}
                        className={`px-5 py-2.5 rounded-full font-display font-black uppercase text-xs tracking-wider border cursor-pointer transition-all ${
                          enableRealPricesDraft
                            ? 'bg-[#00FF9D] text-[#070312] border-white shadow-[0_0_20px_rgba(0,255,157,0.6)]'
                            : 'bg-white/10 text-[#E9D5FF] border-white/25'
                        }`}
                      >
                        {enableRealPricesDraft
                          ? 'Real Prices: ON'
                          : 'Coming Soon Mode: ON'}
                      </button>
                    </div>
                  </div>

                  {/* Single Table for Editing All Prices In One Place */}
                  <div className="rounded-3xl bg-white/5 border border-white/15 overflow-hidden">
                    <div className="divide-y divide-white/10">
                      {products.map((prod) => (
                        <div
                          key={prod.id}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={prod.imageUrl}
                              alt={prod.name}
                              className="w-12 h-12 rounded-xl object-cover shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-display font-bold text-white truncate">
                                {prod.name}
                              </p>
                              <p className="text-xs text-[#00D4FF]">{prod.size}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 sm:w-56">
                            <span className="text-[#FFD166] font-black">
                              {currencyDraft}
                            </span>
                            <input
                              type="text"
                              value={priceDrafts[prod.id] ?? ''}
                              onChange={(e) =>
                                setPriceDrafts((prev) => ({
                                  ...prev,
                                  [prod.id]: e.target.value,
                                }))
                              }
                              placeholder="Blank = Coming Soon"
                              className="cosmic-input py-2 text-sm"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={savingPrices}
                    onClick={handleSaveAllPrices}
                    className="btn-neon-green text-sm px-8"
                  >
                    <DollarSign className="w-4 h-4" />
                    {savingPrices ? 'Saving All Prices...' : 'Save All Prices & Mode'}
                  </button>
                </div>
              )}

              {/* TAB 4: MESSAGES & DREAM CLUB */}
              {activeTab === 'messages' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-8 space-y-4">
                    <h3 className="font-display font-black uppercase text-xl text-white">
                      Customer Messages ({messages.length})
                    </h3>
                    {messages.length === 0 ? (
                      <div className="rounded-2xl bg-white/5 border border-white/10 p-8 text-center text-sm text-[#E9D5FF]">
                        No customer messages yet.
                      </div>
                    ) : (
                      messages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`rounded-2xl p-4 border space-y-2.5 ${
                            !msg.isReadByAdmin
                              ? 'bg-[#00D4FF]/10 border-[#00D4FF]'
                              : 'bg-white/5 border-white/15'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="font-display font-bold text-white">
                                {msg.senderName}
                              </p>
                              <a
                                href={`mailto:${msg.senderEmail}?subject=${encodeURIComponent(
                                  "Re: Your message to Tamra's Dream World",
                                )}`}
                                className="text-xs text-[#00D4FF] hover:underline"
                              >
                                {msg.senderEmail}
                              </a>
                            </div>
                            <div className="flex items-center gap-2">
                              {!msg.isReadByAdmin && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateMessage(msg.id, {
                                      isReadByAdmin: true,
                                      status: 'replied',
                                    })
                                  }
                                  className="px-3 py-1 rounded-full bg-[#00FF9D] text-[#070312] text-xs font-black uppercase cursor-pointer"
                                >
                                  Mark Read
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteMessage(msg.id)}
                                className="p-1.5 rounded-full bg-white/5 text-[#FF6FB5] hover:bg-[#FF2E9A]/25 cursor-pointer"
                                aria-label="Delete message"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                          <p className="text-sm text-[#E9D5FF] whitespace-pre-line">
                            {msg.body}
                          </p>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Dream Club Subscribers */}
                  <div className="lg:col-span-4 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display font-black uppercase text-lg text-[#00FF9D]">
                        Dream Club ({subscribers.length})
                      </h3>
                      {subscribers.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(
                              subscribers.map((s) => s.email).join(', '),
                            );
                            showToast('Subscriber emails copied!');
                          }}
                          className="inline-flex items-center gap-1 text-xs text-[#00D4FF] hover:underline cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          Copy All
                        </button>
                      )}
                    </div>
                    <div className="rounded-2xl bg-white/5 border border-white/15 p-4 space-y-2 max-h-96 overflow-y-auto">
                      {subscribers.length === 0 ? (
                        <p className="text-xs text-[#E9D5FF]/70">
                          Newsletter signups will appear here.
                        </p>
                      ) : (
                        subscribers.map((sub) => (
                          <div
                            key={sub.id}
                            className="text-xs text-white py-1.5 border-b border-white/10 last:border-0 break-all"
                          >
                            {sub.email}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: STORE SETTINGS (TAM'S EMAIL, LOGO UPLOAD, ABOUT STORY) */}
              {activeTab === 'settings' && (
                <form onSubmit={handleSaveSettings} className="space-y-6 max-w-3xl">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-display font-bold uppercase tracking-wider text-[#00D4FF]">
                        Tam&apos;s Email (Contact, Footer &amp; Order Alerts)
                      </label>
                      <input
                        type="email"
                        value={settingsDraft.tamEmail}
                        onChange={(e) =>
                          setSettingsDraft((s) => ({ ...s, tamEmail: e.target.value }))
                        }
                        placeholder="tamra@tamsdreamworld.com"
                        className="cosmic-input"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-display font-bold uppercase tracking-wider text-[#FF6FB5]">
                        Store Domain
                      </label>
                      <input
                        type="text"
                        value={settingsDraft.domain}
                        onChange={(e) =>
                          setSettingsDraft((s) => ({ ...s, domain: e.target.value }))
                        }
                        placeholder="tamsdreamworld.com"
                        className="cosmic-input"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-display font-bold uppercase tracking-wider text-[#00FF9D]">
                      Top Announcement Bar Text
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.announcementText}
                      onChange={(e) =>
                        setSettingsDraft((s) => ({
                          ...s,
                          announcementText: e.target.value,
                        }))
                      }
                      className="cosmic-input"
                    />
                  </div>

                  {/* 1-Click Exact Brand Logo Upload */}
                  <div className="rounded-2xl bg-white/5 border border-[#FFD166]/45 p-5 space-y-3">
                    <p className="font-display font-extrabold uppercase text-xs tracking-wider text-[#FFD166]">
                      Upload Your Exact Brand Logo (Updates Navbar, Hero, About, Checkout &amp; Footer)
                    </p>
                    <div className="flex flex-wrap items-center gap-4">
                      <label className="btn-neon-outline text-xs cursor-pointer">
                        <Upload className="w-4 h-4" />
                        Upload Logo Image
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleSettingsImageUpload('logoUrl', e)}
                          className="hidden"
                        />
                      </label>
                      {settingsDraft.logoUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setSettingsDraft((s) => ({ ...s, logoUrl: '' }))
                          }
                          className="text-xs text-[#FF6FB5] hover:underline cursor-pointer"
                        >
                          Reset to Default Logo
                        </button>
                      )}
                    </div>
                  </div>

                  {/* About Tam Story + Photo */}
                  <div className="rounded-2xl bg-white/5 border border-[#00D4FF]/45 p-5 space-y-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-display font-bold uppercase tracking-wider text-[#00D4FF]">
                        About Tamra Story Box (Leave empty to keep placeholder)
                      </label>
                      <textarea
                        rows={5}
                        value={settingsDraft.aboutStory}
                        onChange={(e) =>
                          setSettingsDraft((s) => ({
                            ...s,
                            aboutStory: e.target.value,
                          }))
                        }
                        placeholder="Write Tamra's real story here..."
                        className="cosmic-input"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-4">
                      <label className="btn-neon-blue text-xs cursor-pointer">
                        <Upload className="w-4 h-4" />
                        Upload About Tam Photo
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) =>
                            handleSettingsImageUpload('aboutPhotoUrl', e)
                          }
                          className="hidden"
                        />
                      </label>
                      {settingsDraft.aboutPhotoUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setSettingsDraft((s) => ({ ...s, aboutPhotoUrl: '' }))
                          }
                          className="text-xs text-[#FF6FB5] hover:underline cursor-pointer"
                        >
                          Clear About Photo
                        </button>
                      )}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="btn-neon-primary text-sm px-8"
                  >
                    {savingSettings ? 'Saving Settings...' : 'Save Store Settings'}
                  </button>
                </form>
              )}

              {/* TAB 6: CLOUDFLARE & DOMAIN CHECKER */}
              {activeTab === 'cloudflare' && (
                <div className="space-y-6 max-w-4xl">
                  <div className="rounded-3xl bg-white/5 border border-[#00D4FF]/50 p-6 space-y-4">
                    <h3 className="font-display font-black uppercase text-xl text-[#00D4FF]">
                      Live Cloudflare &amp; DNS Check — {cfDomain}
                    </h3>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        type="text"
                        value={cfDomain}
                        onChange={(e) => setCfDomain(e.target.value)}
                        placeholder="tamsdreamworld.com"
                        className="cosmic-input flex-1"
                      />
                      <button
                        type="button"
                        disabled={checkingDns}
                        onClick={handleCheckCloudflareDns}
                        className="btn-neon-blue text-xs px-6 shrink-0"
                      >
                        <RefreshCw
                          className={`w-4 h-4 ${checkingDns ? 'animate-spin' : ''}`}
                        />
                        {checkingDns ? 'Checking...' : 'Check Live DNS & SSL'}
                      </button>
                    </div>

                    {cfError && (
                      <p className="text-sm text-[#FF6FB5] font-semibold">{cfError}</p>
                    )}

                    {dnsResult && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
                        <div className="rounded-2xl bg-[#070312]/80 border border-white/10 p-4">
                          <span className="text-[#E9D5FF]/70 block">
                            Cloudflare Nameservers
                          </span>
                          <strong
                            className={
                              dnsResult.usesCloudflareNs
                                ? 'text-[#00FF9D] text-sm'
                                : 'text-[#FFD166] text-sm'
                            }
                          >
                            {dnsResult.usesCloudflareNs
                              ? 'Active on Cloudflare'
                              : 'Not Yet Pointed'}
                          </strong>
                        </div>
                        <div className="rounded-2xl bg-[#070312]/80 border border-white/10 p-4">
                          <span className="text-[#E9D5FF]/70 block">HTTPS / SSL</span>
                          <strong
                            className={
                              probeResult?.httpsOk
                                ? 'text-[#00FF9D] text-sm'
                                : 'text-[#FFD166] text-sm'
                            }
                          >
                            {probeResult?.httpsOk
                              ? `Live (HTTP ${probeResult.statusCode})`
                              : 'Waiting for Live Deploy'}
                          </strong>
                        </div>
                        <div className="rounded-2xl bg-[#070312]/80 border border-white/10 p-4">
                          <span className="text-[#E9D5FF]/70 block">
                            Cloudflare Edge Proxy
                          </span>
                          <strong
                            className={
                              probeResult?.proxiedByCloudflare
                                ? 'text-[#00FF9D] text-sm'
                                : 'text-[#E9D5FF] text-sm'
                            }
                          >
                            {probeResult?.proxiedByCloudflare ? 'Proxied' : 'Pending'}
                          </strong>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="rounded-3xl bg-white/5 border border-[#FF2E9A]/50 p-6 space-y-4">
                    <h4 className="font-display font-black uppercase text-base text-[#FF6FB5]">
                      One-Click GitHub Push &amp; Cloudflare Publish
                    </h4>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        type="text"
                        value={ghRepoName}
                        onChange={(e) => setGhRepoName(e.target.value)}
                        placeholder="tamras-dream-world"
                        className="cosmic-input flex-1"
                      />
                      <button
                        type="button"
                        disabled={pushingGh}
                        onClick={handlePushToGithub}
                        className="btn-neon-primary text-xs px-6 shrink-0"
                      >
                        {pushingGh ? 'Pushing...' : 'Push To GitHub'}
                      </button>
                      <button
                        type="button"
                        disabled={publishingCf}
                        onClick={handlePublishToCloudflare}
                        className="btn-neon-green text-xs px-6 shrink-0"
                      >
                        {publishingCf ? 'Publishing...' : 'Publish To Cloudflare'}
                      </button>
                    </div>
                    {deployNotice && (
                      <p className="text-sm text-[#00FF9D] font-semibold">
                        {deployNotice}
                      </p>
                    )}
                    <p className="text-xs text-[#E9D5FF]/80">
                      Live site is connected to Cloudflare Pages project{' '}
                      <code className="text-[#00D4FF]">tamras-dream-world</code> and
                      custom domain{' '}
                      <code className="text-[#FFD166]">tamsdreamworld.com</code>.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
