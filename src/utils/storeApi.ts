import {
  DEFAULT_PRODUCTS,
  DEFAULT_SETTINGS,
  PERTH_TRUST_BANNER,
  normalizeProductPrice,
  normalizeProductSchema,
} from '../data/defaults';
import {
  fetchFirestorePublishedProducts,
  fetchFirestoreStoreSettings,
  syncCatalogToFirestore,
} from '../firebase';
import type {
  AnalyticsProductAction,
  MessageRecord,
  OrderRecord,
  OrderStatus,
  PageView,
  PayPalConfigResponse,
  Product,
  ProductCategory,
  PublicAnalyticsSummary,
  StoreAnalytics,
  StoreSettings,
  SubscriberRecord,
} from '../types';

const LS_KEYS = {
  products: 'tdw_products_v2',
  settings: 'tdw_settings_v2',
  orders: 'tdw_orders_v2',
  messages: 'tdw_messages_v2',
  subscribers: 'tdw_subscribers_v2',
  analytics: 'tdw_analytics_v1',
  visitorId: 'tdw_visitor_id_v1',
};
const SESSION_TRACKED_KEY = 'tdw_session_tracked_v1';

const PASSCODE_SALT = 'tdw_cosmic_salt_v1_2026';
const FALLBACK_PASSCODE_DIGEST =
  '040c7c348516a9886eaab80686ae14d9b246115d4bab642befa998e90627d795';

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

async function fetchJsonSafe(
  url: string,
  options?: RequestInit,
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> | null }> {
  try {
    const res = await fetch(url, options);
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { ok: false, status: res.status, data: null };
    }
    const data = (await res.json()) as Record<string, unknown>;
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: null };
  }
}

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Verifies the Admin keypad code against the backend when available,
 * and falls back cleanly to salted SHA-256 verification on static Cloudflare Pages.
 */
export async function verifyKeypadPasscode(
  code: string,
): Promise<{ ok: boolean; token: string; error?: string }> {
  const cleaned = code.trim();
  const res = await fetchJsonSafe('/api/admin/unlock', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: cleaned }),
  });

  if (res.data) {
    if (res.ok && res.data.ok && typeof res.data.token === 'string') {
      return { ok: true, token: res.data.token };
    }
    return {
      ok: false,
      token: '',
      error:
        typeof res.data.error === 'string'
          ? res.data.error
          : 'Incorrect passcode.',
    };
  }

  // Static Cloudflare Pages fallback (no Express backend at /api/*)
  const digest = await sha256Hex(`${PASSCODE_SALT}:${cleaned}`);
  if (digest === FALLBACK_PASSCODE_DIGEST) {
    return { ok: true, token: 'static_session' };
  }
  return { ok: false, token: '', error: 'Incorrect passcode. Please try again.' };
}

