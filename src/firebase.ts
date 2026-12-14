import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  initializeFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { Product, StoreSettings } from './types';

const app = initializeApp(firebaseConfig);

function createFirestoreInstance(): Firestore {
  if (typeof window !== 'undefined') {
    try {
      return initializeFirestore(
        app,
        {
          experimentalForceLongPolling: true,
          experimentalLongPollingOptions: { timeoutSeconds: 15 },
        },
        firebaseConfig.firestoreDatabaseId,
      );
    } catch {
      return getFirestore(app, firebaseConfig.firestoreDatabaseId);
    }
  }
  return getFirestore(app, firebaseConfig.firestoreDatabaseId);
}

export const db = createFirestoreInstance();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Startup connectivity check (only logs if Firebase config / network is offline)
async function testConnection(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export async function signInAdminWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutFirebaseAdmin(): Promise<void> {
  await signOut(auth);
}

/**
 * Fetches published handmade products from Firestore (bounded query).
 * Returns null if collection has not been seeded yet or offline.
 */
export async function fetchFirestorePublishedProducts(): Promise<Product[] | null> {
  const path = 'products';
  try {
    const q = query(
      collection(db, path),
      where('isPublished', '==', true),
      limit(100),
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const list: Product[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      const priceNum =
        typeof data.priceAUD === 'number' && Number.isFinite(data.priceAUD)
          ? data.priceAUD
          : Number(String(data.price || '49').replace(/[^0-9.]/g, '')) || 49;
      const title = String(data.title || data.name || 'Handmade Piece');
      const dimensions = String(data.dimensions || data.size || '');
      const colorTags = Array.isArray(data.colorTags)
        ? data.colorTags.map((t: unknown) => String(t)).slice(0, 10)
        : [];
      const stockCount =
        typeof data.stockCount === 'number' && Number.isFinite(data.stockCount)
          ? Math.max(0, Math.floor(data.stockCount))
          : data.inStock === false
            ? 0
            : 1;
      list.push({
        id: String(data.id || docSnap.id),
        slug: typeof data.slug === 'string' ? data.slug : undefined,
        title,
        name: title,
        category:
          data.category === 'sun_catcher' ||
          data.category === 'dream_catcher' ||
          data.category === 'custom'
            ? data.category
            : 'dream_catcher',
        colours: String(data.colours || colorTags.join(', ')),
        colourTags: colorTags,
        colorTags,
        dimensions,
        size: dimensions,
        materials: String(data.materials || ''),
        details: String(data.details || ''),
        whatsIncluded: typeof data.whatsIncluded === 'string' ? data.whatsIncluded : undefined,
        care: typeof data.care === 'string' ? data.care : undefined,
        dispatchTime: typeof data.dispatchTime === 'string' ? data.dispatchTime : undefined,
        imageUrl: String(data.imageUrl || ''),
        imageAltText: typeof data.imageAltText === 'string' ? data.imageAltText : undefined,
        priceAUD: priceNum,
        price: priceNum.toFixed(2),
        stockCount,
        inStock: stockCount > 0 && data.inStock !== false,
        featured: Boolean(data.featured ?? true),
        isCrystalGem: Boolean(data.isCrystalGem),
      });
    });
    return list.length > 0 ? list : null;
  } catch (error) {
    // Only throw structured FirestoreErrorInfo for permission failures; tolerate offline fallback cleanly
    if (error instanceof Error && error.message.toLowerCase().includes('permission')) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
    return null;
  }
}

export async function fetchFirestoreStoreSettings(): Promise<Partial<StoreSettings> | null> {
  const path = 'storeSettings/main';
  try {
    const snap = await getDoc(doc(db, 'storeSettings', 'main'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      domain: typeof data.domain === 'string' ? data.domain : undefined,
      announcementText:
        typeof data.announcementText === 'string' ? data.announcementText : undefined,
      aboutStory: typeof data.aboutStory === 'string' ? data.aboutStory : undefined,
      aboutPhotoUrl:
        typeof data.aboutPhotoUrl === 'string' ? data.aboutPhotoUrl : undefined,
      logoUrl: typeof data.logoUrl === 'string' ? data.logoUrl : undefined,
      enableRealPrices:
        typeof data.enableRealPrices === 'boolean' ? data.enableRealPrices : undefined,
      currencySymbol:
        typeof data.currencySymbol === 'string' ? data.currencySymbol : undefined,
      freeShippingThresholdAUD:
        typeof data.freeShippingThresholdAUD === 'number'
          ? data.freeShippingThresholdAUD
          : undefined,
    };
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('permission')) {
      handleFirestoreError(error, OperationType.GET, path);
    }
    return null;
  }
}

/**
 * Syncs normalized catalog products & settings to Firestore (verified Admin only).
 * Enforces every schema boundary from firebase-blueprint.json before writing.
 */
export async function syncCatalogToFirestore(
  products: Product[],
  settings: StoreSettings,
): Promise<boolean> {
  if (!auth.currentUser || !auth.currentUser.emailVerified) {
    return false;
  }

  const batch = writeBatch(db);
  for (const p of products.slice(0, 100)) {
    const safeId = p.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
    if (!safeId) continue;
    const title = (p.title || p.name || 'Handmade Piece').trim().slice(0, 160);
    const dimensions = (p.dimensions || p.size || '').trim().slice(0, 240);
    const priceNum =
      typeof p.priceAUD === 'number' && Number.isFinite(p.priceAUD) && p.priceAUD > 0
        ? Number(p.priceAUD.toFixed(2))
        : Math.max(1, Number((p.price || '49').replace(/[^0-9.]/g, '')) || 49);
    const stockCount =
      typeof p.stockCount === 'number' && Number.isFinite(p.stockCount)
        ? Math.max(0, Math.min(999, Math.floor(p.stockCount)))
        : p.inStock === false
          ? 0
          : 1;
    const tags = (p.colorTags || p.colourTags || [])
      .map((t) => String(t).trim().slice(0, 60))
      .filter(Boolean)
      .slice(0, 10);
    const slug = (p.slug || safeId.toLowerCase())
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 160);

    const payload: Record<string, unknown> = {
      id: safeId,
      title,
      name: title,
      category: p.category,
      colours: (p.colours || '').trim().slice(0, 240),
      colorTags: tags,
      materials: (p.materials || '').trim().slice(0, 600),
      dimensions,
      size: dimensions,
      details: (p.details || '').trim().slice(0, 1600),
      priceAUD: Math.min(5000, priceNum),
      price: Math.min(5000, priceNum).toFixed(2),
      stockCount,
      inStock: stockCount > 0 && p.inStock !== false,
      featured: Boolean(p.featured),
      isCrystalGem: Boolean(p.isCrystalGem),
      imageUrl: (p.imageUrl || '').trim().slice(0, 500),
      imageAltText: (p.imageAltText || title).trim().slice(0, 300),
      dispatchTime: (p.dispatchTime || 'Dispatches in 1–3 business days from Perth, WA')
        .trim()
        .slice(0, 160),
      isPublished: true,
      updatedAt: serverTimestamp(),
    };
    if (slug.length >= 2) payload.slug = slug;
    if (p.whatsIncluded) payload.whatsIncluded = p.whatsIncluded.trim().slice(0, 400);
    if (p.care) payload.care = p.care.trim().slice(0, 400);

    batch.set(doc(db, 'products', safeId), payload);
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products');
  }

  try {
    await setDoc(doc(db, 'storeSettings', 'main'), {
      domain: (settings.domain || 'tamsdreamworld.com').trim().slice(0, 120),
      announcementText: (settings.announcementText || '').trim().slice(0, 240),
      aboutStory: (settings.aboutStory || '').trim().slice(0, 4000),
      aboutPhotoUrl: (settings.aboutPhotoUrl || '').trim().slice(0, 500),
      logoUrl: (settings.logoUrl || '').trim().slice(0, 500),
      enableRealPrices: Boolean(settings.enableRealPrices),
      currencySymbol: (settings.currencySymbol || 'AU$').trim().slice(0, 12),
      freeShippingThresholdAUD: settings.freeShippingThresholdAUD ?? 80,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'storeSettings/main');
  }

  return true;
}
