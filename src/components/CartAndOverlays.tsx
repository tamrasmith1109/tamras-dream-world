import React, { useEffect, useState } from 'react';
import {
  X,
  Search,
  Heart,
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Wand2,
  ShieldCheck,
  Check,
  Lock,
  RefreshCw,
  AlertCircle,
  Truck,
} from 'lucide-react';
import {
  fetchPayPalConfig,
  sendTamEmailNotification,
  submitOrder,
} from '../utils/storeApi';
import {
  calculateAuShipping,
  categoryLabel,
  formatProductPrice,
  FREE_SHIPPING_THRESHOLD_AUD,
  getCustomOrderPrice,
  STANDARD_AU_SHIPPING_AUD,
} from '../data/defaults';
import { BrandLogo } from './BrandLogo';
import { getProductSlug } from '../utils/productSlug';
import {
  PayPalCheckoutButtons,
  type PayPalCapturedResult,
} from './PayPalCheckoutButtons';
import type {
  ActiveModal,
  CartItem,
  OrderItemRecord,
  PageView,
  PayPalConfigResponse,
  Product,
  ShopCategoryFilter,
  StoreSettings,
} from '../types';

function resolveCheckoutCurrencyCode(
  currencySymbol: string,
  serverDefault: string,
): string {
  const sym = (currencySymbol || '').trim().toUpperCase();
  if (sym === 'NZ$') return 'NZD';
  if (sym === 'A$' || sym === 'AU$') return 'AUD';
  if (sym === '£') return 'GBP';
  if (sym === '€') return 'EUR';
  if (['NZD', 'AUD', 'USD', 'GBP', 'EUR', 'CAD'].includes(sym)) return sym;
  return serverDefault || 'NZD';
}

interface CompletedOrderSummary {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  deliveryAddress: string;
  totalDisplay: string;
  itemCount: number;
  hasCustomItems: boolean;
  emailNote: string;
  isPaidViaPayPal?: boolean;
  paypalCaptureId?: string;
}

interface CartAndOverlaysProps {
  activeModal: ActiveModal;
  onClose: () => void;
  onSetModal: (modal: ActiveModal) => void;
  onNavigate: (
    page: PageView,
    opts?: {
      category?: ShopCategoryFilter;
      scrollToShop?: boolean;
      productSlug?: string;
    },
  ) => void;
  products: Product[];
  settings: StoreSettings;
  cart: CartItem[];
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, qty?: number) => void;
  onUpdateCartQty: (cartItemId: string, delta: number) => void;
  onRemoveCartItem: (cartItemId: string) => void;
  onClearCart: () => void;
  onBuyNowWithPayPal?: (product: Product, qty?: number) => void;
}