export async function lockAdminSession(token: string): Promise<void> {
  if (!token || token === 'static_session') return;
  await fetchJsonSafe('/api/admin/lock', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}

function normalizeSettings(raw: Partial<StoreSettings> | null): StoreSettings {
  const merged: StoreSettings = { ...DEFAULT_SETTINGS, ...(raw || {}) };
  const upperAnnouncement = (merged.announcementText || '').trim().toUpperCase();
  if (
    !upperAnnouncement ||
    upperAnnouncement === "✦ ENTER TAMRA'S DREAM WORLD ✦" ||
    upperAnnouncement === "✦ TAM'S DREAM WORLD · HANDMADE IN PERTH, WA ✦"
  ) {
    merged.announcementText = PERTH_TRUST_BANNER;
  }
  if (!merged.freeShippingThresholdAUD || merged.freeShippingThresholdAUD <= 0) {
    merged.freeShippingThresholdAUD = DEFAULT_SETTINGS.freeShippingThresholdAUD ?? 80;
  }
  // Refresh bundled hashed asset URLs if an older build path was cached in storage
  if (
    merged.logoUrl &&
    (merged.logoUrl.startsWith('/assets/') ||
      merged.logoUrl.startsWith('/src/assets/'))
  ) {
    merged.logoUrl = DEFAULT_SETTINGS.logoUrl;
  }
  if (
    merged.aboutPhotoUrl &&
    (merged.aboutPhotoUrl.startsWith('/assets/') ||
      merged.aboutPhotoUrl.startsWith('/src/assets/'))
  ) {
    merged.aboutPhotoUrl = DEFAULT_SETTINGS.aboutPhotoUrl;
  }
  return merged;
}

const CATALOG_RELEASE_KEY = 'tdw_catalog_release_v6_boutique_tiers_2026';
const PRICE_SYNC_MIGRATION_KEY = 'tdw_price_sync_migration_v2';
const PAYPAL_ONLY_MIGRATION_KEY = 'tdw_paypal_only_pricing_v2';
const SYNC_CHANNEL_NAME = 'tdw_store_sync_v1';
const SYNC_DOM_EVENT = 'tdw:store-sync';

/**
 * Keeps Tam's custom photo uploads (data:image/... or https://...) and all edited
 * text/prices intact while automatically refreshing bundled Vite /assets/* URLs
 * and keeping Neon/Firestore schema fields (title, colorTags, dimensions, priceAUD,
 * stockCount, isCrystalGem) synchronized so Admin & Storefront always match.
 */
function refreshStaticAssetUrls(list: Product[]): Product[] {
  const defaultMap = new Map(DEFAULT_PRODUCTS.map((p) => [p.id, p]));
  return list.map((raw) => {
    const def = defaultMap.get(raw.id);
    const rawNormalized = normalizeProductPrice(raw.price || '');
    const normalizedPrice =
      rawNormalized || (def ? normalizeProductPrice(def.price || '') : '');
    if (!def) {
      return normalizeProductSchema({
        ...raw,
        price: normalizedPrice || raw.price,
      });
    }
    const isBundledAsset =
      !raw.imageUrl ||
      raw.imageUrl.startsWith('/assets/') ||
      raw.imageUrl.startsWith('/src/assets/');
    const nextImageUrl = isBundledAsset ? def.imageUrl : raw.imageUrl;

    return normalizeProductSchema({
      ...raw,
      slug: raw.slug || def.slug,
      price: normalizedPrice || def.price,
      imageUrl: nextImageUrl,
      colourTags: raw.colourTags?.length ? raw.colourTags : def.colourTags,
      colorTags: raw.colorTags?.length ? raw.colorTags : def.colorTags,
      imageAltText: raw.imageAltText || def.imageAltText,
      dispatchTime: raw.dispatchTime || def.dispatchTime,
      windowLightPhotos: raw.windowLightPhotos?.length
        ? raw.windowLightPhotos
        : def.windowLightPhotos,
      sunlightVideoUrl: raw.sunlightVideoUrl || def.sunlightVideoUrl,
      productNumber: raw.productNumber ?? def.productNumber,
      stockCount: raw.stockCount ?? (raw.inStock === false ? 0 : def.stockCount ?? 1),
      isCrystalGem:
        typeof raw.isCrystalGem === 'boolean' ? raw.isCrystalGem : def.isCrystalGem,
    });
  });
}

function reconcileStorePricing(
  rawProducts: Product[],
  rawSettings: StoreSettings,
): { products: Product[]; settings: StoreSettings } {
  const products = refreshStaticAssetUrls(rawProducts);
  let settings = normalizeSettings(rawSettings);

  // Ensure live prices & AU$ currency are enabled for PayPal-only checkout on returning browsers
  let migratedPayPal = false;
  try {
    migratedPayPal = localStorage.getItem(PAYPAL_ONLY_MIGRATION_KEY) === '1';
  } catch {
    migratedPayPal = false;
  }

  if (!migratedPayPal) {
    settings = {
      ...settings,
      enableRealPrices: true,
      currencySymbol:
        !settings.currencySymbol || settings.currencySymbol === '$'
          ? 'AU$'
          : settings.currencySymbol,
    };
    try {
      localStorage.setItem(PAYPAL_ONLY_MIGRATION_KEY, '1');
      localStorage.setItem(PRICE_SYNC_MIGRATION_KEY, '1');
    } catch {
      // ignore
    }
  } else if (!settings.enableRealPrices) {
    settings = { ...settings, enableRealPrices: true };
  }

  return { products, settings };
}

function mergeCatalogRelease(existing: Product[] | null): Product[] {
  if (!existing || existing.length === 0) {
    try {
      localStorage.setItem(CATALOG_RELEASE_KEY, '1');
    } catch {
      // ignore
    }
    return DEFAULT_PRODUCTS;
  }

  let alreadyMerged = false;
  try {
    alreadyMerged = localStorage.getItem(CATALOG_RELEASE_KEY) === '1';
  } catch {
    alreadyMerged = false;
  }

  if (alreadyMerged) {
    return refreshStaticAssetUrls(existing);
  }

  // One-time v6 boutique upgrade: update the 48 built-in catalog items to the clean
  // boutique titles, unique descriptions, tiered AU$ pricing & Neon/DB schema while
  // preserving custom photo uploads, stock toggles, and any custom products Tamra added.
  const defaultMap = new Map(DEFAULT_PRODUCTS.map((p) => [p.id, p]));
  const seenIds = new Set<string>();

  const upgradedExisting = existing.map((old) => {
    seenIds.add(old.id);
    const def = defaultMap.get(old.id);
    if (!def) {
      return normalizeProductSchema(old);
    }
    const keepCustomPhoto =
      old.imageUrl &&
      !old.imageUrl.startsWith('/assets/') &&
      !old.imageUrl.startsWith('/src/assets/');
    return normalizeProductSchema({
      ...def,
      imageUrl: keepCustomPhoto ? old.imageUrl : def.imageUrl,
      windowLightPhotos: old.windowLightPhotos?.length
        ? old.windowLightPhotos
        : def.windowLightPhotos,
      sunlightVideoUrl: old.sunlightVideoUrl || def.sunlightVideoUrl,
      inStock: old.inStock,
      stockCount: old.inStock === false ? 0 : old.stockCount ?? def.stockCount ?? 1,
    });
  });

  const missingDefaults = DEFAULT_PRODUCTS.filter((p) => !seenIds.has(p.id));
  const merged =
    missingDefaults.length > 0
      ? [...missingDefaults, ...upgradedExisting]
      : upgradedExisting;

  try {
    localStorage.setItem(CATALOG_RELEASE_KEY, '1');
  } catch {
    // ignore
  }
  return merged;
}

function broadcastStoreUpdate(
  type: 'products' | 'settings' | 'sync_all',
  payload:
    | Product[]
    | StoreSettings
    | { products: Product[]; settings: StoreSettings },
): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
      ch.postMessage({ type, payload, ts: Date.now() });
      ch.close();
    }
  } catch {
    // Ignore BroadcastChannel errors in restricted contexts
  }

  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent(SYNC_DOM_EVENT, { detail: { type, payload } }),
      );
    }
  } catch {
    // Ignore custom event errors
  }
}

