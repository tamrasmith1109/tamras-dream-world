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
  RefreshCw,
  Copy,
  ShieldCheck,
  Delete,
} from 'lucide-react';
import { compressImageFile } from '../utils/imageCompress';
import {
  deleteAdminMessage,
  deleteAdminOrder,
  lockAdminSession,
  saveAdminProducts,
  saveAdminSettings,
  updateAdminMessage,
  updateAdminOrder,
  verifyKeypadPasscode,
} from '../utils/storeApi';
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
  adminToken: string;
  onUnlockSuccess: (token: string) => void;
  onLockAdmin: () => void;
  products: Product[];
  onProductsChange: (next: Product[]) => void;
  settings: StoreSettings;
  onSettingsChange: (next: StoreSettings) => void;
  orders: OrderRecord[];
  onOrdersChange: (next: OrderRecord[]) => void;
  messages: MessageRecord[];
  onMessagesChange: (next: MessageRecord[]) => void;
  subscribers: SubscriberRecord[];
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
  whatsIncluded: string;
  care: string;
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
  whatsIncluded: '',
  care: '',
  imageUrl: '',
  price: '',
  featured: true,
  inStock: true,
};

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

export const AdminPanel: React.FC<AdminPanelProps> = ({
  isOpen,
  onClose,
  adminToken,
  onUnlockSuccess,
  onLockAdmin,
  products,
  onProductsChange,
  settings,
  onSettingsChange,
  orders,
  onOrdersChange,
  messages,
  onMessagesChange,
  subscribers,
}) => {
  const isUnlocked = Boolean(adminToken);

  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [pinInput, setPinInput] = useState('');
  const [verifyingPin, setVerifyingPin] = useState(false);
  const [pinError, setPinError] = useState('');

  // Product editor state
  const [showProductForm, setShowProductForm] = useState(false);
  const [productForm, setProductForm] =
    useState<ProductFormState>(EMPTY_PRODUCT_FORM);
  const [savingProduct, setSavingProduct] = useState(false);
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

  const submitPin = async (codeToTry: string) => {
    if (!codeToTry || verifyingPin) return;
    setPinError('');
    setVerifyingPin(true);
    const result = await verifyKeypadPasscode(codeToTry);
    setVerifyingPin(false);
    if (result.ok) {
      setPinInput('');
      setPinError('');
      onUnlockSuccess(result.token);
    } else {
      setPinError(result.error || 'Incorrect passcode.');
      setPinInput('');
    }
  };

  // Support physical keyboard digits & Backspace/Enter on the keypad screen
  useEffect(() => {
    if (!isOpen || isUnlocked) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        setPinError('');
        setPinInput((prev) => {
          if (prev.length >= 8) return prev;
          const next = prev + e.key;
          if (next.length === 8) {
            void submitPin(next);
          }
          return next;
        });
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setPinInput((prev) => prev.slice(0, -1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        void submitPin(pinInput);
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isUnlocked, pinInput, verifyingPin]);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setStatusToast(msg);
    setTimeout(() => setStatusToast(''), 3500);
  };

  const handleDigitPress = (digit: string) => {
    if (verifyingPin || pinInput.length >= 8) return;
    setPinError('');
    const next = pinInput + digit;
    setPinInput(next);
    if (next.length === 8) {
      void submitPin(next);
    }
  };

  const handleLock = async () => {
    await lockAdminSession(adminToken);
    setPinInput('');
    onLockAdmin();
  };

  const unreadOrders = orders.filter((o) => !o.isReadByAdmin);
  const unreadMessages = messages.filter((m) => !m.isReadByAdmin);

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

    const existingProd = isEdit
      ? products.find((p) => p.id === productId)
      : undefined;

    const derivedTags = productForm.colours
      .split(/[,/—]+/)
      .map((t) => t.trim())
      .filter(Boolean);

    const nextProduct: Product = {
      id: productId,
      ...(existingProd?.productNumber !== undefined
        ? { productNumber: existingProd.productNumber }
        : {}),
      name: productForm.name.trim().slice(0, 120),
      category: productForm.category,
      colours: (productForm.colours.trim() || 'Custom Colours').slice(0, 160),
      colourTags: existingProd?.colourTags?.length
        ? existingProd.colourTags
        : derivedTags.length > 0
          ? derivedTags
          : ['Custom'],
      size: (productForm.size.trim() || 'Medium').slice(0, 80),
      materials: (productForm.materials.trim() || 'Handmade mixed media').slice(
        0,
        240,
      ),
      details: (productForm.details.trim() || 'Handmade by Tam.').slice(0, 1500),
      whatsIncluded: productForm.whatsIncluded.trim().slice(0, 1000),
      care: productForm.care.trim().slice(0, 500),
      imageUrl: productForm.imageUrl.trim(),
      imageAltText:
        existingProd?.imageAltText ||
        `${productForm.name.trim()} — ${productForm.colours.trim() || 'Handmade'}`,
      price: productForm.price.trim().slice(0, 40),
      featured: productForm.featured,
      inStock: productForm.inStock,
      updatedAt: new Date().toISOString(),
    };

    const nextList = isEdit
      ? products.map((p) => (p.id === productId ? nextProduct : p))
      : [nextProduct, ...products];

    const saved = await saveAdminProducts(adminToken, nextList);
    onProductsChange(saved);
    setShowProductForm(false);
    setProductForm(EMPTY_PRODUCT_FORM);
    setSavingProduct(false);
    showToast(isEdit ? 'Product updated live!' : 'New product published to Shop!');
  };

  const handleDeleteProduct = async (productId: string) => {
    const nextList = products.filter((p) => p.id !== productId);
    const saved = await saveAdminProducts(adminToken, nextList);
    onProductsChange(saved);
    showToast('Product removed from catalogue.');
  };

  const handleSaveAllPrices = async () => {
    setSavingPrices(true);
    const nextSettings: StoreSettings = {
      ...settingsDraft,
      enableRealPrices: enableRealPricesDraft,
      currencySymbol: (currencyDraft || '$').trim().slice(0, 5),
    };
    const nextProducts = products.map((prod) => ({
      ...prod,
      price: (priceDrafts[prod.id] || '').trim().slice(0, 40),
      updatedAt: new Date().toISOString(),
    }));

    const [savedSettings, savedProducts] = await Promise.all([
      saveAdminSettings(adminToken, nextSettings),
      saveAdminProducts(adminToken, nextProducts),
    ]);
    onSettingsChange(savedSettings);
    onProductsChange(savedProducts);
    setSavingPrices(false);
    showToast('All prices & storefront pricing mode saved!');
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    const nextSettings: StoreSettings = {
      ...settingsDraft,
      tamEmail: (settingsDraft.tamEmail || '').trim().slice(0, 160),
      domain: (settingsDraft.domain || 'tamsdreamworld.com').trim().slice(0, 120),
      announcementText: (
        settingsDraft.announcementText || "✦ ENTER TAM'S DREAM WORLD ✦"
      )
        .trim()
        .slice(0, 160),
      aboutStory: (settingsDraft.aboutStory || '').slice(0, 3000),
      currencySymbol: (settingsDraft.currencySymbol || '$').trim().slice(0, 5),
    };
    const saved = await saveAdminSettings(adminToken, nextSettings);
    onSettingsChange(saved);
    setSavingSettings(false);
    showToast('Store settings saved & live across the website!');
  };

  const handleUpdateOrder = async (
    orderId: string,
    patch: { status?: OrderStatus; isReadByAdmin?: boolean; adminNotes?: string },
  ) => {
    const updated = await updateAdminOrder(adminToken, orderId, patch);
    onOrdersChange(updated);
    showToast('Order updated.');
  };

  const handleDeleteOrder = async (orderId: string) => {
    const updated = await deleteAdminOrder(adminToken, orderId);
    onOrdersChange(updated);
    showToast('Order deleted.');
  };

  const handleUpdateMessage = async (
    messageId: string,
    patch: { status?: 'new' | 'replied' | 'archived'; isReadByAdmin?: boolean },
  ) => {
    const updated = await updateAdminMessage(adminToken, messageId, patch);
    onMessagesChange(updated);
  };

  const handleDeleteMessage = async (messageId: string) => {
    const updated = await deleteAdminMessage(adminToken, messageId);
    onMessagesChange(updated);
    showToast('Message removed.');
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
      const dnsContentType = dnsRes.headers.get('content-type') || '';
      if (!dnsContentType.includes('application/json')) {
        setCfError(
          'Live DNS probe is available from your AI Studio studio preview server.',
        );
      } else {
        const dnsJson = await dnsRes.json();
        const probeJson = await probeRes.json();
        if (!dnsRes.ok) {
          setCfError(dnsJson.error || 'Unable to query DNS.');
        } else {
          setDnsResult(dnsJson);
          setProbeResult(probeJson);
        }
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
      const res = await fetch('/api/deploy/github-push', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ repoName: ghRepoName.trim() || 'tamras-dream-world' }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setCfError('Run GitHub Push from the AI Studio workspace preview.');
        return;
      }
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
      const res = await fetch('/api/deploy/cloudflare-publish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ projectName: 'tamras-dream-world' }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setCfError('Run Cloudflare Publish from the AI Studio workspace preview.');
        return;
      }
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
                Tam&apos;s Admin Panel
              </h2>
              <p className="text-xs text-[#7CF2C0]">
                {isUnlocked
                  ? 'Studio Dashboard Unlocked'
                  : 'Enter Your 8-Digit Admin Passcode'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {isUnlocked && (
              <button
                type="button"
                onClick={handleLock}
                className="px-3.5 py-2 rounded-full bg-white/5 border border-white/15 hover:border-[#FF2E9A] text-xs font-display font-bold uppercase text-[#E9D5FF] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Lock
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

        {/* Cosmic Neon Keypad Lock Screen */}
        {!isUnlocked ? (
          <div className="p-6 sm:p-10 text-center max-w-sm mx-auto w-full space-y-6 my-auto">
            <div className="space-y-2">
              <div className="mx-auto w-14 h-14 rounded-full bg-[#FFD166]/15 border border-[#FFD166] flex items-center justify-center shadow-[0_0_24px_rgba(255,209,102,0.35)]">
                <ShieldCheck className="w-7 h-7 text-[#FFD166]" />
              </div>
              <h3 className="font-display font-black uppercase text-2xl heading-cosmic">
                Enter Admin Code
              </h3>
              <p className="text-xs sm:text-sm text-[#E9D5FF]">
                Tap your 8-digit studio passcode on the keypad below.
              </p>
            </div>

            {/* 8 Glowing Passcode Dots */}
            <div
              aria-label={`Passcode digits entered: ${pinInput.length} of 8`}
              className="flex items-center justify-center gap-2.5 py-3 px-4 rounded-2xl bg-[#070312]/90 border border-[#00D4FF]/45 shadow-[inset_0_0_18px_rgba(0,212,255,0.16)]"
            >
              {Array.from({ length: 8 }).map((_, idx) => {
                const filled = idx < pinInput.length;
                return (
                  <span
                    key={idx}
                    className={`w-4 h-4 rounded-full transition-all duration-150 ${
                      filled
                        ? 'bg-gradient-to-br from-[#FF2E9A] via-[#00D4FF] to-[#00FF9D] scale-110 shadow-[0_0_14px_rgba(0,255,157,0.85)]'
                        : 'bg-white/10 border border-white/25'
                    }`}
                  />
                );
              })}
            </div>

            {pinError && (
              <div className="rounded-2xl bg-[#FF2E9A]/20 border border-[#FF2E9A] px-4 py-2.5 text-xs sm:text-sm text-white font-semibold">
                {pinError}
              </div>
            )}

            {/* Numeric 3x4 Keypad */}
            <div className="grid grid-cols-3 gap-3">
              {KEYPAD_KEYS.map((digit) => (
                <button
                  key={digit}
                  type="button"
                  disabled={verifyingPin}
                  onClick={() => handleDigitPress(digit)}
                  className="h-16 rounded-2xl bg-white/5 hover:bg-[#FF2E9A]/20 active:scale-95 border border-[#7B2FFF]/55 hover:border-[#00D4FF] font-display font-black text-2xl text-white shadow-[0_0_16px_rgba(123,47,255,0.2)] transition-all cursor-pointer select-none"
                >
                  {digit}
                </button>
              ))}

              <button
                type="button"
                disabled={verifyingPin}
                onClick={() => {
                  setPinInput('');
                  setPinError('');
                }}
                className="h-16 rounded-2xl bg-white/5 hover:bg-[#FF2E9A]/20 active:scale-95 border border-[#FF2E9A]/45 font-display font-extrabold uppercase text-xs tracking-wider text-[#FF6FB5] transition-all cursor-pointer select-none"
              >
                Clear
              </button>

              <button
                type="button"
                disabled={verifyingPin}
                onClick={() => handleDigitPress('0')}
                className="h-16 rounded-2xl bg-white/5 hover:bg-[#00D4FF]/20 active:scale-95 border border-[#7B2FFF]/55 hover:border-[#00D4FF] font-display font-black text-2xl text-white shadow-[0_0_16px_rgba(123,47,255,0.2)] transition-all cursor-pointer select-none"
              >
                0
              </button>

              <button
                type="button"
                disabled={verifyingPin}
                onClick={() => setPinInput((prev) => prev.slice(0, -1))}
                aria-label="Backspace"
                className="h-16 rounded-2xl bg-white/5 hover:bg-[#00FF9D]/15 active:scale-95 border border-[#00D4FF]/45 flex items-center justify-center text-[#00D4FF] transition-all cursor-pointer select-none"
              >
                <Delete className="w-6 h-6" />
              </button>
            </div>

            <button
              type="button"
              disabled={verifyingPin || pinInput.length === 0}
              onClick={() => void submitPin(pinInput)}
              className="btn-neon-primary w-full text-sm disabled:opacity-50"
            >
              <Lock className="w-4 h-4" />
              {verifyingPin ? 'Checking Code...' : 'Unlock Admin Panel'}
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
                  <h3 className="font-display font-black uppercase text-xl text-white">
                    Incoming Orders &amp; Custom Requests ({orders.length})
                  </h3>

                  {orders.length === 0 ? (
                    <div className="rounded-3xl bg-white/5 border border-white/10 p-10 text-center text-[#E9D5FF]">
                      No orders yet. When a shopper submits a normal or custom order, it
                      appears here immediately!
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
                        Add new pieces, swap photos, or edit specs. Changes reflect
                        immediately in the Shop!
                      </p>
                    </div>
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

                      <div className="space-y-1.5">
                        <label
                          htmlFor="product-whats-included"
                          className="block font-display font-bold uppercase text-xs tracking-wider text-[#FFD166]"
                        >
                          What&apos;s Included
                        </label>
                        <textarea
                          id="product-whats-included"
                          rows={2}
                          value={productForm.whatsIncluded}
                          onChange={(e) =>
                            setProductForm((p) => ({
                              ...p,
                              whatsIncluded: e.target.value,
                            }))
                          }
                          placeholder="What's included (e.g. 1 handmade piece, hanging chain/hook, cosmic gift pouch, care card...)"
                          className="cosmic-input"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="product-care"
                          className="block font-display font-bold uppercase text-xs tracking-wider text-[#7CF2C0]"
                        >
                          Care Instructions
                        </label>
                        <input
                          id="product-care"
                          type="text"
                          value={productForm.care}
                          onChange={(e) =>
                            setProductForm((p) => ({
                              ...p,
                              care: e.target.value,
                            }))
                          }
                          placeholder="e.g. Indoor use only. Wipe clean with a soft dry cloth. Keep out of heavy rain and strong wind."
                          className="cosmic-input"
                        />
                      </div>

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
                                whatsIncluded: prod.whatsIncluded || '',
                                care: prod.care || '',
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
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(prod.id)}
                            className="p-2 rounded-full bg-[#FF2E9A]/20 text-[#FF6FB5] hover:bg-[#FF2E9A]/35 cursor-pointer"
                            aria-label="Delete product"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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
                                  "Re: Your message to Tam's Dream World",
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

              {/* TAB 5: STORE SETTINGS */}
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

              {/* TAB 6: CLOUDFLARE & DOMAIN */}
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