export const CartAndOverlays: React.FC<CartAndOverlaysProps> = ({
  activeModal,
  onClose,
  onSetModal,
  onNavigate,
  products,
  settings,
  cart,
  wishlistIds,
  onToggleWishlist,
  onAddToCart,
  onUpdateCartQty,
  onRemoveCartItem,
  onClearCart,
  onBuyNowWithPayPal,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [checkoutError, setCheckoutError] = useState('');
  const [validationAttempted, setValidationAttempted] = useState(false);
  const [configRetryNonce, setConfigRetryNonce] = useState(0);
  const [completedOrder, setCompletedOrder] =
    useState<CompletedOrderSummary | null>(null);
  const [paypalConfig, setPaypalConfig] = useState<PayPalConfigResponse | null>(
    null,
  );
  const [loadingPayPalConfig, setLoadingPayPalConfig] = useState(false);

  // Prefetch live PayPal merchant configuration as soon as Cart or Checkout opens
  useEffect(() => {
    if (activeModal !== 'checkout' && activeModal !== 'cart') return;
    if (paypalConfig?.configured && configRetryNonce === 0) return;
    let active = true;
    setLoadingPayPalConfig(true);
    fetchPayPalConfig()
      .then((cfg) => {
        if (!active) return;
        setPaypalConfig(cfg);
      })
      .finally(() => {
        if (active) setLoadingPayPalConfig(false);
      });
    return () => {
      active = false;
    };
  }, [activeModal, configRetryNonce, paypalConfig?.configured]);

  // Reset inline error banners cleanly when entering Checkout
  useEffect(() => {
    if (activeModal === 'checkout') {
      setCheckoutError('');
      setValidationAttempted(false);
    }
  }, [activeModal]);

  // Pre-fill checkout fields if the shopper already typed them in Custom Order
  useEffect(() => {
    if (activeModal === 'checkout') {
      const customWithContact = cart.find(
        (c) =>
          c.isCustom &&
          (c.customSpec?.customerName ||
            c.customSpec?.customerEmail ||
            c.customSpec?.customerPhone),
      );
      if (customWithContact?.customSpec) {
        if (!customerName && customWithContact.customSpec.customerName) {
          setCustomerName(customWithContact.customSpec.customerName);
        }
        if (!customerEmail && customWithContact.customSpec.customerEmail) {
          setCustomerEmail(customWithContact.customSpec.customerEmail);
        }
        if (!customerPhone && customWithContact.customSpec.customerPhone) {
          setCustomerPhone(customWithContact.customSpec.customerPhone);
        }
      }
    }
  }, [activeModal, cart, customerName, customerEmail, customerPhone]);

  // Lock background scroll & close modals on Escape
  useEffect(() => {
    if (
      activeModal === 'none' ||
      activeModal === 'admin' ||
      activeModal === 'contact_custom' ||
      activeModal === 'quiz'
    ) {
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeModal, onClose]);

  if (
    activeModal === 'none' ||
    activeModal === 'admin' ||
    activeModal === 'contact_custom' ||
    activeModal === 'quiz'
  ) {
    return null;
  }

  // Calculate exact PayPal order total for every catalogue & custom cart item
  const resolveItemNumericPrice = (item: CartItem): number => {
    if (item.isCustom) {
      const customRaw = Number(
        (item.price || getCustomOrderPrice(item.size)).replace(/[^0-9.]/g, ''),
      );
      return Number.isFinite(customRaw) && customRaw > 0 ? customRaw : 55;
    }
    const pInfo = formatProductPrice(item.price, {
      ...settings,
      enableRealPrices: true,
    });
    if (pInfo.numeric !== null && pInfo.numeric > 0) {
      return pInfo.numeric;
    }
    const fallbackNum = Number((item.price || '').replace(/[^0-9.]/g, ''));
    return Number.isFinite(fallbackNum) && fallbackNum > 0 ? fallbackNum : 49;
  };

  const computeCartTotal = () => {
    let sum = 0;
    for (const item of cart) {
      sum += resolveItemNumericPrice(item) * item.quantity;
    }
    const sym = settings.currencySymbol || 'AU$';
    return {
      numeric: sum,
      label: `${sym}${sum.toFixed(2)}`,
    };
  };

  const totalInfo = computeCartTotal();
  const sym = settings.currencySymbol || 'AU$';
  const freeShippingThreshold =
    settings.freeShippingThresholdAUD || FREE_SHIPPING_THRESHOLD_AUD;
  const amountToFreeShipping = Math.max(
    0,
    freeShippingThreshold - totalInfo.numeric,
  );
  const qualifiesForFreeShipping =
    totalInfo.numeric >= freeShippingThreshold && cart.length > 0;
  const shippingCostAUD =
    cart.length > 0
      ? calculateAuShipping(totalInfo.numeric, freeShippingThreshold)
      : 0;
  const grandTotalNumeric = totalInfo.numeric + shippingCostAUD;
  const grandTotalLabel = `${sym}${grandTotalNumeric.toFixed(2)}`;
  const shippingLabel =
    shippingCostAUD === 0 ? 'FREE' : `${sym}${shippingCostAUD.toFixed(2)}`;
  const freeShippingProgressPct = Math.min(
    100,
    Math.round((totalInfo.numeric / freeShippingThreshold) * 100),
  );
  const checkoutCurrencyCode = resolveCheckoutCurrencyCode(
    sym,
    paypalConfig?.currencyCode || 'AUD',
  );

  const getCartItemMaxStock = (item: CartItem): number => {
    if (item.isCustom) return 5;
    const prod = item.productId
      ? products.find((p) => p.id === item.productId)
      : undefined;
    if (!prod) return 1;
    if (prod.inStock === false) return 0;
    return typeof prod.stockCount === 'number' && Number.isFinite(prod.stockCount)
      ? Math.max(1, Math.floor(prod.stockCount))
      : 1;
  };

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim());
  const isDeliveryReady =
    Boolean(customerName.trim()) && isEmailValid && Boolean(deliveryAddress.trim());

  const focusField = (id: string) => {
    const el = document.getElementById(id) as
      | HTMLInputElement
      | HTMLTextAreaElement
      | null;
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.focus({ preventScroll: true });
    }
  };

  const validateCustomerFields = (): boolean => {
    setCheckoutError('');
    setValidationAttempted(true);
    if (cart.length === 0) {
      setCheckoutError('Your cart is empty.');
      return false;
    }
    if (!customerName.trim()) {
      setCheckoutError('Please enter your full name before paying with PayPal.');
      focusField('checkout-name');
      return false;
    }
    if (!customerEmail.trim() || !isEmailValid) {
      setCheckoutError(
        'Please enter a valid email address so Tamra can send your PayPal receipt.',
      );
      focusField('checkout-email');
      return false;
    }
    if (!deliveryAddress.trim()) {
      setCheckoutError(
        'Please enter your delivery address before paying with PayPal.',
      );
      focusField('checkout-address');
      return false;
    }
    return true;
  };

  // Automatic completion handler after PayPal captures payment end to end
  const handlePayPalPaymentCaptured = async (result: PayPalCapturedResult) => {
    const orderNumber =
      result.orderNumber ||
      `TDW-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const orderId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const hasCustomItems = cart.some((item) => item.isCustom);
    const itemsPayload: OrderItemRecord[] = cart.slice(0, 25).map((item) => ({
      name: item.name.slice(0, 120),
      category: item.category,
      colours: item.colours.slice(0, 160),
      size: item.size.slice(0, 80),
      price: `${settings.currencySymbol || 'AU$'}${resolveItemNumericPrice(item).toFixed(2)}`,
      quantity: item.quantity,
      isCustom: item.isCustom,
      customDescription: item.customSpec?.description?.slice(0, 1500) || '',
      budgetOrDate: item.customSpec?.budgetOrDate?.slice(0, 160) || '',
    }));

    const paidTotalDisplay = result.amount
      ? `${result.currencyCode} ${result.amount} (Paid via PayPal)`
      : `${grandTotalLabel} (Paid via PayPal)`;

    // Save to local & backend orders (idempotent by paypalOrderId on backend)
    await submitOrder({
      id: orderId,
      orderNumber,
      customerName: customerName.trim().slice(0, 120),
      customerEmail: customerEmail.trim().slice(0, 160),
      customerPhone: customerPhone.trim().slice(0, 40),
      deliveryAddress: deliveryAddress.trim().slice(0, 400),
      notes: orderNotes.trim().slice(0, 2000),
      hasCustomItems,
      paymentMode: 'paypal',
      paymentStatus: 'paid',
      paypalOrderId: result.paypalOrderId,
      paypalCaptureId: result.captureId,
      paypalPayerEmail: result.payerEmail,
      paidAmount: result.amount,
      paidCurrency: result.currencyCode,
      paidAt: result.paidAt,
      totalDisplay: paidTotalDisplay.slice(0, 80),
      items: itemsPayload,
      status: 'new',
      isReadByAdmin: false,
      adminNotes: `PayPal payment captured automatically (Transaction ID: ${result.captureId}).`,
    });

    const itemLines = itemsPayload
      .map((it, idx) => {
        const lines = [
          `${idx + 1}. ${it.name} x${it.quantity} (${it.price})`,
          `   Colours: ${it.colours} | Size: ${it.size}`,
        ];
        if (it.isCustom) {
          if (it.budgetOrDate) {
            lines.push(`   Needed By / Notes: ${it.budgetOrDate}`);
          }
          if (it.customDescription) {
            lines.push(`   Custom Vision: ${it.customDescription}`);
          }
        }
        return lines.join('\n');
      })
      .join('\n\n');

    const summaryText = [
      `PAID ORDER RECEIVED VIA PAYPAL — ${orderNumber}`,
      `==========================================`,
      `PAYMENT STATUS: PAID AUTOMATICALLY VIA PAYPAL`,
      `PayPal Transaction ID: ${result.captureId}`,
      `PayPal Order ID: ${result.paypalOrderId}`,
      `Amount Captured: ${result.currencyCode} ${result.amount}`,
      result.payerEmail ? `PayPal Payer Email: ${result.payerEmail}` : '',
      ``,
      `Customer: ${customerName.trim()}`,
      `Email: ${customerEmail.trim()}`,
      `Phone: ${customerPhone.trim() || 'Not provided'}`,
      `Delivery Address: ${deliveryAddress.trim()}`,
      ``,
      `ITEMS ORDERED:`,
      itemLines,
      orderNotes.trim() ? `\nExtra Order Notes:\n${orderNotes.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    let emailNote =
      'Your PayPal payment was captured automatically and your paid order is confirmed for Tamra!';
    const notifyResult = await sendTamEmailNotification({
      type: hasCustomItems ? 'custom_order' : 'order',
      toEmail: settings.tamEmail?.trim() || '',
      replyTo: customerEmail.trim(),
      subject: `✦ PAID PAYPAL ORDER ${orderNumber} (${result.currencyCode} ${result.amount}) — Tam's Dream World`,
      summaryText,
    });
    if (notifyResult.delivered) {
      emailNote =
        'Payment confirmed automatically via PayPal! Tamra has been emailed your paid order receipt and will prepare your shipment.';
    }

    const totalItems = cart.reduce((acc, i) => acc + i.quantity, 0);
    setCompletedOrder({
      orderNumber,
      customerName: customerName.trim(),
      customerEmail: customerEmail.trim(),
      deliveryAddress: deliveryAddress.trim(),
      totalDisplay: paidTotalDisplay,
      itemCount: totalItems,
      hasCustomItems,
      emailNote,
      isPaidViaPayPal: true,
      paypalCaptureId: result.captureId,
    });

    onClearCart();
    setCustomerName('');
    setCustomerEmail('');
    setCustomerPhone('');
    setDeliveryAddress('');
    setOrderNotes('');
    setValidationAttempted(false);
    onSetModal('thank_you');
  };

  // PayPal is the ONLY checkout payment method — pressing Enter validates details & guides to PayPal buttons
  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateCustomerFields()) {
      setCheckoutError(
        'Please click the PayPal or Debit/Credit Card button to complete your payment.',
      );
    }
  };

  // 1. SEARCH OVERLAY
  if (activeModal === 'search') {
    const q = searchTerm.trim().toLowerCase();
    const matches = q
      ? products.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.colours.toLowerCase().includes(q) ||
            (p.colourTags || []).some((t) => t.toLowerCase().includes(q)) ||
            (p.imageAltText || '').toLowerCase().includes(q) ||
            p.materials.toLowerCase().includes(q) ||
            p.details.toLowerCase().includes(q) ||
            (p.whatsIncluded || '').toLowerCase().includes(q) ||
            categoryLabel(p.category).toLowerCase().includes(q),
        )
      : products;

    return (
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-50 bg-[#04010C]/85 backdrop-blur-md flex items-start justify-center p-4 sm:pt-16 overflow-y-auto"
        onClick={onClose}
      >
        <div
          className="cosmic-panel w-full max-w-2xl p-6 sm:p-7 space-y-5 border-[#00D4FF]/65"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display font-black uppercase text-xl sm:text-2xl heading-cosmic">
              Search Dream World
            </h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close search"
              className="icon-btn-neon w-10 h-10"
            >
              <X className="w-5 h-5 text-[#FF6FB5]" />
            </button>
          </div>

          <div className="relative">
            <Search className="w-5 h-5 text-[#00D4FF] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              autoFocus
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search sun catchers, neon pink, crescent moon, amethyst..."
              aria-label="Search products"
              className="cosmic-input pl-12 pr-11"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full flex items-center justify-center text-[#FF6FB5] hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="max-h-[55vh] overflow-y-auto space-y-3 pr-1">
            {matches.length === 0 ? (
              <div className="text-center py-8 space-y-4">
                <p className="text-sm text-[#E9D5FF]">
                  No matching pieces found for &ldquo;{searchTerm}&rdquo;. Try another
                  colour or ask Tamra to make a custom piece in your colours!
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigate('custom');
                  }}
                  className="btn-neon-green text-xs px-6"
                >
                  <Wand2 className="w-4 h-4" />
                  Design A Custom Piece
                </button>
              </div>
            ) : (
              matches.map((item) => {
                const pInfo = formatProductPrice(item.price, {
                  ...settings,
                  enableRealPrices: true,
                });
                return (
                  <div
                    key={item.id}
                    className="flex items-center gap-4 p-3 rounded-2xl bg-white/5 border border-white/10 hover:border-[#FF2E9A]/60 transition-colors"
                  >
                    <a
                      href={`/product/${getProductSlug(item)}`}
                      onClick={(e) => {
                        e.preventDefault();
                        const slug = getProductSlug(item);
                        onClose();
                        onNavigate('product', { productSlug: slug });
                      }}
                      className="flex items-center gap-4 flex-1 min-w-0 group"
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.imageAltText || item.name}
                        loading="lazy"
                        decoding="async"
                        className="w-16 h-16 rounded-xl object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-display font-bold text-white group-hover:text-[#00D4FF] truncate">
                          {item.name}
                        </p>
                        <p className="text-xs text-[#00D4FF] truncate">{item.colours}</p>
                        <p className="text-xs font-bold text-[#00FF9D] mt-0.5">
                          {item.inStock === false ? 'Sold Out' : pInfo.label}
                        </p>
                      </div>
                    </a>
                    <button
                      type="button"
                      disabled={item.inStock === false}
                      onClick={() => {
                        onAddToCart(item, 1);
                        onSetModal('cart');
                      }}
                      className={
                        item.inStock === false
                          ? 'px-4 py-2 min-h-[40px] rounded-full bg-white/10 text-white/45 text-xs font-display font-bold uppercase cursor-not-allowed'
                          : 'btn-neon-primary text-xs px-4 py-2 min-h-[40px]'
                      }
                    >
                      {item.inStock === false ? 'Sold Out' : 'Add'}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    );
  }

  // 2. WISHLIST DRAWER
  if (activeModal === 'wishlist') {
    const savedProducts = products.filter((p) => wishlistIds.includes(p.id));
    return (
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-50 bg-[#04010C]/80 backdrop-blur-sm flex justify-end"
        onClick={onClose}
      >
        <div
          className="w-full max-w-md h-full bg-[#0A041C] border-l border-[#FF2E9A]/50 shadow-[-12px_0_45px_rgba(255,46,154,0.28)] flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="p-5 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Heart className="w-5 h-5 text-[#FF2E9A] fill-[#FF2E9A]" />
              <h3 className="font-display font-black uppercase text-xl heading-cosmic">
                Saved Favourites ({savedProducts.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close wishlist"
              className="icon-btn-neon w-10 h-10"
            >
              <X className="w-5 h-5 text-[#FF6FB5]" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {savedProducts.length === 0 ? (
              <div className="text-center py-14 space-y-4">
                <Heart className="w-10 h-10 text-[#FF6FB5]/50 mx-auto" />
                <p className="text-[#E9D5FF] text-sm">
                  Tap the heart icon on any sun catcher or dream catcher to save it
                  here.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigate('home', { category: 'all', scrollToShop: true });
                  }}
                  className="btn-neon-primary text-xs px-6"
                >
                  Browse Creations
                </button>
              </div>
            ) : (
              savedProducts.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl bg-white/5 border border-[#FF2E9A]/35 flex gap-3.5 items-center"
                >
                  <a
                    href={`/product/${getProductSlug(item)}`}
                    onClick={(e) => {
                      e.preventDefault();
                      const slug = getProductSlug(item);
                      onClose();
                      onNavigate('product', { productSlug: slug });
                    }}
                    className="shrink-0"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.imageAltText || item.name}
                      loading="lazy"
                      decoding="async"
                      className="w-20 h-20 rounded-xl object-cover"
                    />
                  </a>
                  <div className="flex-1 min-w-0 space-y-1">
                    <a
                      href={`/product/${getProductSlug(item)}`}
                      onClick={(e) => {
                        e.preventDefault();
                        const slug = getProductSlug(item);
                        onClose();
                        onNavigate('product', { productSlug: slug });
                      }}
                      className="font-display font-bold text-sm text-white hover:text-[#00D4FF] truncate block"
                    >
                      {item.name}
                    </a>
                    <p className="text-xs text-[#00FF9D] font-bold">
                      {item.inStock === false
                        ? 'Currently Sold Out'
                        : formatProductPrice(item.price, {
                            ...settings,
                            enableRealPrices: true,
                          }).label}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={item.inStock === false}
                        onClick={() => {
                          if (onBuyNowWithPayPal) {
                            onBuyNowWithPayPal(item, 1);
                          } else {
                            onAddToCart(item, 1);
                            onSetModal('checkout');
                          }
                        }}
                        className={
                          item.inStock === false
                            ? 'px-3.5 min-h-[38px] rounded-full bg-white/10 text-white/45 text-xs font-display font-extrabold uppercase cursor-not-allowed whitespace-nowrap'
                            : 'px-3.5 min-h-[38px] rounded-full bg-[#FFC439] hover:bg-[#FFD05B] text-[#003087] text-xs font-display font-black uppercase cursor-pointer whitespace-nowrap shadow-[0_0_16px_rgba(255,196,57,0.3)]'
                        }
                      >
                        {item.inStock === false ? 'Sold Out' : 'Pay with PayPal'}
                      </button>
                      <button
                        type="button"
                        disabled={item.inStock === false}
                        onClick={() => {
                          onAddToCart(item, 1);
                          onSetModal('cart');
                        }}
                        className={
                          item.inStock === false
                            ? 'hidden'
                            : 'px-3 min-h-[38px] rounded-full border border-[#00D4FF]/45 text-[#00D4FF] hover:bg-[#00D4FF]/15 text-xs font-display font-extrabold uppercase cursor-pointer whitespace-nowrap'
                        }
                      >
                        Add
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleWishlist(item.id)}
                        className="w-9 h-9 inline-flex items-center justify-center rounded-full text-[#E9D5FF]/70 hover:text-[#FF2E9A] hover:bg-white/5 cursor-pointer"
                        aria-label="Remove from favourites"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  // 3. CART DRAWER
  if (activeModal === 'cart') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-50 bg-[#04010C]/80 backdrop-blur-sm flex justify-end"
        onClick={onClose}
      >
        <div
          className="w-full max-w-md h-full bg-[#0A041C] border-l border-[#00D4FF]/55 shadow-[-12px_0_45px_rgba(0,212,255,0.25)] flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="p-5 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-[#00FF9D]" />
              <h3 className="font-display font-black uppercase text-xl heading-cosmic">
                Your Dream Cart
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close cart"
              className="icon-btn-neon w-10 h-10"
            >
              <X className="w-5 h-5 text-[#FF6FB5]" />
            </button>
          </div>

          {/* Tracked Australia-Wide Shipping Progress Banner (AU$9.95 flat, Free over AU$80) */}
          {cart.length > 0 && (
            <div className="px-5 py-3 bg-[#0E0628] border-b border-white/10 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Truck className="w-4 h-4 text-[#00FF9D] shrink-0" />
                {qualifiesForFreeShipping ? (
                  <span className="text-[#00FF9D]">
                    Unlocked: FREE Tracked Australia-Wide Shipping from Perth, WA!
                  </span>
                ) : (
                  <span className="text-[#E9D5FF]">
                    Flat <strong className="text-[#FFD166]">{sym}{STANDARD_AU_SHIPPING_AUD.toFixed(2)}</strong> AU shipping · Add{' '}
                    <strong className="text-[#FFD166] tabular-nums">
                      {sym}
                      {amountToFreeShipping.toFixed(2)}
                    </strong>{' '}
                    for <strong className="text-[#00FF9D]">FREE shipping</strong>
                  </span>
                )}
              </div>
              <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#FF2E9A] via-[#00D4FF] to-[#00FF9D] transition-all duration-300"
                  style={{ width: `${freeShippingProgressPct}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {cart.length === 0 ? (
              <div className="text-center py-14 space-y-4">
                <ShoppingBag className="w-12 h-12 text-[#00D4FF]/50 mx-auto" />
                <p className="text-[#E9D5FF] text-sm">
                  Your cart is currently empty. Explore the gallery or build a custom
                  dream catcher!
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigate('home', { category: 'all', scrollToShop: true });
                  }}
                  className="btn-neon-primary text-xs"
                >
                  Explore Creations
                </button>
              </div>
            ) : (
              cart.map((item) => {
                const unitNumeric = resolveItemNumericPrice(item);
                const lineNumeric = unitNumeric * item.quantity;
                const linePriceLabel = `${sym}${lineNumeric.toFixed(2)}`;
                const maxStock = getCartItemMaxStock(item);
                const atMaxStock = item.quantity >= maxStock;

                return (
                  <div
                    key={item.cartItemId}
                    className="p-4 rounded-2xl bg-white/5 border border-[#7B2FFF]/45 space-y-3"
                  >
                    <div className="flex gap-3.5">
                      {item.isCustom ? (
                        <div className="w-20 h-20 rounded-xl bg-gradient-to-br from-[#FF2E9A]/35 via-[#7B2FFF]/35 to-[#00D4FF]/35 border border-[#00FF9D]/60 flex items-center justify-center shrink-0">
                          <Wand2 className="w-8 h-8 text-[#00FF9D]" />
                        </div>
                      ) : (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-20 h-20 rounded-xl object-cover shrink-0"
                        />
                      )}

                      <div className="flex-1 min-w-0 space-y-1">
                        <p className="font-display font-bold text-sm text-white leading-snug">
                          {item.name}
                        </p>
                        <p className="text-xs text-[#00D4FF] truncate">
                          {item.colours} • {item.size}
                        </p>
                        <div className="flex flex-wrap items-baseline gap-2">
                          <p className="text-sm font-extrabold text-[#00FF9D] tabular-nums">
                            {linePriceLabel}
                          </p>
                          {item.quantity > 1 && (
                            <span className="text-[11px] text-[#E9D5FF]/75 tabular-nums">
                              ({item.quantity} × {sym}
                              {unitNumeric.toFixed(2)})
                            </span>
                          )}
                          {item.isCustom && (
                            <span className="text-[11px] text-[#FFD166]">Custom Creation</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {item.isCustom && item.customSpec && (
                      <div className="rounded-xl bg-[#070312]/80 border border-[#FF6FB5]/30 p-2.5 text-xs text-[#E9D5FF] space-y-1">
                        {item.customSpec.budgetOrDate && (
                          <p>
                            <strong className="text-[#FFD166]">Budget / Date:</strong>{' '}
                            {item.customSpec.budgetOrDate}
                          </p>
                        )}
                        <p className="line-clamp-3">
                          <strong className="text-[#FF6FB5]">Vision:</strong>{' '}
                          {item.customSpec.description}
                        </p>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5 rounded-full bg-white/5 border border-white/15 p-1">
                          <button
                            type="button"
                            onClick={() => onUpdateCartQty(item.cartItemId, -1)}
                            aria-label="Decrease quantity"
                            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 text-white cursor-pointer"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="w-7 text-center text-sm font-black text-white tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={atMaxStock}
                            onClick={() => onUpdateCartQty(item.cartItemId, 1)}
                            aria-label={
                              atMaxStock
                                ? `Maximum available stock (${maxStock}) reached`
                                : 'Increase quantity'
                            }
                            title={
                              atMaxStock
                                ? `Only ${maxStock} handmade piece available`
                                : 'Increase quantity'
                            }
                            className={`w-9 h-9 rounded-full flex items-center justify-center text-white transition-opacity ${
                              atMaxStock
                                ? 'opacity-30 cursor-not-allowed'
                                : 'hover:bg-white/10 cursor-pointer'
                            }`}
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                        {!item.isCustom && atMaxStock && (
                          <span className="text-[11px] font-semibold text-[#FFD166]">
                            {maxStock === 1
                              ? '1 of 1 handmade'
                              : `Max (${maxStock} avail)`}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemoveCartItem(item.cartItemId)}
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-full text-xs text-[#FF6FB5] hover:bg-[#FF2E9A]/15 hover:text-white cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {cart.length > 0 && (
            <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] border-t border-white/10 bg-[#070312]/95 space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[#E9D5FF]">
                  <span>
                    Items Subtotal ({cart.reduce((a, b) => a + b.quantity, 0)}{' '}
                    {cart.reduce((a, b) => a + b.quantity, 0) === 1 ? 'item' : 'items'})
                  </span>
                  <span className="font-bold text-white tabular-nums">
                    {totalInfo.label}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#E9D5FF]/90">
                  <span>Tracked AU Shipping (Perth, WA)</span>
                  <span
                    className={`font-bold tabular-nums ${
                      qualifiesForFreeShipping ? 'text-[#00FF9D]' : 'text-[#FFD166]'
                    }`}
                  >
                    {qualifiesForFreeShipping ? 'FREE (Over AU$80)' : shippingLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-white/10">
                  <span className="text-xs font-display font-bold uppercase tracking-wider text-white">
                    Estimated Total ({checkoutCurrencyCode})
                  </span>
                  <span className="font-display font-black text-lg text-[#00FF9D] tabular-nums">
                    {grandTotalLabel}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSetModal('checkout')}
                className="w-full min-h-[50px] py-3 px-5 rounded-full bg-[#FFC439] hover:bg-[#FFD166] active:scale-[0.99] text-[#003087] font-display font-black text-sm tracking-tight shadow-[0_0_24px_rgba(255,196,57,0.45)] flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>Checkout With</span>
                <span className="text-base font-black tracking-tighter">
                  Pay<span className="text-[#0070BA]">Pal</span>
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <p className="text-center text-[11px] text-[#E9D5FF]/80 flex items-center justify-center gap-1.5">
                <Lock className="w-3 h-3 text-[#00FF9D]" />
                PayPal Checkout — PayPal Account or Debit/Credit Card
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 4. CHECKOUT MODAL (Includes Small BrandLogo!)
  if (activeModal === 'checkout') {
    const nameMissing = validationAttempted && !customerName.trim();
    const emailInvalid =
      validationAttempted && (!customerEmail.trim() || !isEmailValid);
    const addressMissing = validationAttempted && !deliveryAddress.trim();

    return (
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-50 bg-[#04010C]/88 backdrop-blur-md flex items-start justify-center p-4 sm:p-6 overflow-y-auto"
        onClick={onClose}
      >
        <div
          className="cosmic-panel w-full max-w-4xl my-auto p-5 sm:p-8 border-[#FF2E9A]/60 shadow-[0_0_60px_rgba(255,46,154,0.32),0_0_55px_rgba(0,212,255,0.28)]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header with Small Logo & Back to Cart */}
          <div className="flex items-center justify-between gap-3 pb-4 mb-5 border-b border-white/10">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <BrandLogo
                logoUrl={settings.logoUrl}
                size="small"
                className="!w-14 !h-14 sm:!w-20 sm:!h-20"
              />
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => onSetModal('cart')}
                  className="inline-flex items-center gap-1 text-[11px] font-display font-bold uppercase tracking-wider text-[#00D4FF] hover:text-[#FF6FB5] mb-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Cart
                </button>
                <h3 className="font-display font-black uppercase text-xl sm:text-3xl heading-cosmic leading-tight">
                  PayPal Checkout
                </h3>
                <p className="text-xs sm:text-sm text-[#7CF2C0]">
                  Pay securely with PayPal or Debit/Credit Card — instant confirmation.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close checkout"
              className="icon-btn-neon !w-10 !h-10 shrink-0"
            >
              <X className="w-5 h-5 text-[#FF6FB5]" />
            </button>
          </div>

          {/* Clear 2-Step Checkout Progress Bar */}
          <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-display font-bold uppercase tracking-wider">
            <span
              className={`inline-flex items-center gap-2 ${
                isDeliveryReady ? 'text-[#00FF9D]' : 'text-[#00D4FF]'
              }`}
            >
              {isDeliveryReady ? (
                <Check className="w-4 h-4 text-[#00FF9D] stroke-[3]" />
              ) : (
                <span className="w-5 h-5 rounded-full bg-[#00D4FF]/20 border border-[#00D4FF] inline-flex items-center justify-center text-[11px]">
                  1
                </span>
              )}
              Step 1 · Delivery Details
              {isDeliveryReady && (
                <span className="text-[11px] text-[#7CF2C0] font-semibold normal-case tracking-normal">
                  (Ready)
                </span>
              )}
            </span>
            <span aria-hidden="true" className="text-white/30">
              →
            </span>
            <span
              className={`inline-flex items-center gap-2 ${
                isDeliveryReady ? 'text-[#FFD166]' : 'text-[#E9D5FF]/65'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-[#FFC439]/20 border border-[#FFC439]/70 text-[#FFD166] inline-flex items-center justify-center text-[11px]">
                2
              </span>
              Step 2 · Pay via PayPal
            </span>
          </div>

          <form
            onSubmit={handlePlaceOrder}
            noValidate
            className="grid grid-cols-1 lg:grid-cols-12 gap-7"
          >
            {/* Left: Customer & Delivery Details */}
            <div className="lg:col-span-7 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="checkout-name"
                    className="block text-xs font-display font-bold uppercase tracking-wider text-[#00D4FF]"
                  >
                    Full Name *
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    autoComplete="name"
                    aria-invalid={nameMissing}
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      if (checkoutError) setCheckoutError('');
                    }}
                    placeholder="Your full name"
                    className={`cosmic-input ${
                      nameMissing ? '!border-[#FF2E9A] ring-2 ring-[#FF2E9A]/45' : ''
                    }`}
                  />
                  {nameMissing && (
                    <p className="text-[11px] text-[#FF6FB5] font-semibold">
                      Full name is required.
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="checkout-email"
                    className="block text-xs font-display font-bold uppercase tracking-wider text-[#FF6FB5]"
                  >
                    Email Address *
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    required
                    autoComplete="email"
                    aria-invalid={emailInvalid}
                    value={customerEmail}
                    onChange={(e) => {
                      setCustomerEmail(e.target.value);
                      if (checkoutError) setCheckoutError('');
                    }}
                    placeholder="you@example.com"
                    className={`cosmic-input ${
                      emailInvalid ? '!border-[#FF2E9A] ring-2 ring-[#FF2E9A]/45' : ''
                    }`}
                  />
                  {emailInvalid && (
                    <p className="text-[11px] text-[#FF6FB5] font-semibold">
                      Enter a valid email address for your receipt.
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="checkout-phone"
                  className="block text-xs font-display font-bold uppercase tracking-wider text-[#00FF9D]"
                >
                  Phone Number (Optional)
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  autoComplete="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Best number for shipping updates"
                  className="cosmic-input"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="checkout-address"
                  className="block text-xs font-display font-bold uppercase tracking-wider text-[#00D4FF]"
                >
                  Delivery Address *
                </label>
                <textarea
                  id="checkout-address"
                  required
                  autoComplete="street-address"
                  aria-invalid={addressMissing}
                  rows={3}
                  value={deliveryAddress}
                  onChange={(e) => {
                    setDeliveryAddress(e.target.value);
                    if (checkoutError) setCheckoutError('');
                  }}
                  placeholder="Street address, suburb, state (WA/NSW/VIC/QLD/SA/TAS/ACT/NT) & postcode"
                  className={`cosmic-input resize-y ${
                    addressMissing ? '!border-[#FF2E9A] ring-2 ring-[#FF2E9A]/45' : ''
                  }`}
                />
                {addressMissing && (
                  <p className="text-[11px] text-[#FF6FB5] font-semibold">
                    Please enter where Tamra should ship your order.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="checkout-notes"
                  className="block text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF]"
                >
                  Extra Notes (Optional)
                </label>
                <textarea
                  id="checkout-notes"
                  rows={2}
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Gift wrap note, delivery instructions, or anything else for Tamra..."
                  className="cosmic-input resize-y"
                />
              </div>

              {/* Payment Method Box (PayPal is the ONLY payment method) */}
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-display font-extrabold uppercase tracking-wider text-[#00FF9D]">
                    <ShieldCheck className="w-4 h-4" />
                    Payment Method
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#7CF2C0]">
                    <Lock className="w-3 h-3" />
                    PayPal Buyer Protection
                  </span>
                </div>

                <div className="rounded-2xl p-4 border-2 bg-[#0070BA]/20 border-[#00D4FF] shadow-[0_0_24px_rgba(0,212,255,0.25)] space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-2 font-display font-black text-sm text-white">
                      <span className="px-2.5 py-0.5 rounded-md bg-[#FFC439] text-[#003087] font-black text-xs tracking-tight">
                        PayPal
                      </span>
                      PayPal Checkout Only
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#00FF9D] text-[11px] font-display font-extrabold uppercase tracking-wider">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                      PayPal &amp; Cards Accepted
                    </span>
                  </div>
                  <p className="text-xs text-[#E9D5FF]/90 leading-relaxed">
                    Fill in your name, email, and delivery address above, then click the{' '}
                    <strong className="text-white">PayPal</strong> or{' '}
                    <strong className="text-white">Debit or Credit Card</strong> button to
                    pay automatically. Your order &amp; receipt are confirmed instantly!
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Editable Order Summary & PayPal Payment Buttons */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-5 rounded-3xl bg-white/5 border border-[#7B2FFF]/45 p-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display font-extrabold uppercase text-sm tracking-wider text-[#FFD166]">
                    Order Summary ({cart.reduce((a, b) => a + b.quantity, 0)} items)
                  </h4>
                  <span className="text-[11px] text-[#E9D5FF]/70">
                    Adjust qty anytime
                  </span>
                </div>

                {cart.length === 0 ? (
                  <div className="rounded-2xl bg-[#070312]/80 border border-white/10 p-5 text-center space-y-3">
                    <p className="text-sm text-[#E9D5FF]">Your cart is now empty.</p>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onNavigate('home', { category: 'all', scrollToShop: true });
                      }}
                      className="btn-neon-primary text-xs px-5 py-2 min-h-[40px]"
                    >
                      Browse Creations
                    </button>
                  </div>
                ) : (
                  <div className="max-h-64 overflow-y-auto space-y-2.5 pr-1">
                    {cart.map((item) => {
                      const unitPrice = resolveItemNumericPrice(item);
                      const lineTotal = unitPrice * item.quantity;
                      const maxStock = getCartItemMaxStock(item);
                      const atMaxStock = item.quantity >= maxStock;
                      return (
                        <div
                          key={item.cartItemId}
                          className="rounded-xl bg-[#070312]/80 border border-white/10 p-3 space-y-2"
                        >
                          <div className="flex justify-between items-start gap-2 text-sm font-bold text-white">
                            <span className="leading-snug">{item.name}</span>
                            <span className="text-[#00FF9D] tabular-nums shrink-0">
                              {sym}
                              {lineTotal.toFixed(2)}
                            </span>
                          </div>
                          <p className="text-xs text-[#00D4FF] truncate">
                            {item.colours} • {item.size}
                            {item.isCustom ? ' · Custom' : ''}
                            {item.quantity > 1
                              ? ` · ${item.quantity} × ${sym}${unitPrice.toFixed(2)}`
                              : ''}
                          </p>
                          {item.isCustom && item.customSpec && (
                            <p className="text-xs text-[#E9D5FF]/85 pt-1 border-t border-white/10 line-clamp-2">
                              <strong className="text-[#FF6FB5]">Vision:</strong>{' '}
                              {item.customSpec.description}
                            </p>
                          )}
                          <div className="flex items-center justify-between pt-1">
                            <div className="flex items-center gap-2">
                              <div className="inline-flex items-center gap-1 rounded-full bg-white/5 border border-white/15 p-0.5">
                                <button
                                  type="button"
                                  onClick={() => onUpdateCartQty(item.cartItemId, -1)}
                                  aria-label={`Decrease quantity for ${item.name}`}
                                  className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/10 text-white cursor-pointer"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="w-6 text-center text-xs font-black text-white tabular-nums">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  disabled={atMaxStock}
                                  onClick={() => onUpdateCartQty(item.cartItemId, 1)}
                                  aria-label={
                                    atMaxStock
                                      ? `Max stock (${maxStock}) reached for ${item.name}`
                                      : `Increase quantity for ${item.name}`
                                  }
                                  className={`w-7 h-7 rounded-full flex items-center justify-center text-white ${
                                    atMaxStock
                                      ? 'opacity-30 cursor-not-allowed'
                                      : 'hover:bg-white/10 cursor-pointer'
                                  }`}
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              {!item.isCustom && atMaxStock && (
                                <span className="text-[10px] font-semibold text-[#FFD166]">
                                  {maxStock === 1 ? '1 of 1' : `Max ${maxStock}`}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveCartItem(item.cartItemId)}
                              aria-label={`Remove ${item.name} from checkout`}
                              className="inline-flex items-center gap-1 text-[11px] text-[#FF6FB5] hover:text-white cursor-pointer px-2 py-1 rounded-full hover:bg-[#FF2E9A]/15"
                            >
                              <Trash2 className="w-3 h-3" />
                              Remove
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-3 pt-3 border-t border-white/10">
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-[#E9D5FF]">
                    <span>Items Subtotal</span>
                    <span className="font-bold text-white tabular-nums">
                      {totalInfo.label}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#7CF2C0]">
                    <span className="inline-flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-[#00FF9D]" />
                      Tracked AU Shipping (Perth, WA)
                    </span>
                    <span
                      className={`font-bold tabular-nums ${
                        qualifiesForFreeShipping ? 'text-[#00FF9D]' : 'text-[#FFD166]'
                      }`}
                    >
                      {qualifiesForFreeShipping ? 'FREE (AU$80+)' : shippingLabel}
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-white/10">
                  <span className="text-xs font-display font-bold uppercase tracking-wider text-white">
                    Order Total ({checkoutCurrencyCode})
                  </span>
                  <span className="font-display font-black text-xl text-[#FFD166] tabular-nums">
                    {grandTotalLabel}
                  </span>
                </div>

                {/* Inline Checkout Error right above PayPal buttons so mobile & desktop users see it immediately */}
                {checkoutError && (
                  <div
                    role="alert"
                    className="rounded-xl bg-[#FF2E9A]/20 border border-[#FF2E9A] px-3.5 py-2.5 text-xs sm:text-sm text-white flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 text-[#FF6FB5] shrink-0 mt-0.5" />
                    <span>{checkoutError}</span>
                  </div>
                )}

                {cart.length === 0 ? (
                  <div className="rounded-2xl bg-white/5 border border-white/15 p-4 text-center text-xs text-[#E9D5FF]">
                    Add a dream catcher or sun catcher to your cart to check out with
                    PayPal.
                  </div>
                ) : loadingPayPalConfig ? (
                  <div className="rounded-2xl bg-white/5 border border-[#00D4FF]/40 p-4 text-center text-xs text-[#E9D5FF]">
                    Loading secure PayPal Checkout...
                  </div>
                ) : paypalConfig?.configured && paypalConfig.clientId ? (
                  <PayPalCheckoutButtons
                    clientId={paypalConfig.clientId}
                    currencyCode={checkoutCurrencyCode}
                    mode={paypalConfig.mode}
                    cart={cart}
                    resolveItemPrice={resolveItemNumericPrice}
                    customerName={customerName}
                    customerEmail={customerEmail}
                    customerPhone={customerPhone}
                    deliveryAddress={deliveryAddress}
                    orderNotes={orderNotes}
                    onValidateBeforePay={validateCustomerFields}
                    onError={setCheckoutError}
                    onPaymentCaptured={handlePayPalPaymentCaptured}
                  />
                ) : (
                  <div className="rounded-2xl bg-[#FF2E9A]/15 border border-[#FF2E9A]/65 p-4 space-y-2.5 text-left">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-[#FFC439] text-[#003087] font-black text-xs">
                        PayPal
                      </span>
                      <span className="text-xs font-display font-extrabold uppercase tracking-wider text-white">
                        PayPal Connection Unavailable
                      </span>
                    </div>
                    <p className="text-xs text-[#E9D5FF] leading-relaxed">
                      PayPal could not verify the merchant connection right now. Tap
                      below to retry.
                    </p>
                    <button
                      type="button"
                      onClick={() => setConfigRetryNonce((n) => n + 1)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] rounded-full bg-white/15 hover:bg-white/25 text-white font-display font-bold uppercase tracking-wider text-[11px] cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Retry PayPal Connection
                    </button>
                  </div>
                )}
              </div>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // 5. THANK YOU PAGE MODAL (Includes Small BrandLogo!)
  if (activeModal === 'thank_you' && completedOrder) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-50 bg-[#04010C]/90 backdrop-blur-md flex items-start justify-center p-4 sm:p-6 overflow-y-auto"
        onClick={onClose}
      >
        <div
          className="cosmic-panel w-full max-w-xl my-auto p-7 sm:p-10 text-center space-y-6 border-[#00FF9D]/70 shadow-[0_0_65px_rgba(0,255,157,0.3),0_0_55px_rgba(255,46,154,0.28)]"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex flex-col items-center gap-4">
            <BrandLogo logoUrl={settings.logoUrl} size="small" />
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#00FF9D]/20 border border-[#00FF9D] text-[#00FF9D] text-xs font-display font-black uppercase tracking-widest">
              <CheckCircle2 className="w-4 h-4" />
              {completedOrder.isPaidViaPayPal
                ? 'Paid via PayPal — Order Confirmed'
                : 'Order Confirmed'}
            </div>
          </div>

          <h3 className="font-display font-black uppercase text-3xl sm:text-4xl heading-cosmic">
            THANK YOU, {completedOrder.customerName}!
          </h3>

          <p className="text-[#E9D5FF] text-sm sm:text-base leading-relaxed">
            {completedOrder.emailNote}
          </p>

          <div className="rounded-2xl bg-white/5 border border-[#00D4FF]/45 p-5 text-left space-y-2 text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-[#E9D5FF]/75">Order Reference:</span>
              <span className="font-display font-black text-[#FFD166]">
                {completedOrder.orderNumber}
              </span>
            </div>
            {completedOrder.paypalCaptureId && (
              <div className="flex justify-between gap-2">
                <span className="text-[#E9D5FF]/75">PayPal Transaction ID:</span>
                <span className="font-mono font-bold text-[#00D4FF] text-xs sm:text-sm">
                  {completedOrder.paypalCaptureId}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-2">
              <span className="text-[#E9D5FF]/75">Items:</span>
              <span className="font-bold text-white">
                {completedOrder.itemCount}{' '}
                {completedOrder.hasCustomItems ? '(Includes Custom Piece)' : ''}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#E9D5FF]/75">Pricing / Payment:</span>
              <span className="font-bold text-[#00FF9D]">
                {completedOrder.totalDisplay}
              </span>
            </div>
            <div className="pt-2 border-t border-white/10">
              <span className="text-[#E9D5FF]/75 block text-xs">Shipping to:</span>
              <span className="text-white text-xs sm:text-sm">
                {completedOrder.deliveryAddress}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="btn-neon-primary w-full sm:w-auto px-10 text-sm"
          >
            Back To Tam&apos;s Dream World
          </button>
        </div>
      </div>
    );
  }

  return null;
};