export function readSyncedLocalStore(): {
  products: Product[] | null;
  settings: StoreSettings | null;
} {
  const localProducts = readLocal<Product[] | null>(LS_KEYS.products, null);
  const localSettings = readLocal<Partial<StoreSettings> | null>(
    LS_KEYS.settings,
    null,
  );
  return {
    products:
      localProducts && localProducts.length > 0
        ? refreshStaticAssetUrls(localProducts)
        : null,
    settings: localSettings ? normalizeSettings(localSettings) : null,
  };
}

export function subscribeStoreSync(handlers: {
  onProducts: (products: Product[]) => void;
  onSettings: (settings: StoreSettings) => void;
}): () => void {
  let channel: BroadcastChannel | null = null;

  const applyMessage = (msg: { type?: string; payload?: unknown } | null) => {
    if (!msg) return;
    if (
      msg.type === 'sync_all' &&
      msg.payload &&
      typeof msg.payload === 'object'
    ) {
      const bundle = msg.payload as {
        products?: unknown;
        settings?: unknown;
      };
      if (Array.isArray(bundle.products)) {
        handlers.onProducts(refreshStaticAssetUrls(bundle.products as Product[]));
      }
      if (bundle.settings && typeof bundle.settings === 'object') {
        handlers.onSettings(
          normalizeSettings(bundle.settings as Partial<StoreSettings>),
        );
      }
    } else if (msg.type === 'products' && Array.isArray(msg.payload)) {
      handlers.onProducts(refreshStaticAssetUrls(msg.payload as Product[]));
    } else if (
      msg.type === 'settings' &&
      msg.payload &&
      typeof msg.payload === 'object'
    ) {
      handlers.onSettings(
        normalizeSettings(msg.payload as Partial<StoreSettings>),
      );
    }
  };

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channel.onmessage = (event: MessageEvent) => {
        applyMessage(event.data as { type?: string; payload?: unknown } | null);
      };
    }
  } catch {
    channel = null;
  }

  const onDomSync = (event: Event) => {
    const customEvent = event as CustomEvent<{
      type?: string;
      payload?: unknown;
    }>;
    applyMessage(customEvent.detail || null);
  };

  const onStorage = (e: StorageEvent) => {
    if (e.key === LS_KEYS.products && e.newValue) {
      try {
        const parsed = JSON.parse(e.newValue) as Product[];
        if (Array.isArray(parsed)) {
          handlers.onProducts(refreshStaticAssetUrls(parsed));
        }
      } catch {
        // ignore invalid json
      }
    } else if (e.key === LS_KEYS.settings && e.newValue) {
      try {
        const parsed = JSON.parse(e.newValue) as Partial<StoreSettings>;
        if (parsed && typeof parsed === 'object') {
          handlers.onSettings(normalizeSettings(parsed));
        }
      } catch {
        // ignore invalid json
      }
    }
  };

  window.addEventListener('storage', onStorage);
  window.addEventListener(SYNC_DOM_EVENT, onDomSync);

  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(SYNC_DOM_EVENT, onDomSync);
    if (channel) {
      try {
        channel.close();
      } catch {
        // ignore
      }
    }
  };
}

function withSoftTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch(() => {
        clearTimeout(timer);
        resolve(fallback);
      });
  });
}

export async function loadPublicStore(): Promise<{
  products: Product[];
  settings: StoreSettings;
}> {
  const localProducts = readLocal<Product[] | null>(LS_KEYS.products, null);
  const localSettings = readLocal<StoreSettings | null>(LS_KEYS.settings, null);

  const [res, firestoreProducts, firestoreSettings] = await Promise.all([
    fetchJsonSafe('/api/store/public'),
    withSoftTimeout(fetchFirestorePublishedProducts(), 4500, null),
    withSoftTimeout(fetchFirestoreStoreSettings(), 4500, null),
  ]);

  const serverProducts =
    res.ok && res.data && Array.isArray(res.data.products) && res.data.products.length > 0
      ? (res.data.products as Product[])
      : null;
  const serverSettings =
    res.ok && res.data && res.data.settings && typeof res.data.settings === 'object'
      ? normalizeSettings(res.data.settings as Partial<StoreSettings>)
      : null;

  const chosenProducts = firestoreProducts || serverProducts || localProducts;
  const chosenSettings =
    (firestoreSettings ? normalizeSettings(firestoreSettings) : null) ||
    serverSettings ||
    normalizeSettings(localSettings);

  const mergedProducts = mergeCatalogRelease(chosenProducts);
  const reconciled = reconcileStorePricing(mergedProducts, chosenSettings);
  writeLocal(LS_KEYS.products, reconciled.products);
  writeLocal(LS_KEYS.settings, reconciled.settings);
  return reconciled;
}

export async function loadAdminStore(token: string): Promise<{
  products: Product[];
  settings: StoreSettings;
  orders: OrderRecord[];
  messages: MessageRecord[];
  subscribers: SubscriberRecord[];
}> {
  const res = await fetchJsonSafe('/api/store/admin', {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (res.ok && res.data) {
    const serverProducts =
      Array.isArray(res.data.products) && res.data.products.length > 0
        ? (res.data.products as Product[])
        : readLocal<Product[] | null>(LS_KEYS.products, null);
    const mergedProducts = mergeCatalogRelease(serverProducts);
    const mergedSettings =
      res.data.settings && typeof res.data.settings === 'object'
        ? normalizeSettings(res.data.settings as Partial<StoreSettings>)
        : normalizeSettings(readLocal<StoreSettings | null>(LS_KEYS.settings, null));
    const reconciled = reconcileStorePricing(mergedProducts, mergedSettings);

    const orders = Array.isArray(res.data.orders)
      ? (res.data.orders as OrderRecord[])
      : [];
    const messages = Array.isArray(res.data.messages)
      ? (res.data.messages as MessageRecord[])
      : [];
    const subscribers = Array.isArray(res.data.subscribers)
      ? (res.data.subscribers as SubscriberRecord[])
      : [];

    writeLocal(LS_KEYS.products, reconciled.products);
    writeLocal(LS_KEYS.settings, reconciled.settings);
    writeLocal(LS_KEYS.orders, orders);
    writeLocal(LS_KEYS.messages, messages);
    writeLocal(LS_KEYS.subscribers, subscribers);
    return {
      products: reconciled.products,
      settings: reconciled.settings,
      orders,
      messages,
      subscribers,
    };
  }

  const mergedProducts = mergeCatalogRelease(
    readLocal<Product[] | null>(LS_KEYS.products, null),
  );
  const reconciled = reconcileStorePricing(
    mergedProducts,
    normalizeSettings(
      readLocal<Partial<StoreSettings> | null>(LS_KEYS.settings, null),
    ),
  );
  writeLocal(LS_KEYS.products, reconciled.products);
  writeLocal(LS_KEYS.settings, reconciled.settings);
  return {
    products: reconciled.products,
    settings: reconciled.settings,
    orders: readLocal<OrderRecord[]>(LS_KEYS.orders, []),
    messages: readLocal<MessageRecord[]>(LS_KEYS.messages, []),
    subscribers: readLocal<SubscriberRecord[]>(LS_KEYS.subscribers, []),
  };
}

export async function saveAdminProducts(
  token: string,
  products: Product[],
): Promise<Product[]> {
  const normalized = refreshStaticAssetUrls(products);
  writeLocal(LS_KEYS.products, normalized);
  broadcastStoreUpdate('products', normalized);
  await fetchJsonSafe('/api/store/admin/products', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ products: normalized }),
  });
  return normalized;
}

export async function saveAdminSettings(
  token: string,
  settings: StoreSettings,
): Promise<StoreSettings> {
  const normalized = normalizeSettings(settings);
  writeLocal(LS_KEYS.settings, normalized);
  broadcastStoreUpdate('settings', normalized);
  await fetchJsonSafe('/api/store/admin/settings', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ settings: normalized }),
  });
  return normalized;
}

/**
 * Atomically copies and syncs every Admin product (price, photo, title, description,
 * colours, size, materials, stock) and storefront pricing settings straight to the
 * Homepage, Product Details, Search, Wishlist, Cart, localStorage, open browser tabs,
 * Firestore cloud database (when signed in), and backend API so Admin and Storefront
 * are always 100% identical.
 */
export async function syncAllProductsToStorefront(
  token: string,
  products: Product[],
  settings: StoreSettings,
): Promise<{ products: Product[]; settings: StoreSettings; serverSynced: boolean }> {
  const normalizedProducts = refreshStaticAssetUrls(products).map((p) =>
    normalizeProductSchema({
      ...p,
      price: normalizeProductPrice(p.price || ''),
      updatedAt: p.updatedAt || new Date().toISOString(),
    }),
  );
  const normalizedSettings = normalizeSettings(settings);

  writeLocal(LS_KEYS.products, normalizedProducts);
  writeLocal(LS_KEYS.settings, normalizedSettings);
  broadcastStoreUpdate('sync_all', {
    products: normalizedProducts,
    settings: normalizedSettings,
  });

  const [syncRes, firestoreSynced] = await Promise.all([
    fetchJsonSafe('/api/store/admin/sync', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        products: normalizedProducts,
        settings: normalizedSettings,
      }),
    }),
    syncCatalogToFirestore(normalizedProducts, normalizedSettings).catch(() => false),
  ]);

  return {
    products: normalizedProducts,
    settings: normalizedSettings,
    serverSynced: Boolean(syncRes.ok || firestoreSynced),
  };
}

export async function submitOrder(
  order: Omit<OrderRecord, 'createdAt' | 'updatedAt'>,
): Promise<OrderRecord> {
  const record: OrderRecord = {
    ...order,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const existing = readLocal<OrderRecord[]>(LS_KEYS.orders, []);
  writeLocal(LS_KEYS.orders, [record, ...existing].slice(0, 500));

  await fetchJsonSafe('/api/store/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(record),
  });

  return record;
}

export async function updateAdminOrder(
  token: string,
  orderId: string,
  patch: { status?: OrderStatus; isReadByAdmin?: boolean; adminNotes?: string },
): Promise<OrderRecord[]> {
  const existing = readLocal<OrderRecord[]>(LS_KEYS.orders, []);
  const updated = existing.map((o) =>
    o.id === orderId ? { ...o, ...patch, updatedAt: new Date().toISOString() } : o,
  );
  writeLocal(LS_KEYS.orders, updated);

  const res = await fetchJsonSafe(`/api/store/admin/orders/${encodeURIComponent(orderId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(patch),
  });

  if (res.ok && res.data && Array.isArray(res.data.orders)) {
    const serverOrders = res.data.orders as OrderRecord[];
    writeLocal(LS_KEYS.orders, serverOrders);
    return serverOrders;
  }
  return updated;
}

export async function deleteAdminOrder(
  token: string,
  orderId: string,
): Promise<OrderRecord[]> {
  const filtered = readLocal<OrderRecord[]>(LS_KEYS.orders, []).filter(
    (o) => o.id !== orderId,
  );
  writeLocal(LS_KEYS.orders, filtered);

  const res = await fetchJsonSafe(`/api/store/admin/orders/${encodeURIComponent(orderId)}`, {
    method: 'DELETE',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (res.ok && res.data && Array.isArray(res.data.orders)) {
    const serverOrders = res.data.orders as OrderRecord[];
    writeLocal(LS_KEYS.orders, serverOrders);
    return serverOrders;
  }
  return filtered;
}

export async function submitCustomerMessage(payload: {
  senderName: string;
  senderEmail: string;
  body: string;
}): Promise<MessageRecord> {
  const record: MessageRecord = {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    senderName: payload.senderName.trim().slice(0, 120),
    senderEmail: payload.senderEmail.trim().slice(0, 160),
    body: payload.body.trim().slice(0, 2500),
    isReadByAdmin: false,
    status: 'new',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const existing = readLocal<MessageRecord[]>(LS_KEYS.messages, []);
  writeLocal(LS_KEYS.messages, [record, ...existing].slice(0, 500));

  await fetchJsonSafe('/api/store/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(record),
  });

  return record;
}

export async function updateAdminMessage(
  token: string,
  messageId: string,
  patch: { status?: 'new' | 'replied' | 'archived'; isReadByAdmin?: boolean },
): Promise<MessageRecord[]> {
  const existing = readLocal<MessageRecord[]>(LS_KEYS.messages, []);
  const updated = existing.map((m) =>
    m.id === messageId
      ? { ...m, ...patch, updatedAt: new Date().toISOString() }
      : m,
  );
  writeLocal(LS_KEYS.messages, updated);

  const res = await fetchJsonSafe(
    `/api/store/admin/messages/${encodeURIComponent(messageId)}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(patch),
    },
  );

  if (res.ok && res.data && Array.isArray(res.data.messages)) {
    const serverMessages = res.data.messages as MessageRecord[];
    writeLocal(LS_KEYS.messages, serverMessages);
    return serverMessages;
  }
  return updated;
}

export async function deleteAdminMessage(
  token: string,
  messageId: string,
): Promise<MessageRecord[]> {
  const filtered = readLocal<MessageRecord[]>(LS_KEYS.messages, []).filter(
    (m) => m.id !== messageId,
  );
  writeLocal(LS_KEYS.messages, filtered);

  const res = await fetchJsonSafe(
    `/api/store/admin/messages/${encodeURIComponent(messageId)}`,
    {
      method: 'DELETE',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    },
  );

  if (res.ok && res.data && Array.isArray(res.data.messages)) {
    const serverMessages = res.data.messages as MessageRecord[];
    writeLocal(LS_KEYS.messages, serverMessages);
    return serverMessages;
  }
  return filtered;
}

export async function submitSubscriber(email: string): Promise<void> {
  const cleaned = email.trim().toLowerCase().slice(0, 160);
  const existing = readLocal<SubscriberRecord[]>(LS_KEYS.subscribers, []);
  if (!existing.some((s) => s.email.toLowerCase() === cleaned)) {
    writeLocal(LS_KEYS.subscribers, [
      {
        id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        email: cleaned,
        createdAt: new Date().toISOString(),
      },
      ...existing,
    ]);
  }

  await fetchJsonSafe('/api/store/subscribers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: cleaned }),
  });
}

/**
 * Triggers email notification to Tam via backend /api/notify,
 * or directly via FormSubmit AJAX when running statically on Cloudflare Pages.
 */
export async function sendTamEmailNotification(payload: {
  type: 'order' | 'custom_order' | 'message';
  toEmail: string;
  replyTo?: string;
  subject: string;
  summaryText: string;
}): Promise<{ delivered: boolean }> {
  const serverRes = await fetchJsonSafe('/api/notify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (serverRes.data && typeof serverRes.data.delivered === 'boolean') {
    return { delivered: serverRes.data.delivered };
  }

  // Static Cloudflare Pages fallback via FormSubmit when Tam's email is set
  const recipient = (payload.toEmail || '').trim();
  if (recipient && recipient.includes('@')) {
    try {
      const formRes = await fetch(
        `https://formsubmit.co/ajax/${encodeURIComponent(recipient)}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            _subject: payload.subject,
            _template: 'box',
            _captcha: 'false',
            ...(payload.replyTo ? { _replyto: payload.replyTo } : {}),
            Type: payload.type.replace('_', ' ').toUpperCase(),
            Details: payload.summaryText,
          }),
        },
      );
      return { delivered: formRes.ok };
    } catch {
      return { delivered: false };
    }
  }

  return { delivered: false };
}

// =========================================================================
// PAYPAL CHECKOUT CLIENT HELPERS (Calls server-side /api/paypal/* routes)
// =========================================================================

export async function fetchPayPalConfig(): Promise<PayPalConfigResponse> {
  const res = await fetchJsonSafe('/api/paypal/config');
  if (res.ok && res.data && typeof res.data.configured === 'boolean') {
    return {
      configured: Boolean(res.data.configured),
      clientId: typeof res.data.clientId === 'string' ? res.data.clientId : '',
      mode: res.data.mode === 'live' ? 'live' : 'sandbox',
      currencyCode:
        typeof res.data.currencyCode === 'string' && res.data.currencyCode
          ? res.data.currencyCode
          : 'NZD',
    };
  }
  return {
    configured: false,
    clientId: '',
    mode: 'sandbox',
    currencyCode: 'NZD',
  };
}

export async function createPayPalOrder(payload: {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  notes: string;
  currencyCode: string;
  items: Array<{
    productId?: string;
    name: string;
    category: string;
    colours: string;
    size: string;
    price: string;
    quantity: number;
    isCustom: boolean;
    customSpec?: {
      description?: string;
      budgetOrDate?: string;
    };
  }>;
}): Promise<{
  ok: boolean;
  paypalOrderId: string;
  orderNumber: string;
  totalAmount: string;
  currencyCode: string;
  error?: string;
}> {
  const res = await fetchJsonSafe('/api/paypal/create-order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (res.ok && res.data && typeof res.data.paypalOrderId === 'string') {
    return {
      ok: true,
      paypalOrderId: res.data.paypalOrderId,
      orderNumber: String(res.data.orderNumber || ''),
      totalAmount: String(res.data.totalAmount || ''),
      currencyCode: String(res.data.currencyCode || payload.currencyCode),
    };
  }
  return {
    ok: false,
    paypalOrderId: '',
    orderNumber: '',
    totalAmount: '',
    currencyCode: payload.currencyCode,
    error:
      (res.data && typeof res.data.error === 'string' && res.data.error) ||
      'Unable to initialize PayPal checkout.',
  };
}

export async function capturePayPalOrder(payload: {
  paypalOrderId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  notes: string;
}): Promise<{
  ok: boolean;
  orderNumber: string;
  paypalOrderId: string;
  captureId: string;
  payerEmail: string;
  amount: string;
  currencyCode: string;
  paidAt: string;
  error?: string;
}> {
  const res = await fetchJsonSafe('/api/paypal/capture-order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (res.ok && res.data && res.data.ok) {
    return {
      ok: true,
      orderNumber: String(res.data.orderNumber || ''),
      paypalOrderId: String(res.data.paypalOrderId || payload.paypalOrderId),
      captureId: String(res.data.captureId || ''),
      payerEmail: String(res.data.payerEmail || ''),
      amount: String(res.data.amount || ''),
      currencyCode: String(res.data.currencyCode || 'NZD'),
      paidAt: String(res.data.paidAt || new Date().toISOString()),
    };
  }
  return {
    ok: false,
    orderNumber: '',
    paypalOrderId: payload.paypalOrderId,
    captureId: '',
    payerEmail: '',
    amount: '',
    currencyCode: 'NZD',
    paidAt: '',
    error:
      (res.data && typeof res.data.error === 'string' && res.data.error) ||
      'PayPal payment could not be captured.',
  };
}

// =========================================================================
// VISITOR & PRODUCT CLICK ANALYTICS HELPERS
// =========================================================================

export function createEmptyStoreAnalytics(): StoreAnalytics {
  return {
    totalVisitors: 0,
    totalSessions: 0,
    totalPageViews: 0,
    totalProductClicks: 0,
    pageViews: { home: 0, product: 0, about: 0, custom: 0, contact: 0 },
    products: {},
    daily: [],
    recentActivity: [],
    updatedAt: new Date().toISOString(),
  };
}

export function normalizeStoreAnalytics(raw: unknown): StoreAnalytics {
  const empty = createEmptyStoreAnalytics();
  if (!raw || typeof raw !== 'object') return empty;
  const r = raw as Partial<StoreAnalytics>;
  const pv = r.pageViews && typeof r.pageViews === 'object' ? r.pageViews : empty.pageViews;
  return {
    totalVisitors: Math.max(0, Number(r.totalVisitors) || 0),
    totalSessions: Math.max(0, Number(r.totalSessions) || 0),
    totalPageViews: Math.max(0, Number(r.totalPageViews) || 0),
    totalProductClicks: Math.max(0, Number(r.totalProductClicks) || 0),
    pageViews: {
      home: Math.max(0, Number(pv.home) || 0),
      product: Math.max(0, Number(pv.product) || 0),
      about: Math.max(0, Number(pv.about) || 0),
      custom: Math.max(0, Number(pv.custom) || 0),
      contact: Math.max(0, Number(pv.contact) || 0),
    },
    products: r.products && typeof r.products === 'object' ? r.products : {},
    daily: Array.isArray(r.daily) ? r.daily.slice(-30) : [],
    recentActivity: Array.isArray(r.recentActivity)
      ? r.recentActivity.slice(0, 30)
      : [],
    updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : empty.updatedAt,
  };
}

export function buildPublicSummary(a: StoreAnalytics): PublicAnalyticsSummary {
  const list = Object.values(a.products || {});
  const productClicks: Record<string, number> = {};
  for (const p of list) {
    productClicks[p.productId] = p.totalClicks;
  }
  const topProducts = [...list]
    .sort((x, y) => y.totalClicks - x.totalClicks || y.paypalClicks - x.paypalClicks)
    .slice(0, 8)
    .map((p) => ({
      productId: p.productId,
      productName: p.productName,
      totalClicks: p.totalClicks,
      views: p.views,
      cartClicks: p.cartClicks,
      paypalClicks: p.paypalClicks,
    }));

  return {
    totalVisitors: a.totalVisitors,
    totalPageViews: a.totalPageViews,
    totalProductClicks: a.totalProductClicks,
    productClicks,
    topProducts,
    updatedAt: a.updatedAt,
  };
}

function recordLocalAnalytics(mutator: (draft: StoreAnalytics) => void): StoreAnalytics {
  const current = normalizeStoreAnalytics(readLocal<unknown>(LS_KEYS.analytics, null));
  mutator(current);
  current.updatedAt = new Date().toISOString();
  writeLocal(LS_KEYS.analytics, current);
  return current;
}

export async function loadPublicAnalytics(): Promise<PublicAnalyticsSummary> {
  const localSummary = buildPublicSummary(
    normalizeStoreAnalytics(readLocal<unknown>(LS_KEYS.analytics, null)),
  );
  const res = await fetchJsonSafe('/api/analytics/public');
  if (
    res.ok &&
    res.data &&
    res.data.persisted !== 'client' &&
    typeof res.data.totalVisitors === 'number'
  ) {
    return {
      totalVisitors: Math.max(0, Number(res.data.totalVisitors) || 0),
      totalPageViews: Math.max(0, Number(res.data.totalPageViews) || 0),
      totalProductClicks: Math.max(0, Number(res.data.totalProductClicks) || 0),
      productClicks:
        res.data.productClicks && typeof res.data.productClicks === 'object'
          ? (res.data.productClicks as Record<string, number>)
          : {},
      topProducts: Array.isArray(res.data.topProducts)
        ? (res.data.topProducts as PublicAnalyticsSummary['topProducts'])
        : [],
      updatedAt:
        typeof res.data.updatedAt === 'string'
          ? res.data.updatedAt
          : new Date().toISOString(),
    };
  }
  return localSummary;
}

export async function trackSiteVisit(page: PageView): Promise<PublicAnalyticsSummary> {
  let isNewVisitor = false;
  let isNewSession = false;
  try {
    if (!localStorage.getItem(LS_KEYS.visitorId)) {
      localStorage.setItem(
        LS_KEYS.visitorId,
        `v_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      );
      isNewVisitor = true;
    }
    if (!sessionStorage.getItem(SESSION_TRACKED_KEY)) {
      sessionStorage.setItem(SESSION_TRACKED_KEY, '1');
      isNewSession = true;
    }
  } catch {
    isNewSession = true;
  }

  const nowIso = new Date().toISOString();
  const todayKey = nowIso.slice(0, 10);
  const local = recordLocalAnalytics((a) => {
    let day = a.daily.find((d) => d.date === todayKey);
    if (!day) {
      day = { date: todayKey, visitors: 0, pageViews: 0, productClicks: 0 };
      a.daily.push(day);
      if (a.daily.length > 30) a.daily = a.daily.slice(-30);
    }
    if (isNewVisitor || a.totalVisitors === 0) a.totalVisitors += 1;
    if (isNewSession || isNewVisitor || a.totalSessions === 0) {
      a.totalSessions += 1;
      day.visitors += 1;
      const pageTitles: Record<PageView, string> = {
        home: 'Shop Gallery',
        product: 'Product Page',
        collection: 'Gift Collection',
        about: 'About Tamra',
        custom: 'Custom Builder',
        contact: 'Email Tamra',
        promo_helper: 'Promo Helper',
        visualizer: 'Room Wall Visualizer',
        meanings: 'Crystal & Symbol Meanings',
        hint: 'Gift Hint & Builder',
        guides: 'Decor & Gift Guides',
        guide_article: 'Decor Guide Article',
      };
      a.recentActivity = [
        {
          id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          type: 'visit' as const,
          label: isNewVisitor ? 'New Site Visitor' : 'Returning Visitor',
          detail: `Landed on ${pageTitles[page]}`,
          action: 'visit' as const,
          page,
          timestamp: nowIso,
        },
        ...a.recentActivity,
      ].slice(0, 30);
    }
    a.totalPageViews += 1;
    a.pageViews[page] = (a.pageViews[page] || 0) + 1;
    day.pageViews += 1;
  });

  const res = await fetchJsonSafe('/api/analytics/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      eventType: 'visit',
      page,
      isNewVisitor,
      isNewSession,
    }),
  });

  if (
    res.ok &&
    res.data &&
    res.data.persisted !== 'client' &&
    res.data.summary &&
    typeof res.data.summary === 'object'
  ) {
    return res.data.summary as PublicAnalyticsSummary;
  }
  return buildPublicSummary(local);
}

export async function trackPageView(page: PageView): Promise<PublicAnalyticsSummary> {
  const nowIso = new Date().toISOString();
  const todayKey = nowIso.slice(0, 10);
  const local = recordLocalAnalytics((a) => {
    let day = a.daily.find((d) => d.date === todayKey);
    if (!day) {
      day = { date: todayKey, visitors: 0, pageViews: 0, productClicks: 0 };
      a.daily.push(day);
      if (a.daily.length > 30) a.daily = a.daily.slice(-30);
    }
    a.totalPageViews += 1;
    a.pageViews[page] = (a.pageViews[page] || 0) + 1;
    day.pageViews += 1;
  });

  const res = await fetchJsonSafe('/api/analytics/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      eventType: 'page_view',
      page,
    }),
  });

  if (
    res.ok &&
    res.data &&
    res.data.persisted !== 'client' &&
    res.data.summary &&
    typeof res.data.summary === 'object'
  ) {
    return res.data.summary as PublicAnalyticsSummary;
  }
  return buildPublicSummary(local);
}

export async function trackProductClick(
  product: { id: string; name: string; category: ProductCategory },
  action: AnalyticsProductAction,
): Promise<PublicAnalyticsSummary> {
  const nowIso = new Date().toISOString();
  const todayKey = nowIso.slice(0, 10);
  const local = recordLocalAnalytics((a) => {
    let day = a.daily.find((d) => d.date === todayKey);
    if (!day) {
      day = { date: todayKey, visitors: 0, pageViews: 0, productClicks: 0 };
      a.daily.push(day);
      if (a.daily.length > 30) a.daily = a.daily.slice(-30);
    }
    const existing = a.products[product.id] || {
      productId: product.id,
      productName: product.name,
      category: product.category,
      views: 0,
      cartClicks: 0,
      paypalClicks: 0,
      totalClicks: 0,
      lastClickedAt: nowIso,
    };
    existing.productName = product.name;
    existing.category = product.category;
    if (action === 'cart') existing.cartClicks += 1;
    else if (action === 'paypal') existing.paypalClicks += 1;
    else existing.views += 1;
    existing.totalClicks += 1;
    existing.lastClickedAt = nowIso;
    a.products[product.id] = existing;
    a.totalProductClicks += 1;
    day.productClicks += 1;

    const actionLabel =
      action === 'paypal'
        ? 'Tapped Pay with PayPal'
        : action === 'cart'
          ? 'Added to Cart'
          : 'Viewed Product';
    a.recentActivity = [
      {
        id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'product_click' as const,
        label: actionLabel,
        detail: product.name,
        action,
        productId: product.id,
        timestamp: nowIso,
      },
      ...a.recentActivity,
    ].slice(0, 30);
  });

  const res = await fetchJsonSafe('/api/analytics/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      eventType: 'product_click',
      productId: product.id,
      productName: product.name,
      category: product.category,
      action,
    }),
  });

  if (
    res.ok &&
    res.data &&
    res.data.persisted !== 'client' &&
    res.data.summary &&
    typeof res.data.summary === 'object'
  ) {
    return res.data.summary as PublicAnalyticsSummary;
  }
  return buildPublicSummary(local);
}

export async function loadAdminAnalytics(token: string): Promise<StoreAnalytics> {
  const local = normalizeStoreAnalytics(readLocal<unknown>(LS_KEYS.analytics, null));
  const res = await fetchJsonSafe('/api/store/admin/analytics', {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (res.ok && res.data && res.data.analytics && typeof res.data.analytics === 'object') {
    const serverAnalytics = normalizeStoreAnalytics(res.data.analytics);
    writeLocal(LS_KEYS.analytics, serverAnalytics);
    return serverAnalytics;
  }
  return local;
}

export async function resetAdminAnalytics(token: string): Promise<StoreAnalytics> {
  const fresh = createEmptyStoreAnalytics();
  writeLocal(LS_KEYS.analytics, fresh);
  const res = await fetchJsonSafe('/api/store/admin/analytics/reset', {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (res.ok && res.data && res.data.analytics && typeof res.data.analytics === 'object') {
    const serverFresh = normalizeStoreAnalytics(res.data.analytics);
    writeLocal(LS_KEYS.analytics, serverFresh);
    return serverFresh;
  }
  return fresh;
}


