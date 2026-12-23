import {execFile} from 'node:child_process';
import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import fs from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import dotenv from 'dotenv';
import express, {type Request, type Response} from 'express';
import nodemailer from 'nodemailer';
import {
  buildRssFeedXml,
  buildSitemapXml,
  buildSsrProducts,
  buildStructuredProductsJson,
  DEFAULT_SSR_SETTINGS,
  renderNoIndexPromoHelperHtml,
  renderPreRenderedCollectionHtml,
  renderPreRenderedFinderHtml,
  renderPreRenderedGuideArticleHtml,
  renderPreRenderedGuidesIndexHtml,
  renderPreRenderedHintHtml,
  renderPreRenderedHomeHtml,
  renderPreRenderedMeaningsHtml,
  renderPreRenderedProductHtml,
  renderPreRenderedVisualizerHtml,
} from './src/utils/ssrHtml.js';
import {findSeoGuideBySlug, SEO_GUIDES} from './src/data/guidesData.js';
import {
  getProductsForCollection,
  SEO_COLLECTIONS,
} from './src/data/seoCollections.js';
import {findProductBySlug, slugifyText} from './src/utils/productSlug.js';
import type {Product, StoreSettings} from './src/types.js';

dotenv.config();

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const CF_API_BASE = 'https://api.cloudflare.com/client/v4';
const CF_DOH_URL = 'https://cloudflare-dns.com/dns-query';

const HOSTNAME_REGEX =
  /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const CF_ID_REGEX = /^[a-f0-9]{32}$/i;
const PAGES_PROJECT_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,56}[a-z0-9])?$/;
const ALLOWED_DNS_TYPES = new Set(['A', 'AAAA', 'CNAME', 'TXT', 'MX']);
const ALLOWED_SSL_MODES = new Set(['off', 'flexible', 'full', 'strict']);

function normalizeHostname(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase().replace(/\.$/, '');
  if (!cleaned || net.isIP(cleaned) !== 0) return null;
  if (
    cleaned === 'localhost' ||
    cleaned.endsWith('.local') ||
    cleaned.endsWith('.internal') ||
    cleaned.endsWith('.localhost')
  ) {
    return null;
  }
  return HOSTNAME_REGEX.test(cleaned) ? cleaned : null;
}

function isValidCfId(raw: unknown): raw is string {
  return typeof raw === 'string' && CF_ID_REGEX.test(raw);
}

function isPrivateOrReservedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (
      lower === '::' ||
      lower === '::1' ||
      lower.startsWith('fc') ||
      lower.startsWith('fd') ||
      lower.startsWith('fe80:') ||
      lower.startsWith('::ffff:127.') ||
      lower.startsWith('::ffff:10.') ||
      lower.startsWith('::ffff:192.168.') ||
      lower.startsWith('::ffff:169.254.')
    ) {
      return true;
    }
    return false;
  }
  return true;
}

interface CfApiResponse<T> {
  success: boolean;
  errors?: Array<{code: number; message: string}>;
  messages?: Array<{code: number; message: string}>;
  result: T;
  result_info?: {
    total_count?: number;
  };
}

function cleanSecret(raw: string | undefined): string {
  if (!raw) return '';
  let val = raw.trim();
  if (
    (val.startsWith('"') && val.endsWith('"')) ||
    (val.startsWith("'") && val.endsWith("'"))
  ) {
    val = val.slice(1, -1).trim();
  }
  if (val.toLowerCase().startsWith('bearer ')) {
    val = val.slice(7).trim();
  }
  return val;
}

function getCfToken(): string {
  return cleanSecret(
    process.env.CLOUDFLARE_API_TOKEN ||
      process.env.CF_API_TOKEN ||
      process.env.CLOUDFLARE_TOKEN,
  );
}

function getCfAccountIdEnv(): string {
  return cleanSecret(
    process.env.CLOUDFLARE_ACCOUNT_ID || process.env.CF_ACCOUNT_ID,
  );
}

function getGithubToken(): string {
  const direct = cleanSecret(
    process.env.GITHUB_TOKEN ||
      process.env.GH_TOKEN ||
      process.env.GITHUB_PAT ||
      process.env.GITHUB_ACCESS_TOKEN,
  );
  if (direct) return direct;
  for (const [k, v] of Object.entries(process.env)) {
    if (/^(github|gh)_.*token$/i.test(k) || /^github.*pat$/i.test(k)) {
      const cleaned = cleanSecret(v);
      if (cleaned) return cleaned;
    }
  }
  return '';
}

async function cfRequest<T>(
  endpoint: string,
  options: {method?: string; body?: unknown} = {},
): Promise<{ok: boolean; status: number; data: CfApiResponse<T> | null; error?: string}> {
  const token = getCfToken();
  if (!token) {
    return {
      ok: false,
      status: 401,
      data: null,
      error: 'CLOUDFLARE_API_TOKEN is not configured on the server.',
    };
  }

  try {
    const response = await fetch(`${CF_API_BASE}${endpoint}`, {
      method: options.method || 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: AbortSignal.timeout(15000),
    });

    const data = (await response.json()) as CfApiResponse<T>;
    if (!response.ok || !data.success) {
      const msg =
        data?.errors?.map((e) => e.message).filter(Boolean).join('; ') ||
        `Cloudflare API returned HTTP ${response.status}`;
      return {ok: false, status: response.status, data, error: msg};
    }

    return {ok: true, status: response.status, data};
  } catch (err) {
    return {
      ok: false,
      status: 502,
      data: null,
      error:
        err instanceof Error
          ? `Failed to reach Cloudflare API: ${err.message}`
          : 'Failed to reach Cloudflare API.',
    };
  }
}

async function resolveAccountId(): Promise<string | null> {
  const configured = getCfAccountIdEnv();
  if (configured && isValidCfId(configured)) {
    return configured;
  }
  const accountsRes = await cfRequest<Array<{id: string; name: string}>>(
    '/accounts?per_page=5',
  );
  if (accountsRes.ok && Array.isArray(accountsRes.data?.result) && accountsRes.data.result[0]) {
    return accountsRes.data.result[0].id;
  }
  return null;
}

async function verifyCfToken(): Promise<{
  valid: boolean;
  tokenType: 'user' | 'account' | 'zone_fallback' | 'none';
  accountId: string | null;
  accountName: string | null;
  error?: string;
}> {
  const token = getCfToken();
  if (!token) {
    return {valid: false, tokenType: 'none', accountId: null, accountName: null};
  }

  const envAccountId = getCfAccountIdEnv();

  // 1. Try User API Token verify endpoint
  const userVerify = await cfRequest<{id: string; status: string}>('/user/tokens/verify');
  if (userVerify.ok && userVerify.data?.result?.status === 'active') {
    const accountsRes = await cfRequest<Array<{id: string; name: string}>>(
      '/accounts?per_page=5',
    );
    const primary =
      accountsRes.ok && Array.isArray(accountsRes.data?.result)
        ? accountsRes.data.result[0]
        : null;
    return {
      valid: true,
      tokenType: 'user',
      accountId: envAccountId || primary?.id || null,
      accountName: primary?.name || null,
    };
  }

  // 2. Try Account API Token verify endpoint (if account ID configured)
  if (envAccountId && isValidCfId(envAccountId)) {
    const acctVerify = await cfRequest<{id: string; status: string}>(
      `/accounts/${envAccountId}/tokens/verify`,
    );
    if (acctVerify.ok && acctVerify.data?.result?.status === 'active') {
      return {
        valid: true,
        tokenType: 'account',
        accountId: envAccountId,
        accountName: null,
      };
    }
  }

  // 3. Fallback: test direct /zones or /accounts call (works for scoped tokens)
  const zonesProbe = await cfRequest<Array<{id: string; name: string; account?: {id: string; name: string}}>>(
    '/zones?per_page=5',
  );
  if (zonesProbe.ok) {
    const firstAcct = zonesProbe.data?.result?.[0]?.account;
    return {
      valid: true,
      tokenType: 'zone_fallback',
      accountId: envAccountId || firstAcct?.id || null,
      accountName: firstAcct?.name || null,
    };
  }

  return {
    valid: false,
    tokenType: 'none',
    accountId: envAccountId || null,
    accountName: null,
    error: userVerify.error || zonesProbe.error || 'Token verification failed.',
  };
}

const PASSCODE_SALT = 'tdw_cosmic_salt_v1_2026';
const DEFAULT_PASSCODE_DIGEST =
  '040c7c348516a9886eaab80686ae14d9b246115d4bab642befa998e90627d795';

const activeAdminSessions = new Map<string, number>();
const ADMIN_SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function verifyAdminPasscode(candidate: string): boolean {
  const cleaned = candidate.trim();
  if (!cleaned || cleaned.length > 32) return false;

  const envCode = cleanSecret(process.env.ADMIN_PASSCODE);
  const expectedDigest = envCode
    ? crypto.createHash('sha256').update(`${PASSCODE_SALT}:${envCode}`).digest()
    : Buffer.from(DEFAULT_PASSCODE_DIGEST, 'hex');
  const candidateDigest = crypto
    .createHash('sha256')
    .update(`${PASSCODE_SALT}:${cleaned}`)
    .digest();

  if (expectedDigest.length !== candidateDigest.length) return false;
  return crypto.timingSafeEqual(expectedDigest, candidateDigest);
}

function issueAdminSessionToken(): string {
  const now = Date.now();
  for (const [tok, exp] of activeAdminSessions.entries()) {
    if (exp < now) activeAdminSessions.delete(tok);
  }
  const token = crypto.randomBytes(32).toString('hex');
  activeAdminSessions.set(token, now + ADMIN_SESSION_TTL_MS);
  return token;
}

async function isAuthorizedAdminRequest(req: Request): Promise<boolean> {
  // Allow direct unproxied loopback requests (only reachable inside container, never via external ingress)
  const remote = req.socket.remoteAddress || '';
  const hasForwarded = Boolean(req.headers['x-forwarded-for'] || req.headers['x-forwarded-host']);
  if (
    !hasForwarded &&
    (remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1')
  ) {
    return true;
  }

  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return false;
  const sessionToken = authHeader.slice(7).trim();
  if (!sessionToken) return false;

  const expiresAt = activeAdminSessions.get(sessionToken);
  if (!expiresAt) return false;
  if (Date.now() > expiresAt) {
    activeAdminSessions.delete(sessionToken);
    return false;
  }
  return true;
}

interface PersistedProductClick {
  productId: string;
  productName: string;
  category: string;
  views: number;
  cartClicks: number;
  paypalClicks: number;
  totalClicks: number;
  lastClickedAt: string;
}

interface PersistedDailyTraffic {
  date: string;
  visitors: number;
  pageViews: number;
  productClicks: number;
}

interface PersistedActivityItem {
  id: string;
  type: 'visit' | 'product_click';
  label: string;
  detail: string;
  action?: string;
  page?: string;
  productId?: string;
  timestamp: string;
}

interface PersistedAnalyticsData {
  totalVisitors: number;
  totalSessions: number;
  totalPageViews: number;
  totalProductClicks: number;
  pageViews: {
    home: number;
    product: number;
    about: number;
    custom: number;
    contact: number;
  };
  products: Record<string, PersistedProductClick>;
  daily: PersistedDailyTraffic[];
  recentActivity: PersistedActivityItem[];
  updatedAt: string;
}

function createEmptyAnalytics(): PersistedAnalyticsData {
  return {
    totalVisitors: 0,
    totalSessions: 0,
    totalPageViews: 0,
    totalProductClicks: 0,
    pageViews: {home: 0, product: 0, about: 0, custom: 0, contact: 0},
    products: {},
    daily: [],
    recentActivity: [],
    updatedAt: new Date().toISOString(),
  };
}

function normalizeAnalyticsData(raw: unknown): PersistedAnalyticsData {
  const empty = createEmptyAnalytics();
  if (!raw || typeof raw !== 'object') return empty;
  const r = raw as Partial<PersistedAnalyticsData>;
  const pv = r.pageViews && typeof r.pageViews === 'object' ? r.pageViews : {};
  const products: Record<string, PersistedProductClick> = {};
  if (r.products && typeof r.products === 'object') {
    for (const [k, v] of Object.entries(r.products)) {
      if (!v || typeof v !== 'object') continue;
      const item = v as Partial<PersistedProductClick>;
      products[k] = {
        productId: String(item.productId || k).slice(0, 80),
        productName: String(item.productName || 'Handmade Piece').slice(0, 120),
        category: String(item.category || 'dream_catcher').slice(0, 40),
        views: Math.max(0, Number(item.views) || 0),
        cartClicks: Math.max(0, Number(item.cartClicks) || 0),
        paypalClicks: Math.max(0, Number(item.paypalClicks) || 0),
        totalClicks: Math.max(0, Number(item.totalClicks) || 0),
        lastClickedAt:
          typeof item.lastClickedAt === 'string'
            ? item.lastClickedAt
            : empty.updatedAt,
      };
    }
  }
  return {
    totalVisitors: Math.max(0, Number(r.totalVisitors) || 0),
    totalSessions: Math.max(0, Number(r.totalSessions) || 0),
    totalPageViews: Math.max(0, Number(r.totalPageViews) || 0),
    totalProductClicks: Math.max(0, Number(r.totalProductClicks) || 0),
    pageViews: {
      home: Math.max(0, Number((pv as {home?: unknown}).home) || 0),
      product: Math.max(0, Number((pv as {product?: unknown}).product) || 0),
      about: Math.max(0, Number((pv as {about?: unknown}).about) || 0),
      custom: Math.max(0, Number((pv as {custom?: unknown}).custom) || 0),
      contact: Math.max(0, Number((pv as {contact?: unknown}).contact) || 0),
    },
    products,
    daily: Array.isArray(r.daily) ? r.daily.slice(-30) : [],
    recentActivity: Array.isArray(r.recentActivity)
      ? r.recentActivity.slice(0, 30)
      : [],
    updatedAt:
      typeof r.updatedAt === 'string' ? r.updatedAt : empty.updatedAt,
  };
}

interface PersistedStoreData {
  products: unknown[] | null;
  settings: Record<string, unknown> | null;
  orders: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  subscribers: Array<Record<string, unknown>>;
  analytics: PersistedAnalyticsData;
}

const DATA_DIR = path.join(__dirname, '.data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

async function readStoreData(): Promise<PersistedStoreData> {
  try {
    const raw = await fs.readFile(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedStoreData>;
    return {
      products: Array.isArray(parsed.products) ? parsed.products : null,
      settings:
        parsed.settings && typeof parsed.settings === 'object'
          ? parsed.settings
          : null,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : [],
      analytics: normalizeAnalyticsData(parsed.analytics),
    };
  } catch {
    return {
      products: null,
      settings: null,
      orders: [],
      messages: [],
      subscribers: [],
      analytics: createEmptyAnalytics(),
    };
  }
}

let storeMutationQueue: Promise<unknown> = Promise.resolve();

function withStoreLock<T>(task: () => Promise<T>): Promise<T> {
  const next = storeMutationQueue.then(task, task);
  storeMutationQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

async function writeStoreData(data: PersistedStoreData): Promise<void> {
  await fs.mkdir(DATA_DIR, {recursive: true});
  const nonce = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const tmpFile = `${STORE_FILE}.${nonce}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmpFile, STORE_FILE);
}

async function ghRequest<T>(
  endpoint: string,
  options: {method?: string; body?: unknown} = {},
): Promise<{ok: boolean; status: number; data: T | null; error?: string}> {
  const token = getGithubToken();
  if (!token) {
    return {
      ok: false,
      status: 401,
      data: null,
      error: 'GITHUB_TOKEN is not configured in Secrets.',
    };
  }
  try {
    const res = await fetch(`https://api.github.com${endpoint}`, {
      method: options.method || 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'TamrasDreamWorld-Deployer',
        'Content-Type': 'application/json',
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: AbortSignal.timeout(20000),
    });
    const text = await res.text();
    let json: unknown = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    if (!res.ok) {
      const msg =
        (json && typeof json === 'object' && 'message' in json
          ? String((json as {message: unknown}).message)
          : '') || `GitHub API returned HTTP ${res.status}`;
      return {ok: false, status: res.status, data: json as T | null, error: msg};
    }
    return {ok: true, status: res.status, data: json as T};
  } catch (err) {
    return {
      ok: false,
      status: 502,
      data: null,
      error: err instanceof Error ? err.message : 'Failed to reach GitHub API.',
    };
  }
}

async function collectRepoFiles(
  dir: string,
  baseDir: string,
): Promise<Array<{relPath: string; absPath: string}>> {
  const entries = await fs.readdir(dir, {withFileTypes: true});
  const results: Array<{relPath: string; absPath: string}> = [];
  const skipNames = new Set([
    'node_modules',
    'dist',
    '.git',
    '.data',
    '.env',
    '.env.local',
    'aistudio',
  ]);
  for (const entry of entries) {
    if (skipNames.has(entry.name)) continue;
    const absPath = path.join(dir, entry.name);
    const relPath = path.relative(baseDir, absPath).split(path.sep).join('/');
    if (entry.isDirectory()) {
      results.push(...(await collectRepoFiles(absPath, baseDir)));
    } else if (entry.isFile()) {
      results.push({relPath, absPath});
    }
  }
  return results;
}

interface DohAnswer {
  name: string;
  type: number;
  TTL: number;
  data: string;
}

interface DohJson {
  Status: number;
  Answer?: DohAnswer[];
}

async function queryDoh(domain: string, type: string): Promise<DohAnswer[]> {
  const url = new URL(CF_DOH_URL);
  url.searchParams.set('name', domain);
  url.searchParams.set('type', type);

  const res = await fetch(url.toString(), {
    headers: {Accept: 'application/dns-json'},
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) {
    throw new Error(`DNS-over-HTTPS query failed with HTTP ${res.status}`);
  }
  const json = (await res.json()) as DohJson;
  return Array.isArray(json.Answer) ? json.Answer : [];
}

function getRootDomain(hostname: string): string {
  const parts = hostname.split('.');
  if (parts.length <= 2) return hostname;
  return parts.slice(-2).join('.');
}

async function createApp() {
  const app = express();
  app.use(express.json({limit: '12mb'}));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({status: 'ok'});
  });

  // Admin keypad unlock with per-IP brute-force throttling
  const unlockAttempts = new Map<string, {count: number; resetAt: number}>();
  app.post('/api/admin/unlock', (req: Request, res: Response) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const record = unlockAttempts.get(ip);
    if (record && now < record.resetAt && record.count >= 20) {
      res.status(429).json({
        ok: false,
        error: 'Too many attempts. Please wait a minute and try again.',
      });
      return;
    }

    const code = typeof req.body?.code === 'string' ? req.body.code : '';
    if (!verifyAdminPasscode(code)) {
      if (!record || now > record.resetAt) {
        unlockAttempts.set(ip, {count: 1, resetAt: now + 5 * 60 * 1000});
      } else {
        record.count += 1;
      }
      res.status(401).json({ok: false, error: 'Incorrect passcode.'});
      return;
    }

    unlockAttempts.delete(ip);
    const token = issueAdminSessionToken();
    res.json({ok: true, token});
  });

  app.post('/api/admin/lock', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      activeAdminSessions.delete(authHeader.slice(7).trim());
    }
    res.json({ok: true});
  });

  // Public storefront read (products + public settings only — never PII)
  app.get('/api/store/public', async (_req: Request, res: Response) => {
    const data = await readStoreData();
    res.json({
      products: data.products,
      settings: data.settings,
    });
  });

  // Public order creation (with PayPal idempotency & lock)
  app.post('/api/store/orders', async (req: Request, res: Response) => {
    const order = req.body;
    if (
      !order ||
      typeof order !== 'object' ||
      typeof order.customerName !== 'string' ||
      typeof order.customerEmail !== 'string' ||
      !Array.isArray(order.items) ||
      order.items.length === 0
    ) {
      res.status(400).json({error: 'Invalid order payload.'});
      return;
    }
    const record = await withStoreLock(async () => {
      const store = await readStoreData();
      const incomingPaypalId =
        typeof order.paypalOrderId === 'string' && order.paypalOrderId.trim()
          ? order.paypalOrderId.trim()
          : '';
      if (incomingPaypalId) {
        const existing = store.orders.find(
          (o) => String(o.paypalOrderId || '') === incomingPaypalId,
        );
        if (existing) return existing;
      }
      // Never trust client-claimed PayPal paid status on unverified POST /api/store/orders;
      // only /api/paypal/capture-order may record verified PayPal payments.
      const created = {
        ...order,
        id:
          typeof order.id === 'string' && order.id.trim()
            ? order.id.trim().slice(0, 80)
            : `ord_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        paymentMode: 'arrange',
        paymentStatus: 'pending',
        paypalOrderId: undefined,
        paypalCaptureId: undefined,
        paypalPayerEmail: undefined,
        paidAmount: undefined,
        paidCurrency: undefined,
        paidAt: undefined,
        status: 'new',
        isReadByAdmin: false,
        adminNotes: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      store.orders = [created, ...store.orders].slice(0, 500);
      await writeStoreData(store);
      return created;
    });
    res.status(201).json({order: record});
  });

  // =========================================================================
  // PAYPAL AUTOMATIC END-TO-END CHECKOUT (Orders API v2 — Server-Side Secrets)
  // =========================================================================
  const PAYPAL_ALLOWED_CURRENCIES = new Set([
    'NZD',
    'AUD',
    'USD',
    'GBP',
    'EUR',
    'CAD',
  ]);
  const PAYPAL_ORDER_ID_REGEX = /^[A-Z0-9_-]{8,40}$/i;

  const resolvePayPalCurrency = (
    symbolOrCode?: string,
    settingsSymbol?: string,
  ): string => {
    const candidates = [
      symbolOrCode,
      settingsSymbol,
      process.env.PAYPAL_CURRENCY,
    ];
    for (const raw of candidates) {
      const c = String(raw || '').trim().toUpperCase();
      if (!c) continue;
      if (PAYPAL_ALLOWED_CURRENCIES.has(c)) return c;
      if (c === 'NZ$') return 'NZD';
      if (c === 'A$' || c === 'AU$') return 'AUD';
      if (c === '£') return 'GBP';
      if (c === '€') return 'EUR';
    }
    return 'NZD';
  };

  const getRawPayPalEnv = () => {
    const rawId = (process.env.PAYPAL_CLIENT_ID || '').trim();
    const rawSecret = (process.env.PAYPAL_CLIENT_SECRET || '').trim();
    const preferredMode: 'sandbox' | 'live' =
      (process.env.PAYPAL_MODE || '').trim().toLowerCase() === 'live'
        ? 'live'
        : 'sandbox';
    return {
      hasCredentials: Boolean(rawId && rawSecret),
      rawId,
      rawSecret,
      preferredMode,
    };
  };

  interface VerifiedPayPalSession {
    token: string;
    clientId: string;
    clientSecret: string;
    mode: 'sandbox' | 'live';
    baseUrl: string;
    expiresAt: number;
    fingerprint: string;
  }

  let cachedPayPalSession: VerifiedPayPalSession | null = null;

  const tryPayPalOAuth = async (
    clientId: string,
    clientSecret: string,
    mode: 'sandbox' | 'live',
  ): Promise<{token: string; expiresIn: number; baseUrl: string} | null> => {
    const baseUrl =
      mode === 'live'
        ? 'https://api-m.paypal.com'
        : 'https://api-m.sandbox.paypal.com';
    const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    try {
      const tokenRes = await fetch(`${baseUrl}/v1/oauth2/token`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${basic}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'grant_type=client_credentials',
        signal: AbortSignal.timeout(12000),
      });
      if (!tokenRes.ok) return null;
      const tokenJson = (await tokenRes.json().catch(() => ({}))) as {
        access_token?: string;
        expires_in?: number;
      };
      if (!tokenJson.access_token) return null;
      return {
        token: tokenJson.access_token,
        expiresIn: tokenJson.expires_in || 300,
        baseUrl,
      };
    } catch {
      return null;
    }
  };

  const resolveVerifiedPayPalAuth = async (): Promise<VerifiedPayPalSession> => {
    const raw = getRawPayPalEnv();
    if (!raw.hasCredentials) {
      throw new Error(
        'PayPal credentials are not configured yet. Add PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET to server secrets.',
      );
    }

    const fingerprint = crypto
      .createHash('sha256')
      .update(`${raw.rawId}:${raw.rawSecret}:${raw.preferredMode}`)
      .digest('hex')
      .slice(0, 16);

    const now = Date.now();
    if (
      cachedPayPalSession &&
      cachedPayPalSession.fingerprint === fingerprint &&
      cachedPayPalSession.expiresAt > now
    ) {
      return cachedPayPalSession;
    }

    const altMode: 'sandbox' | 'live' =
      raw.preferredMode === 'live' ? 'sandbox' : 'live';

    // Try exact order in preferred mode, then alternate mode; if both fail, check swapped order
    // (protects against accidentally pasting Client Secret into Client ID field and NEVER leaks a secret)
    const attempts: Array<{id: string; secret: string; mode: 'sandbox' | 'live'}> = [
      {id: raw.rawId, secret: raw.rawSecret, mode: raw.preferredMode},
      {id: raw.rawId, secret: raw.rawSecret, mode: altMode},
      {id: raw.rawSecret, secret: raw.rawId, mode: raw.preferredMode},
      {id: raw.rawSecret, secret: raw.rawId, mode: altMode},
    ];

    for (const attempt of attempts) {
      const oauth = await tryPayPalOAuth(attempt.id, attempt.secret, attempt.mode);
      if (oauth) {
        const ttlMs = Math.max(60, oauth.expiresIn - 60) * 1000;
        cachedPayPalSession = {
          token: oauth.token,
          clientId: attempt.id,
          clientSecret: attempt.secret,
          mode: attempt.mode,
          baseUrl: oauth.baseUrl,
          expiresAt: now + ttlMs,
          fingerprint,
        };
        return cachedPayPalSession;
      }
    }

    throw new Error(
      'Unable to authenticate with PayPal. Please verify your PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET.',
    );
  };

  const getPayPalAccessToken = async (): Promise<{
    token: string;
    baseUrl: string;
    mode: 'sandbox' | 'live';
  }> => {
    const verified = await resolveVerifiedPayPalAuth();
    return {
      token: verified.token,
      baseUrl: verified.baseUrl,
      mode: verified.mode,
    };
  };

  const parsePriceCents = (raw: unknown): number | null => {
    const cleaned = String(raw ?? '')
      .replace(/^(NZ\$|AU\$|A\$|US\$|NZD|AUD|USD|\$|£|€)\s*/i, '')
      .replace(/,/g, '')
      .trim();
    if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
    const num = Number(cleaned);
    if (!Number.isFinite(num) || num <= 0 || num > 25000) return null;
    return Math.round(num * 100);
  };

  interface PendingPayPalCheckout {
    orderNumber: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    deliveryAddress: string;
    notes: string;
    totalStr: string;
    currencyCode: string;
    currencySymbol: string;
    items: Array<Record<string, unknown>>;
    createdAtMs: number;
  }

  const pendingPayPalCheckouts = new Map<string, PendingPayPalCheckout>();

  const prunePendingPayPal = () => {
    const cutoff = Date.now() - 2 * 60 * 60 * 1000;
    for (const [key, entry] of pendingPayPalCheckouts.entries()) {
      if (entry.createdAtMs < cutoff) pendingPayPalCheckouts.delete(key);
    }
  };

  // Public PayPal configuration (returns ONLY OAuth-verified public clientId + mode; NEVER clientSecret)
  app.get('/api/paypal/config', async (_req: Request, res: Response) => {
    const store = await readStoreData();
    const settingsSymbol =
      store.settings && typeof store.settings.currencySymbol === 'string'
        ? store.settings.currencySymbol
        : undefined;
    const currencyCode = resolvePayPalCurrency(undefined, settingsSymbol);
    res.setHeader('Cache-Control', 'no-store');

    try {
      const verified = await resolveVerifiedPayPalAuth();
      res.json({
        configured: true,
        clientId: verified.clientId,
        mode: verified.mode,
        currencyCode,
      });
    } catch {
      const raw = getRawPayPalEnv();
      res.json({
        configured: false,
        clientId: '',
        mode: raw.preferredMode,
        currencyCode,
      });
    }
  });

  // Step 1 of Automatic PayPal Flow: Create PayPal Order with server-verified pricing
  app.post('/api/paypal/create-order', async (req: Request, res: Response) => {
    try {
      prunePendingPayPal();
      const body = req.body || {};
      const customerName = String(body.customerName || '').trim().slice(0, 120);
      const customerEmail = String(body.customerEmail || '').trim().slice(0, 160);
      const customerPhone = String(body.customerPhone || '').trim().slice(0, 40);
      const deliveryAddress = String(body.deliveryAddress || '')
        .trim()
        .slice(0, 400);
      const notes = String(body.notes || '').trim().slice(0, 2000);

      if (
        !customerName ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail) ||
        !deliveryAddress
      ) {
        res.status(400).json({
          error: 'Please enter your name, valid email address, and delivery address.',
        });
        return;
      }

      if (!Array.isArray(body.items) || body.items.length === 0) {
        res.status(400).json({error: 'Your cart is empty.'});
        return;
      }

      const store = await readStoreData();
      const serverProductMap = new Map<string, Record<string, unknown>>();
      if (Array.isArray(store.products)) {
        for (const p of store.products) {
          if (p && typeof p === 'object' && 'id' in p) {
            serverProductMap.set(
              String((p as {id: unknown}).id),
              p as Record<string, unknown>,
            );
          }
        }
      }

      const settingsSymbol =
        store.settings && typeof store.settings.currencySymbol === 'string'
          ? store.settings.currencySymbol
          : '$';
      const currencyCode = resolvePayPalCurrency(
        typeof body.currencyCode === 'string' ? body.currencyCode : undefined,
        settingsSymbol,
      );

      let itemTotalCents = 0;
      const paypalLineItems: Array<{
        name: string;
        quantity: string;
        unit_amount: {currency_code: string; value: string};
        category: string;
      }> = [];
      const orderItemsRecord: Array<Record<string, unknown>> = [];

      for (const raw of body.items.slice(0, 25)) {
        if (!raw || typeof raw !== 'object') continue;
        const isCustomItem = Boolean(raw.isCustom);
        const productId =
          typeof raw.productId === 'string' ? raw.productId.trim() : '';
        const serverProd =
          !isCustomItem && productId ? serverProductMap.get(productId) : undefined;

        const serverStockCount =
          serverProd && typeof serverProd.stockCount === 'number' && Number.isFinite(serverProd.stockCount)
            ? Math.max(0, Math.floor(serverProd.stockCount))
            : serverProd
              ? serverProd.inStock === false
                ? 0
                : 1
              : undefined;

        if (serverProd && (serverProd.inStock === false || serverStockCount === 0)) {
          const soldName = String(serverProd.name || raw.name || 'This item').trim();
          res.status(400).json({
            error: `"${soldName}" is currently sold out. Please remove it from your cart to continue.`,
          });
          return;
        }

        let unitCents: number | null = null;
        if (isCustomItem) {
          // Authoritative custom creation pricing tiers enforced on server
          const sizeKey = String(raw.size || '').trim().toLowerCase();
          unitCents = sizeKey.includes('small')
            ? 4500
            : sizeKey.includes('large')
              ? 6500
              : 5500;
        } else {
          // Authoritative price: always prefer persisted server product price when present
          const authoritativeRawPrice =
            serverProd && String(serverProd.price || '').trim()
              ? serverProd.price
              : raw.price;
          unitCents = parsePriceCents(authoritativeRawPrice);
        }

        if (!unitCents) {
          res.status(400).json({
            error: 'All items in PayPal checkout must have a valid price.',
          });
          return;
        }

        const requestedQty = Math.max(1, Math.floor(Number(raw.quantity) || 1));
        const maxAllowedQty = isCustomItem
          ? 5
          : serverStockCount !== undefined
            ? serverStockCount
            : 10;
        if (!isCustomItem && serverStockCount !== undefined && requestedQty > serverStockCount) {
          const itemLabel = String(serverProd?.name || raw.name || 'This piece').trim();
          res.status(400).json({
            error: `Only ${serverStockCount} available for "${itemLabel}". Please adjust your cart quantity.`,
          });
          return;
        }
        const qty = Math.min(maxAllowedQty, requestedQty);
        itemTotalCents += unitCents * qty;
        const unitStr = (unitCents / 100).toFixed(2);
        const itemName = String(serverProd?.name || raw.name || 'Handmade Piece')
          .trim()
          .slice(0, 120);

        const rawCustomSpec =
          raw.customSpec && typeof raw.customSpec === 'object'
            ? (raw.customSpec as Record<string, unknown>)
            : null;
        const customDescription = isCustomItem
          ? String(rawCustomSpec?.description || raw.customDescription || '')
              .trim()
              .slice(0, 1500)
          : '';
        const budgetOrDate = isCustomItem
          ? String(rawCustomSpec?.budgetOrDate || raw.budgetOrDate || '')
              .trim()
              .slice(0, 160)
          : '';

        paypalLineItems.push({
          name: itemName,
          quantity: String(qty),
          unit_amount: {currency_code: currencyCode, value: unitStr},
          category: 'PHYSICAL_GOODS',
        });

        orderItemsRecord.push({
          name: itemName,
          category: String(serverProd?.category || raw.category || 'dream_catcher'),
          colours: String(serverProd?.colours || raw.colours || '').slice(0, 160),
          size: String(serverProd?.size || raw.size || '').slice(0, 80),
          price: `${settingsSymbol}${unitStr}`,
          quantity: qty,
          isCustom: isCustomItem,
          customDescription,
          budgetOrDate,
        });
      }

      if (itemTotalCents <= 0 || paypalLineItems.length === 0) {
        res.status(400).json({error: 'Unable to calculate a valid order total.'});
        return;
      }

      const rawThreshold =
        store.settings &&
        typeof store.settings.freeShippingThresholdAUD === 'number' &&
        Number.isFinite(store.settings.freeShippingThresholdAUD) &&
        store.settings.freeShippingThresholdAUD > 0
          ? store.settings.freeShippingThresholdAUD
          : 80;
      const freeShippingThresholdCents = Math.round(rawThreshold * 100);
      const standardShippingCents = 995;
      const shippingCents =
        itemTotalCents >= freeShippingThresholdCents ? 0 : standardShippingCents;
      const grandTotalCents = itemTotalCents + shippingCents;

      const itemTotalStr = (itemTotalCents / 100).toFixed(2);
      const shippingStr = (shippingCents / 100).toFixed(2);
      const totalStr = (grandTotalCents / 100).toFixed(2);
      const orderNumber = `TDW-${new Date().getFullYear()}-${Math.floor(
        1000 + Math.random() * 9000,
      )}`;

      const {token, baseUrl} = await getPayPalAccessToken();
      const ppRes = await fetch(`${baseUrl}/v2/checkout/orders`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          intent: 'CAPTURE',
          purchase_units: [
            {
              reference_id: orderNumber,
              custom_id: orderNumber,
              description: `Tam's Dream World Order ${orderNumber}`,
              amount: {
                currency_code: currencyCode,
                value: totalStr,
                breakdown: {
                  item_total: {currency_code: currencyCode, value: itemTotalStr},
                  shipping: {currency_code: currencyCode, value: shippingStr},
                },
              },
              items: paypalLineItems,
            },
          ],
          application_context: {
            brand_name: "Tam's Dream World",
            shipping_preference: 'NO_SHIPPING',
            user_action: 'PAY_NOW',
          },
        }),
        signal: AbortSignal.timeout(20000),
      });

      const ppJson = (await ppRes.json().catch(() => ({}))) as {
        id?: string;
        message?: string;
        details?: Array<{description?: string}>;
      };
      if (!ppRes.ok || !ppJson.id) {
        res.status(502).json({
          error:
            ppJson.details?.[0]?.description ||
            ppJson.message ||
            'PayPal could not create the payment session.',
        });
        return;
      }

      pendingPayPalCheckouts.set(ppJson.id, {
        orderNumber,
        customerName,
        customerEmail,
        customerPhone,
        deliveryAddress,
        notes,
        totalStr,
        currencyCode,
        currencySymbol: settingsSymbol,
        items: orderItemsRecord,
        createdAtMs: Date.now(),
      });

      res.json({
        ok: true,
        paypalOrderId: ppJson.id,
        orderNumber,
        subtotalAmount: itemTotalStr,
        shippingAmount: shippingStr,
        totalAmount: totalStr,
        currencyCode,
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to initialize PayPal checkout.';
      const status = msg.includes('not configured') ? 503 : 500;
      res.status(status).json({error: msg});
    }
  });

  // Step 2 of Automatic PayPal Flow: Capture approved PayPal order & record Paid order
  app.post('/api/paypal/capture-order', async (req: Request, res: Response) => {
    try {
      const paypalOrderId = String(req.body?.paypalOrderId || '').trim();
      if (!PAYPAL_ORDER_ID_REGEX.test(paypalOrderId)) {
        res.status(400).json({error: 'Valid PayPal Order ID is required.'});
        return;
      }

      // Idempotency check: if already captured & stored, return existing paid order
      const existingStore = await readStoreData();
      const alreadyCaptured = existingStore.orders.find(
        (o) => String(o.paypalOrderId || '') === paypalOrderId,
      );
      if (alreadyCaptured) {
        res.json({
          ok: true,
          status: 'COMPLETED',
          order: alreadyCaptured,
          orderNumber: String(alreadyCaptured.orderNumber || ''),
          paypalOrderId,
          captureId: String(alreadyCaptured.paypalCaptureId || paypalOrderId),
          payerEmail: String(alreadyCaptured.paypalPayerEmail || ''),
          amount: String(alreadyCaptured.paidAmount || ''),
          currencyCode: String(alreadyCaptured.paidCurrency || 'AUD'),
          paidAt: String(alreadyCaptured.paidAt || ''),
        });
        return;
      }

      const {token, baseUrl} = await getPayPalAccessToken();
      const capRes = await fetch(
        `${baseUrl}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}/capture`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          signal: AbortSignal.timeout(20000),
        },
      );

      const capJson = (await capRes.json().catch(() => ({}))) as {
        id?: string;
        status?: string;
        message?: string;
        details?: Array<{description?: string}>;
        payer?: {email_address?: string};
        purchase_units?: Array<{
          reference_id?: string;
          custom_id?: string;
          payments?: {
            captures?: Array<{
              id?: string;
              status?: string;
              amount?: {value?: string; currency_code?: string};
            }>;
          };
        }>;
      };

      const unit = capJson.purchase_units?.[0];
      const capture = unit?.payments?.captures?.[0];
      if (
        !capRes.ok ||
        capJson.status !== 'COMPLETED' ||
        capture?.status === 'DECLINED' ||
        capture?.status === 'FAILED'
      ) {
        res.status(402).json({
          error:
            capJson.details?.[0]?.description ||
            capJson.message ||
            `PayPal payment was not completed (status: ${capture?.status || capJson.status || 'unknown'}).`,
        });
        return;
      }

      const captureId = capture?.id || capJson.id || paypalOrderId;
      const pending = pendingPayPalCheckouts.get(paypalOrderId);

      const capturedAmount = capture?.amount?.value || pending?.totalStr || '';
      const capturedCurrency =
        capture?.amount?.currency_code || pending?.currencyCode || 'AUD';

      if (pending && capturedAmount && capturedAmount !== pending.totalStr) {
        res.status(409).json({
          error:
            'Captured PayPal amount did not match the order total. Please contact Tamra with your PayPal receipt.',
        });
        return;
      }

      const orderNumber =
        pending?.orderNumber ||
        unit?.custom_id ||
        unit?.reference_id ||
        `TDW-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const payerEmail = capJson.payer?.email_address || '';
      const paidAt = new Date().toISOString();
      const hasCustomItems = Boolean(
        pending?.items?.some((it) => Boolean(it.isCustom)),
      );

      const savedOrder = await withStoreLock(async () => {
        const store = await readStoreData();
        const duplicate = store.orders.find(
          (o) => String(o.paypalOrderId || '') === paypalOrderId,
        );
        if (duplicate) return duplicate;

        const record = {
          id: `ord_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          orderNumber,
          customerName:
            pending?.customerName ||
            String(req.body?.customerName || 'PayPal Customer').trim().slice(0, 120),
          customerEmail:
            pending?.customerEmail ||
            String(req.body?.customerEmail || payerEmail).trim().slice(0, 160),
          customerPhone:
            pending?.customerPhone ||
            String(req.body?.customerPhone || '').trim().slice(0, 40),
          deliveryAddress:
            pending?.deliveryAddress ||
            String(req.body?.deliveryAddress || '').trim().slice(0, 400),
          notes:
            pending?.notes || String(req.body?.notes || '').trim().slice(0, 2000),
          hasCustomItems,
          paymentMode: 'paypal',
          paymentStatus: 'paid',
          paypalOrderId,
          paypalCaptureId: captureId,
          paypalPayerEmail: payerEmail,
          paidAmount: capturedAmount,
          paidCurrency: capturedCurrency,
          paidAt,
          totalDisplay: `${capturedCurrency} ${capturedAmount} (Paid via PayPal)`,
          items: pending?.items || [],
          status: 'new',
          isReadByAdmin: false,
          adminNotes: `PayPal payment captured automatically (Transaction ID: ${captureId}).`,
          createdAt: paidAt,
          updatedAt: paidAt,
        };
        store.orders = [record, ...store.orders].slice(0, 500);
        await writeStoreData(store);
        return record;
      });

      pendingPayPalCheckouts.delete(paypalOrderId);

      res.json({
        ok: true,
        status: 'COMPLETED',
        order: savedOrder,
        orderNumber,
        paypalOrderId,
        captureId,
        payerEmail,
        amount: capturedAmount,
        currencyCode: capturedCurrency,
        paidAt,
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to capture PayPal payment.';
      const status = msg.includes('not configured') ? 503 : 500;
      res.status(status).json({error: msg});
    }
  });

  // Public message creation
  app.post('/api/store/messages', async (req: Request, res: Response) => {
    const msg = req.body;
    if (
      !msg ||
      typeof msg !== 'object' ||
      typeof msg.senderName !== 'string' ||
      typeof msg.senderEmail !== 'string' ||
      typeof msg.body !== 'string'
    ) {
      res.status(400).json({error: 'Invalid message payload.'});
      return;
    }
    const store = await readStoreData();
    const record = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      senderName: msg.senderName.trim().slice(0, 120),
      senderEmail: msg.senderEmail.trim().slice(0, 160),
      body: msg.body.trim().slice(0, 2500),
      isReadByAdmin: false,
      status: 'new',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    store.messages = [record, ...store.messages].slice(0, 500);
    await writeStoreData(store);
    res.status(201).json({message: record});
  });

  // Public newsletter signup
  app.post('/api/store/subscribers', async (req: Request, res: Response) => {
    const email =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!email || !email.includes('@')) {
      res.status(400).json({error: 'Valid email is required.'});
      return;
    }
    const store = await readStoreData();
    if (!store.subscribers.some((s) => String(s.email).toLowerCase() === email)) {
      store.subscribers = [
        {
          id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          email: email.slice(0, 160),
          createdAt: new Date().toISOString(),
        },
        ...store.subscribers,
      ].slice(0, 2000);
      await writeStoreData(store);
    }
    res.status(201).json({ok: true});
  });

  // =========================================================================
  // VISITOR & PRODUCT CLICK ANALYTICS (Privacy-Safe, Rate-Limited, Real Counts)
  // =========================================================================
  const ALLOWED_PAGES = new Set(['home', 'product', 'about', 'custom', 'contact']);
  const ALLOWED_ACTIONS = new Set(['view', 'cart', 'paypal']);
  const analyticsHits = new Map<string, {count: number; resetAt: number}>();

  function allowAnalyticsTrack(ip: string): boolean {
    const now = Date.now();
    const rec = analyticsHits.get(ip);
    if (!rec || now > rec.resetAt) {
      analyticsHits.set(ip, {count: 1, resetAt: now + 5 * 60 * 1000});
      return true;
    }
    if (rec.count >= 240) return false;
    rec.count += 1;
    return true;
  }

  function buildPublicAnalyticsSummary(analytics: PersistedAnalyticsData) {
    const productClicks: Record<string, number> = {};
    const productList = Object.values(analytics.products);
    for (const p of productList) {
      productClicks[p.productId] = p.totalClicks;
    }
    const topProducts = [...productList]
      .sort((a, b) => b.totalClicks - a.totalClicks || b.paypalClicks - a.paypalClicks)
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
      totalVisitors: analytics.totalVisitors,
      totalPageViews: analytics.totalPageViews,
      totalProductClicks: analytics.totalProductClicks,
      productClicks,
      topProducts,
      updatedAt: analytics.updatedAt,
    };
  }

  app.get('/api/analytics/public', async (_req: Request, res: Response) => {
    const store = await readStoreData();
    res.json(buildPublicAnalyticsSummary(store.analytics));
  });

  app.post('/api/analytics/track', async (req: Request, res: Response) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    if (!allowAnalyticsTrack(ip)) {
      res.status(429).json({ok: false, error: 'Too many analytics events.'});
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const eventType = String(body.eventType || '').trim();
    if (!['visit', 'page_view', 'product_click'].includes(eventType)) {
      res.status(400).json({ok: false, error: 'Invalid analytics eventType.'});
      return;
    }

    const pageRaw = String(body.page || 'home').trim().toLowerCase();
    const page = ALLOWED_PAGES.has(pageRaw)
      ? (pageRaw as 'home' | 'product' | 'about' | 'custom' | 'contact')
      : 'home';
    const actionRaw = String(body.action || 'view').trim().toLowerCase();
    const action = ALLOWED_ACTIONS.has(actionRaw)
      ? (actionRaw as 'view' | 'cart' | 'paypal')
      : 'view';

    const productId = String(body.productId || '')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 80);
    const productName = String(body.productName || 'Handmade Piece')
      .trim()
      .slice(0, 120);
    const category = String(body.category || 'dream_catcher')
      .trim()
      .slice(0, 40);

    if (eventType === 'product_click' && !productId) {
      res.status(400).json({ok: false, error: 'productId is required.'});
      return;
    }

    const isNewVisitor = body.isNewVisitor === true;
    const isNewSession = body.isNewSession === true;

    const updatedAnalytics = await withStoreLock(async () => {
      const store = await readStoreData();
      const a = normalizeAnalyticsData(store.analytics);
      const nowIso = new Date().toISOString();
      const todayKey = nowIso.slice(0, 10);

      let dayBucket = a.daily.find((d) => d.date === todayKey);
      if (!dayBucket) {
        dayBucket = {
          date: todayKey,
          visitors: 0,
          pageViews: 0,
          productClicks: 0,
        };
        a.daily.push(dayBucket);
        if (a.daily.length > 30) {
          a.daily = a.daily.slice(-30);
        }
      }

      if (eventType === 'visit') {
        if (isNewVisitor || a.totalVisitors === 0) {
          a.totalVisitors += 1;
        }
        if (isNewSession || isNewVisitor || a.totalSessions === 0) {
          a.totalSessions += 1;
          dayBucket.visitors += 1;
        }
        a.totalPageViews += 1;
        a.pageViews[page] += 1;
        dayBucket.pageViews += 1;

        if (isNewSession || isNewVisitor) {
          const pageTitles: Record<string, string> = {
            home: 'Shop Gallery',
            product: 'Product Page',
            about: 'About Tamra',
            custom: 'Custom Builder',
            contact: 'Email Tam',
          };
          a.recentActivity = [
            {
              id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              type: 'visit' as const,
              label: isNewVisitor ? 'New Site Visitor' : 'Returning Visitor',
              detail: `Landed on ${pageTitles[page] || 'Shop Gallery'}`,
              action: 'visit',
              page,
              timestamp: nowIso,
            },
            ...a.recentActivity,
          ].slice(0, 30);
        }
      } else if (eventType === 'page_view') {
        a.totalPageViews += 1;
        a.pageViews[page] += 1;
        dayBucket.pageViews += 1;
      } else if (eventType === 'product_click') {
        const existing = a.products[productId] || {
          productId,
          productName,
          category,
          views: 0,
          cartClicks: 0,
          paypalClicks: 0,
          totalClicks: 0,
          lastClickedAt: nowIso,
        };
        existing.productName = productName || existing.productName;
        existing.category = category || existing.category;
        if (action === 'cart') {
          existing.cartClicks += 1;
        } else if (action === 'paypal') {
          existing.paypalClicks += 1;
        } else {
          existing.views += 1;
        }
        existing.totalClicks += 1;
        existing.lastClickedAt = nowIso;
        a.products[productId] = existing;
        a.totalProductClicks += 1;
        dayBucket.productClicks += 1;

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
            detail: existing.productName,
            action,
            productId,
            timestamp: nowIso,
          },
          ...a.recentActivity,
        ].slice(0, 30);
      }

      a.updatedAt = nowIso;
      store.analytics = a;
      await writeStoreData(store);
      return a;
    });

    res.json({
      ok: true,
      summary: buildPublicAnalyticsSummary(updatedAnalytics),
    });
  });

  // Admin: Read all private orders, messages, subscribers + products, settings & analytics
  app.get('/api/store/admin', async (req: Request, res: Response) => {
    if (!(await isAuthorizedAdminRequest(req))) {
      res.status(401).json({error: 'Admin passcode required.'});
      return;
    }
    const store = await readStoreData();
    res.json(store);
  });

  // Admin: Read full analytics telemetry
  app.get('/api/store/admin/analytics', async (req: Request, res: Response) => {
    if (!(await isAuthorizedAdminRequest(req))) {
      res.status(401).json({error: 'Admin passcode required.'});
      return;
    }
    const store = await readStoreData();
    res.json({ok: true, analytics: store.analytics});
  });

  // Admin: Reset analytics counters cleanly
  app.post('/api/store/admin/analytics/reset', async (req: Request, res: Response) => {
    if (!(await isAuthorizedAdminRequest(req))) {
      res.status(401).json({error: 'Admin passcode required.'});
      return;
    }
    const fresh = await withStoreLock(async () => {
      const store = await readStoreData();
      store.analytics = createEmptyAnalytics();
      await writeStoreData(store);
      return store.analytics;
    });
    res.json({ok: true, analytics: fresh});
  });

  // Admin: Save products catalogue
  app.put('/api/store/admin/products', async (req: Request, res: Response) => {
    if (!(await isAuthorizedAdminRequest(req))) {
      res.status(401).json({error: 'Admin passcode required.'});
      return;
    }
    if (!Array.isArray(req.body?.products)) {
      res.status(400).json({error: 'Products array required.'});
      return;
    }
    const products = await withStoreLock(async () => {
      const store = await readStoreData();
      store.products = req.body.products.slice(0, 200);
      await writeStoreData(store);
      return store.products;
    });
    res.json({ok: true, products});
  });

  // Admin: Save store settings
  app.put('/api/store/admin/settings', async (req: Request, res: Response) => {
    if (!(await isAuthorizedAdminRequest(req))) {
      res.status(401).json({error: 'Admin passcode required.'});
      return;
    }
    if (!req.body?.settings || typeof req.body.settings !== 'object') {
      res.status(400).json({error: 'Settings object required.'});
      return;
    }
    const settings = await withStoreLock(async () => {
      const store = await readStoreData();
      store.settings = {
        ...req.body.settings,
        updatedAt: new Date().toISOString(),
      };
      await writeStoreData(store);
      return store.settings;
    });
    res.json({ok: true, settings});
  });

  // Admin: Atomically sync both products & settings together in one lock
  app.put('/api/store/admin/sync', async (req: Request, res: Response) => {
    if (!(await isAuthorizedAdminRequest(req))) {
      res.status(401).json({error: 'Admin passcode required.'});
      return;
    }
    if (!Array.isArray(req.body?.products)) {
      res.status(400).json({error: 'Products array required.'});
      return;
    }
    if (!req.body?.settings || typeof req.body.settings !== 'object') {
      res.status(400).json({error: 'Settings object required.'});
      return;
    }
    const result = await withStoreLock(async () => {
      const store = await readStoreData();
      store.products = req.body.products.slice(0, 200);
      store.settings = {
        ...req.body.settings,
        updatedAt: new Date().toISOString(),
      };
      await writeStoreData(store);
      return {products: store.products, settings: store.settings};
    });
    res.json({ok: true, products: result.products, settings: result.settings});
  });

  // Admin: Update or delete an order
  app.patch('/api/store/admin/orders/:id', async (req: Request, res: Response) => {
    if (!(await isAuthorizedAdminRequest(req))) {
      res.status(401).json({error: 'Admin passcode required.'});
      return;
    }
    const store = await readStoreData();
    store.orders = store.orders.map((o) =>
      o.id === req.params.id
        ? {
            ...o,
            ...(req.body?.status ? {status: req.body.status} : {}),
            ...(typeof req.body?.isReadByAdmin === 'boolean'
              ? {isReadByAdmin: req.body.isReadByAdmin}
              : {}),
            ...(typeof req.body?.adminNotes === 'string'
              ? {adminNotes: req.body.adminNotes}
              : {}),
            updatedAt: new Date().toISOString(),
          }
        : o,
    );
    await writeStoreData(store);
    res.json({ok: true, orders: store.orders});
  });

  app.delete('/api/store/admin/orders/:id', async (req: Request, res: Response) => {
    if (!(await isAuthorizedAdminRequest(req))) {
      res.status(401).json({error: 'Admin passcode required.'});
      return;
    }
    const store = await readStoreData();
    store.orders = store.orders.filter((o) => o.id !== req.params.id);
    await writeStoreData(store);
    res.json({ok: true, orders: store.orders});
  });

  // Admin: Update or delete a message
  app.patch('/api/store/admin/messages/:id', async (req: Request, res: Response) => {
    if (!(await isAuthorizedAdminRequest(req))) {
      res.status(401).json({error: 'Admin passcode required.'});
      return;
    }
    const store = await readStoreData();
    store.messages = store.messages.map((m) =>
      m.id === req.params.id
        ? {
            ...m,
            ...(req.body?.status ? {status: req.body.status} : {}),
            ...(typeof req.body?.isReadByAdmin === 'boolean'
              ? {isReadByAdmin: req.body.isReadByAdmin}
              : {}),
            updatedAt: new Date().toISOString(),
          }
        : m,
    );
    await writeStoreData(store);
    res.json({ok: true, messages: store.messages});
  });

  app.delete('/api/store/admin/messages/:id', async (req: Request, res: Response) => {
    if (!(await isAuthorizedAdminRequest(req))) {
      res.status(401).json({error: 'Admin passcode required.'});
      return;
    }
    const store = await readStoreData();
    store.messages = store.messages.filter((m) => m.id !== req.params.id);
    await writeStoreData(store);
    res.json({ok: true, messages: store.messages});
  });

  // Simple per-IP rate limiter for email notification route (max 15 requests / 10 mins)
  const notifyHits = new Map<string, {count: number; resetAt: number}>();
  function allowNotify(ip: string): boolean {
    const now = Date.now();
    const existing = notifyHits.get(ip);
    if (!existing || now > existing.resetAt) {
      notifyHits.set(ip, {count: 1, resetAt: now + 10 * 60 * 1000});
      return true;
    }
    if (existing.count >= 15) return false;
    existing.count += 1;
    return true;
  }

  function escapeHtml(raw: unknown): string {
    return String(raw ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  // Real email notifications for Orders, Custom Orders, and Customer Messages to Tam
  app.post('/api/notify', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!allowNotify(clientIp)) {
      res.status(429).json({
        delivered: false,
        method: 'rate_limited',
        note: 'Too many requests. Please wait a few minutes and try again.',
      });
      return;
    }

    const type = typeof req.body?.type === 'string' ? req.body.type : '';
    if (!['order', 'custom_order', 'message'].includes(type)) {
      res.status(400).json({delivered: false, error: 'Invalid notification type.'});
      return;
    }

    const requestedTo =
      typeof req.body?.toEmail === 'string' ? req.body.toEmail.trim() : '';
    const envTo = (process.env.TAM_EMAIL || '').trim();
    const recipient = EMAIL_REGEX.test(requestedTo)
      ? requestedTo
      : EMAIL_REGEX.test(envTo)
        ? envTo
        : '';

    const subject =
      typeof req.body?.subject === 'string' && req.body.subject.trim()
        ? req.body.subject.trim().slice(0, 180)
        : "New Alert — Tam's Dream World";
    const summaryText =
      typeof req.body?.summaryText === 'string'
        ? req.body.summaryText.trim().slice(0, 5000)
        : '';
    const replyTo =
      typeof req.body?.replyTo === 'string' && EMAIL_REGEX.test(req.body.replyTo.trim())
        ? req.body.replyTo.trim()
        : undefined;

    if (!summaryText) {
      res.status(400).json({delivered: false, error: 'Missing notification content.'});
      return;
    }

    if (!recipient) {
      res.json({
        delivered: false,
        method: 'saved_only',
        note: 'Saved in Admin Dashboard. Add Tam’s email in Admin Settings (or TAM_EMAIL secret) to receive instant email alerts.',
      });
      return;
    }

    const htmlBody = `
      <div style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; background:#070312; color:#F5EBFF; padding:24px; border-radius:16px; border:1px solid #FF2E9A;">
        <h2 style="margin:0 0 12px; color:#00D4FF; letter-spacing:0.06em; text-transform:uppercase;">${escapeHtml(subject)}</h2>
        <pre style="white-space:pre-wrap; font-family:inherit; font-size:14px; line-height:1.6; color:#FFFFFF; background:#120826; padding:16px; border-radius:12px; border:1px solid #7B2FFF;">${escapeHtml(summaryText)}</pre>
        <p style="margin-top:16px; font-size:12px; color:#7CF2C0;">Tam's Dream World • tamsdreamworld.com</p>
      </div>
    `;

    // 1. Try Resend API if configured
    const resendKey = (process.env.RESEND_API_KEY || '').trim();
    if (resendKey) {
      try {
        const fromAddress =
          (process.env.RESEND_FROM || '').trim() ||
          "Tam's Dream World <onboarding@resend.dev>";
        const resendRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromAddress,
            to: [recipient],
            subject,
            text: summaryText,
            html: htmlBody,
            ...(replyTo ? {reply_to: replyTo} : {}),
          }),
          signal: AbortSignal.timeout(10000),
        });
        if (resendRes.ok) {
          res.json({
            delivered: true,
            method: 'resend',
            note: `Email notification sent to ${recipient}.`,
          });
          return;
        }
      } catch (err) {
        console.error('Resend notification failed:', err);
      }
    }

    // 2. Try SMTP via Nodemailer if configured
    const smtpHost = (process.env.SMTP_HOST || '').trim();
    const smtpUser = (process.env.SMTP_USER || '').trim();
    const smtpPass = (process.env.SMTP_PASS || '').trim();
    if (smtpHost && smtpUser && smtpPass) {
      try {
        const smtpPort = Number(process.env.SMTP_PORT) || 587;
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: smtpPort,
          secure: smtpPort === 465,
          auth: {user: smtpUser, pass: smtpPass},
        });
        await transporter.sendMail({
          from: (process.env.SMTP_FROM || '').trim() || smtpUser,
          to: recipient,
          replyTo,
          subject,
          text: summaryText,
          html: htmlBody,
        });
        res.json({
          delivered: true,
          method: 'smtp',
          note: `Email notification sent to ${recipient}.`,
        });
        return;
      } catch (err) {
        console.error('SMTP notification failed:', err);
      }
    }

    // 3. Fallback: Zero-config FormSubmit AJAX relay directly to Tam's email
    try {
      const origin = (process.env.APP_URL || 'https://tamsdreamworld.com').trim();
      const formRes = await fetch(
        `https://formsubmit.co/ajax/${encodeURIComponent(recipient)}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Origin: origin,
            Referer: origin,
          },
          body: JSON.stringify({
            _subject: subject,
            _template: 'box',
            _captcha: 'false',
            ...(replyTo ? {_replyto: replyTo} : {}),
            Type: type.replace('_', ' ').toUpperCase(),
            Details: summaryText,
          }),
          signal: AbortSignal.timeout(10000),
        },
      );
      if (formRes.ok) {
        res.json({
          delivered: true,
          method: 'formsubmit',
          note: `Email alert dispatched to ${recipient}.`,
        });
        return;
      }
    } catch (err) {
      console.error('FormSubmit relay failed:', err);
    }

    res.json({
      delivered: false,
      method: 'saved_only',
      note: 'Saved securely in Admin Dashboard. Configure RESEND_API_KEY or SMTP secrets for guaranteed inbox delivery.',
    });
  });

  // Public live DNS lookup via Cloudflare DoH
  app.get('/api/dns/lookup', async (req: Request, res: Response) => {
    const domain = normalizeHostname(req.query.domain);
    if (!domain) {
      res.status(400).json({
        error: 'Enter a valid public domain name (e.g. example.com or app.example.com).',
      });
      return;
    }

    const rootDomain = getRootDomain(domain);
    const nsTarget = rootDomain;

    try {
      const [nsAnswers, aAnswers, aaaaAnswers, cnameAnswers, txtAnswers, mxAnswers] =
        await Promise.all([
          queryDoh(nsTarget, 'NS'),
          queryDoh(domain, 'A'),
          queryDoh(domain, 'AAAA'),
          queryDoh(domain, 'CNAME'),
          queryDoh(domain, 'TXT'),
          queryDoh(rootDomain, 'MX'),
        ]);

      const nameservers = nsAnswers
        .filter((a) => a.type === 2)
        .map((a) => a.data.replace(/\.$/, '').toLowerCase());

      const usesCloudflareNs =
        nameservers.length > 0 &&
        nameservers.every((ns) => ns.endsWith('.ns.cloudflare.com'));

      const records = [
        ...aAnswers
          .filter((a) => a.type === 1)
          .map((a) => ({type: 'A', name: a.name.replace(/\.$/, ''), value: a.data, ttl: a.TTL})),
        ...aaaaAnswers
          .filter((a) => a.type === 28)
          .map((a) => ({
            type: 'AAAA',
            name: a.name.replace(/\.$/, ''),
            value: a.data,
            ttl: a.TTL,
          })),
        ...cnameAnswers
          .filter((a) => a.type === 5)
          .map((a) => ({
            type: 'CNAME',
            name: a.name.replace(/\.$/, ''),
            value: a.data.replace(/\.$/, ''),
            ttl: a.TTL,
          })),
        ...txtAnswers
          .filter((a) => a.type === 16)
          .map((a) => ({type: 'TXT', name: a.name.replace(/\.$/, ''), value: a.data, ttl: a.TTL})),
        ...mxAnswers
          .filter((a) => a.type === 15)
          .map((a) => ({type: 'MX', name: a.name.replace(/\.$/, ''), value: a.data, ttl: a.TTL})),
      ];

      res.json({
        domain,
        rootDomain,
        nameservers,
        usesCloudflareNs,
        hasRoutingRecord:
          aAnswers.some((a) => a.type === 1) ||
          aaaaAnswers.some((a) => a.type === 28) ||
          cnameAnswers.some((a) => a.type === 5),
        records,
        checkedAt: new Date().toISOString(),
      });
    } catch (err) {
      res.status(502).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to query public DNS records right now.',
      });
    }
  });

  // Public HTTPS / Cloudflare edge header probe with strict SSRF protection
  app.get('/api/domain/probe', async (req: Request, res: Response) => {
    const domain = normalizeHostname(req.query.domain);
    if (!domain) {
      res.status(400).json({error: 'Enter a valid public domain name.'});
      return;
    }

    try {
      const addresses = await dns.lookup(domain, {all: true});
      if (!addresses.length || addresses.some((entry) => isPrivateOrReservedIp(entry.address))) {
        res.status(400).json({
          error: 'Domain does not resolve to a reachable public IP address.',
        });
        return;
      }
    } catch {
      res.json({
        domain,
        reachable: false,
        httpsOk: false,
        proxiedByCloudflare: false,
        statusCode: null,
        serverHeader: null,
        cfRay: null,
        hsts: false,
        error: 'DNS did not resolve an A or AAAA record for this hostname yet.',
      });
      return;
    }

    try {
      const probeRes = await fetch(`https://${domain}/`, {
        method: 'HEAD',
        redirect: 'manual',
        signal: AbortSignal.timeout(6000),
      });

      const serverHeader = probeRes.headers.get('server');
      const cfRay = probeRes.headers.get('cf-ray');
      const hsts = Boolean(probeRes.headers.get('strict-transport-security'));
      const proxiedByCloudflare =
        Boolean(cfRay) ||
        (serverHeader ? serverHeader.toLowerCase().includes('cloudflare') : false);

      res.json({
        domain,
        reachable: true,
        httpsOk: probeRes.status >= 200 && probeRes.status < 500,
        proxiedByCloudflare,
        statusCode: probeRes.status,
        serverHeader,
        cfRay,
        hsts,
      });
    } catch (err) {
      res.json({
        domain,
        reachable: false,
        httpsOk: false,
        proxiedByCloudflare: false,
        statusCode: null,
        serverHeader: null,
        cfRay: null,
        hsts: false,
        error:
          err instanceof Error
            ? `HTTPS connection failed: ${err.message}`
            : 'HTTPS probe failed.',
      });
    }
  });

  // Check Cloudflare API token connection status (supports User & Account API tokens)
  app.get('/api/cloudflare/status', async (_req: Request, res: Response) => {
    const token = getCfToken();
    if (!token) {
      res.json({
        configured: false,
        valid: false,
        hasAccountId: Boolean(getCfAccountIdEnv()),
      });
      return;
    }

    const verified = await verifyCfToken();
    res.json({
      configured: true,
      valid: verified.valid,
      tokenType: verified.tokenType,
      accountId: verified.accountId,
      accountName: verified.accountName,
      hasAccountId: Boolean(verified.accountId),
      ...(verified.error ? {error: verified.error} : {}),
    });
  });

  // Protected: Combined Cloudflare + GitHub readiness status (never exposes secret values)
  app.get('/api/deploy/status', async (req: Request, res: Response) => {
    if (!(await isAuthorizedAdminRequest(req))) {
      res.status(401).json({error: 'Admin authorization required.'});
      return;
    }

    const cfTokenSet = Boolean(getCfToken());
    const ghTokenSet = Boolean(getGithubToken());
    const matchingEnvKeyNames = Object.keys(process.env)
      .filter((k) => /cloud|cf_|git|gh_|tam_|resend|smtp/i.test(k))
      .sort();

    const cfCheck = cfTokenSet
      ? await verifyCfToken()
      : {valid: false, tokenType: 'none' as const, accountId: getCfAccountIdEnv() || null, accountName: null};

    let cfZones: Array<{id: string; name: string; status: string; name_servers: string[]}> = [];
    let cfPages: Array<{name: string; subdomain: string; domains: string[]}> = [];

    if (cfCheck.valid) {
      const zRes = await cfRequest<Array<{id: string; name: string; status: string; name_servers: string[]}>>(
        '/zones?per_page=50',
      );
      if (zRes.ok && Array.isArray(zRes.data?.result)) {
        cfZones = zRes.data.result.map((z) => ({
          id: z.id,
          name: z.name,
          status: z.status,
          name_servers: z.name_servers || [],
        }));
      }
      if (cfCheck.accountId) {
        const pRes = await cfRequest<Array<{name: string; subdomain: string; domains: string[]}>>(
          `/accounts/${cfCheck.accountId}/pages/projects`,
        );
        if (pRes.ok && Array.isArray(pRes.data?.result)) {
          cfPages = pRes.data.result.map((p) => ({
            name: p.name,
            subdomain: p.subdomain,
            domains: p.domains || [],
          }));
        }
      }
    }

    let ghStatus: {
      configured: boolean;
      valid: boolean;
      login?: string;
      repos?: Array<{name: string; full_name: string; private: boolean; default_branch: string; html_url: string}>;
      error?: string;
    } = {configured: ghTokenSet, valid: false};

    if (ghTokenSet) {
      const userRes = await ghRequest<{login: string}>('/user');
      if (userRes.ok && userRes.data?.login) {
        const reposRes = await ghRequest<
          Array<{name: string; full_name: string; private: boolean; default_branch: string; html_url: string}>
        >('/user/repos?per_page=30&sort=updated');
        ghStatus = {
          configured: true,
          valid: true,
          login: userRes.data.login,
          repos:
            reposRes.ok && Array.isArray(reposRes.data)
              ? reposRes.data.map((r) => ({
                  name: r.name,
                  full_name: r.full_name,
                  private: r.private,
                  default_branch: r.default_branch,
                  html_url: r.html_url,
                }))
              : [],
        };
      } else {
        ghStatus = {configured: true, valid: false, error: userRes.error};
      }
    }

    res.json({
      matchingEnvKeyNames,
      cloudflare: {
        configured: cfTokenSet,
        ...cfCheck,
        zones: cfZones,
        pagesProjects: cfPages,
      },
      github: ghStatus,
    });
  });

  // Protected: Push full Tamra's Dream World project to GitHub via Git Data API
  app.post('/api/deploy/github-push', async (req: Request, res: Response) => {
    if (!(await isAuthorizedAdminRequest(req))) {
      res.status(401).json({error: 'Admin authorization required.'});
      return;
    }

    const rawRepoName =
      typeof req.body?.repoName === 'string' && req.body.repoName.trim()
        ? req.body.repoName.trim()
        : 'tamras-dream-world';
    const repoName = rawRepoName.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 80);
    const isPrivate = req.body?.private === true;

    const userRes = await ghRequest<{login: string}>('/user');
    if (!userRes.ok || !userRes.data?.login) {
      res.status(userRes.status || 401).json({
        error: userRes.error || 'Unable to authenticate with GitHub token.',
      });
      return;
    }
    const owner = userRes.data.login;

    // Check if repo exists; create with auto_init if not
    let repoRes = await ghRequest<{
      full_name: string;
      html_url: string;
      default_branch: string;
    }>(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}`);

    if (!repoRes.ok && repoRes.status === 404) {
      const createRes = await ghRequest<{
        full_name: string;
        html_url: string;
        default_branch: string;
      }>('/user/repos', {
        method: 'POST',
        body: {
          name: repoName,
          description: "Tamra's Dream World — Handmade Sun Catchers & Dream Catchers Storefront",
          private: isPrivate,
          auto_init: true,
        },
      });
      if (!createRes.ok || !createRes.data) {
        res.status(createRes.status || 500).json({
          error: createRes.error || 'Failed to create GitHub repository.',
        });
        return;
      }
      repoRes = createRes;
      // Brief pause for GitHub to initialize the initial commit on main
      await new Promise((r) => setTimeout(r, 1500));
    } else if (!repoRes.ok || !repoRes.data) {
      res.status(repoRes.status || 500).json({
        error: repoRes.error || 'Failed to read GitHub repository.',
      });
      return;
    }

    const repoData = repoRes.data;
    if (!repoData) {
      res.status(500).json({error: 'Repository metadata unavailable.'});
      return;
    }

    const branch = repoData.default_branch || 'main';
    const repoPath = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}`;

    // Ensure ref exists (handle empty repos initialized without commits)
    let parentSha: string | null = null;
    const refRes = await ghRequest<{object: {sha: string}}>(
      `${repoPath}/git/ref/heads/${encodeURIComponent(branch)}`,
    );
    if (refRes.ok && refRes.data?.object?.sha) {
      parentSha = refRes.data.object.sha;
    } else {
      // Bootstrap empty repo with README via Contents API so Git Data API works
      const initRes = await ghRequest<{commit: {sha: string}}>(
        `${repoPath}/contents/README.md`,
        {
          method: 'PUT',
          body: {
            message: "Initial commit for Tamra's Dream World",
            content: Buffer.from("# Tamra's Dream World\n").toString('base64'),
            branch,
          },
        },
      );
      if (!initRes.ok) {
        res.status(initRes.status || 500).json({
          error: initRes.error || 'Failed to initialize empty GitHub repository.',
        });
        return;
      }
      parentSha = initRes.data?.commit?.sha || null;
    }

    const files = await collectRepoFiles(__dirname, __dirname);
    const treeItems: Array<{path: string; mode: '100644'; type: 'blob'; sha: string}> = [];

    // Upload blobs in controlled batches of 3
    try {
      for (let i = 0; i < files.length; i += 3) {
        const batch = files.slice(i, i + 3);
        const uploaded = await Promise.all(
          batch.map(async (f) => {
            const buf = await fs.readFile(f.absPath);
            const blobRes = await ghRequest<{sha: string}>(`${repoPath}/git/blobs`, {
              method: 'POST',
              body: {
                content: buf.toString('base64'),
                encoding: 'base64',
              },
            });
            if (!blobRes.ok || !blobRes.data?.sha) {
              throw new Error(`Failed uploading ${f.relPath}: ${blobRes.error}`);
            }
            return {
              path: f.relPath,
              mode: '100644' as const,
              type: 'blob' as const,
              sha: blobRes.data.sha,
            };
          }),
        );
        treeItems.push(...uploaded);
      }
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'GitHub blob upload failed.',
      });
      return;
    }

    const treeRes = await ghRequest<{sha: string}>(`${repoPath}/git/trees`, {
      method: 'POST',
      body: {tree: treeItems},
    });
    if (!treeRes.ok || !treeRes.data?.sha) {
      res.status(treeRes.status || 500).json({
        error: treeRes.error || 'Failed creating Git tree.',
      });
      return;
    }

    const commitRes = await ghRequest<{sha: string}>(`${repoPath}/git/commits`, {
      method: 'POST',
      body: {
        message: "Deploy Tamra's Dream World storefront & admin panel",
        tree: treeRes.data.sha,
        ...(parentSha ? {parents: [parentSha]} : {}),
      },
    });
    if (!commitRes.ok || !commitRes.data?.sha) {
      res.status(commitRes.status || 500).json({
        error: commitRes.error || 'Failed creating Git commit.',
      });
      return;
    }

    const updateRef = await ghRequest(`${repoPath}/git/refs/heads/${encodeURIComponent(branch)}`, {
      method: 'PATCH',
      body: {sha: commitRes.data.sha, force: true},
    });
    if (!updateRef.ok) {
      res.status(updateRef.status || 500).json({
        error: updateRef.error || 'Failed updating branch reference.',
      });
      return;
    }

    res.json({
      success: true,
      owner,
      repoName,
      branch,
      filesPushed: treeItems.length,
      commitSha: commitRes.data.sha,
      repoUrl: repoData.html_url,
    });
  });

  // Protected: Configure Cloudflare Zone, Pages Project, Custom Domains, DNS CNAME & SSL
  app.post('/api/deploy/cloudflare-setup', async (req: Request, res: Response) => {
    if (!(await isAuthorizedAdminRequest(req))) {
      res.status(401).json({error: 'Admin authorization required.'});
      return;
    }

    const domain = normalizeHostname(req.body?.domain || 'tamsdreamworld.com');
    if (!domain) {
      res.status(400).json({error: 'Invalid domain name.'});
      return;
    }
    const rootDomain = getRootDomain(domain);
    const projectName =
      typeof req.body?.projectName === 'string' &&
      PAGES_PROJECT_REGEX.test(req.body.projectName.trim())
        ? req.body.projectName.trim()
        : 'tamras-dream-world';

    const verified = await verifyCfToken();
    if (!verified.valid) {
      res.status(401).json({
        error: verified.error || 'Cloudflare API token could not be verified.',
      });
      return;
    }

    const steps: Array<{step: string; ok: boolean; detail: string}> = [];
    const accountId = verified.accountId;

    // Step 1: Ensure Zone exists
    let zoneId: string | null = null;
    let nameservers: string[] = [];
    const zonesRes = await cfRequest<
      Array<{id: string; name: string; status: string; name_servers: string[]}>
    >(`/zones?name=${encodeURIComponent(rootDomain)}`);

    if (zonesRes.ok && zonesRes.data?.result?.[0]) {
      const z = zonesRes.data.result[0];
      zoneId = z.id;
      nameservers = z.name_servers || [];
      steps.push({
        step: 'Cloudflare Zone',
        ok: true,
        detail: `Found existing zone ${z.name} (status: ${z.status})`,
      });
    } else {
      const createZonePayload: Record<string, unknown> = {
        name: rootDomain,
        type: 'full',
        jump_start: true,
      };
      if (accountId) createZonePayload.account = {id: accountId};
      const created = await cfRequest<{
        id: string;
        name: string;
        status: string;
        name_servers: string[];
      }>('/zones', {method: 'POST', body: createZonePayload});

      if (created.ok && created.data?.result) {
        zoneId = created.data.result.id;
        nameservers = created.data.result.name_servers || [];
        steps.push({
          step: 'Cloudflare Zone',
          ok: true,
          detail: `Created zone ${rootDomain}. Nameservers: ${nameservers.join(', ')}`,
        });
      } else {
        steps.push({
          step: 'Cloudflare Zone',
          ok: false,
          detail: created.error || 'Could not create zone.',
        });
      }
    }

    // Step 2: Ensure Cloudflare Pages project exists
    let pagesSubdomain = `${projectName}.pages.dev`;
    if (accountId) {
      const existingProj = await cfRequest<{name: string; subdomain: string}>(
        `/accounts/${accountId}/pages/projects/${projectName}`,
      );
      if (existingProj.ok && existingProj.data?.result) {
        pagesSubdomain = existingProj.data.result.subdomain || pagesSubdomain;
        steps.push({
          step: 'Cloudflare Pages Project',
          ok: true,
          detail: `Project "${projectName}" ready (${pagesSubdomain})`,
        });
      } else {
        const createProj = await cfRequest<{name: string; subdomain: string}>(
          `/accounts/${accountId}/pages/projects`,
          {
            method: 'POST',
            body: {
              name: projectName,
              production_branch: 'main',
            },
          },
        );
        if (createProj.ok && createProj.data?.result) {
          pagesSubdomain = createProj.data.result.subdomain || pagesSubdomain;
          steps.push({
            step: 'Cloudflare Pages Project',
            ok: true,
            detail: `Created Pages project "${projectName}" (${pagesSubdomain})`,
          });
        } else {
          steps.push({
            step: 'Cloudflare Pages Project',
            ok: false,
            detail: createProj.error || 'Failed to create Pages project.',
          });
        }
      }

      // Step 3: Bind root & www custom domains to Pages project
      for (const host of [rootDomain, `www.${rootDomain}`]) {
        const bindRes = await cfRequest(
          `/accounts/${accountId}/pages/projects/${projectName}/domains`,
          {method: 'POST', body: {name: host}},
        );
        if (bindRes.ok || (bindRes.error && bindRes.error.toLowerCase().includes('already'))) {
          steps.push({
            step: `Bind Domain ${host}`,
            ok: true,
            detail: bindRes.ok ? `Bound ${host} to ${projectName}` : `${host} already bound`,
          });
        } else {
          steps.push({
            step: `Bind Domain ${host}`,
            ok: false,
            detail: bindRes.error || `Failed binding ${host}`,
          });
        }
      }
    } else {
      steps.push({
        step: 'Cloudflare Pages Project',
        ok: false,
        detail: 'Missing Cloudflare Account ID.',
      });
    }

    // Step 4: Ensure DNS CNAME records for root and www point to Pages & SSL Full + Always HTTPS
    if (zoneId) {
      const dnsList = await cfRequest<
        Array<{id: string; type: string; name: string; content: string}>
      >(`/zones/${zoneId}/dns_records?per_page=100`);
      const existingRecords = dnsList.ok && Array.isArray(dnsList.data?.result)
        ? dnsList.data.result
        : [];

      for (const host of [rootDomain, `www.${rootDomain}`]) {
        const match = existingRecords.find(
          (r) => r.name.toLowerCase() === host && (r.type === 'CNAME' || r.type === 'A'),
        );
        if (match && match.type === 'CNAME' && match.content.toLowerCase() === pagesSubdomain) {
          steps.push({
            step: `DNS ${host}`,
            ok: true,
            detail: `CNAME already points to ${pagesSubdomain}`,
          });
        } else if (match) {
          const upd = await cfRequest(`/zones/${zoneId}/dns_records/${match.id}`, {
            method: 'PUT',
            body: {
              type: 'CNAME',
              name: host,
              content: pagesSubdomain,
              ttl: 1,
              proxied: true,
            },
          });
          steps.push({
            step: `DNS ${host}`,
            ok: upd.ok,
            detail: upd.ok ? `Updated to CNAME → ${pagesSubdomain}` : upd.error || 'Failed update',
          });
        } else {
          const crt = await cfRequest(`/zones/${zoneId}/dns_records`, {
            method: 'POST',
            body: {
              type: 'CNAME',
              name: host,
              content: pagesSubdomain,
              ttl: 1,
              proxied: true,
            },
          });
          steps.push({
            step: `DNS ${host}`,
            ok: crt.ok,
            detail: crt.ok ? `Created CNAME → ${pagesSubdomain}` : crt.error || 'Failed create',
          });
        }
      }

      const [sslUpd, httpsUpd] = await Promise.all([
        cfRequest(`/zones/${zoneId}/settings/ssl`, {
          method: 'PATCH',
          body: {value: 'full'},
        }),
        cfRequest(`/zones/${zoneId}/settings/always_use_https`, {
          method: 'PATCH',
          body: {value: 'on'},
        }),
      ]);
      steps.push({
        step: 'SSL/TLS & Always HTTPS',
        ok: sslUpd.ok && httpsUpd.ok,
        detail:
          sslUpd.ok && httpsUpd.ok
            ? 'SSL set to Full and Always Use HTTPS enabled'
            : [sslUpd.error, httpsUpd.error].filter(Boolean).join('; '),
      });
    }

    res.json({
      domain: rootDomain,
      projectName,
      pagesSubdomain,
      zoneId,
      nameservers,
      steps,
    });
  });

  // Protected: Build dist/ and publish directly to Cloudflare Pages via Wrangler
  app.post('/api/deploy/cloudflare-publish', async (req: Request, res: Response) => {
    if (!(await isAuthorizedAdminRequest(req))) {
      res.status(401).json({error: 'Admin authorization required.'});
      return;
    }

    const projectName =
      typeof req.body?.projectName === 'string' &&
      PAGES_PROJECT_REGEX.test(req.body.projectName.trim())
        ? req.body.projectName.trim()
        : 'tamras-dream-world';

    const verified = await verifyCfToken();
    if (!verified.valid || !verified.accountId) {
      res.status(401).json({
        error: verified.error || 'Valid Cloudflare API token and Account ID are required.',
      });
      return;
    }

    const syncPayPalEnvToCloudflare = async (): Promise<{
      synced: boolean;
      error?: string;
    }> => {
      try {
        const ppVerified = await resolveVerifiedPayPalAuth();
        const ppCurrency = resolvePayPalCurrency(undefined, undefined);
        const envVars: Record<string, {type: string; value: string}> = {
          PAYPAL_CLIENT_ID: {type: 'secret_text', value: ppVerified.clientId},
          PAYPAL_CLIENT_SECRET: {type: 'secret_text', value: ppVerified.clientSecret},
          PAYPAL_MODE: {type: 'secret_text', value: ppVerified.mode},
          PAYPAL_CURRENCY: {type: 'secret_text', value: ppCurrency},
        };
        const patchRes = await cfRequest(
          `/accounts/${verified.accountId}/pages/projects/${encodeURIComponent(projectName)}`,
          {
            method: 'PATCH',
            body: {
              deployment_configs: {
                production: {env_vars: envVars},
                preview: {env_vars: envVars},
              },
            },
          },
        );
        if (!patchRes.ok) {
          return {
            synced: false,
            error: patchRes.error || `Cloudflare PATCH failed (HTTP ${patchRes.status})`,
          };
        }
        return {synced: true};
      } catch (err) {
        return {
          synced: false,
          error:
            err instanceof Error ? err.message : 'Failed to verify PayPal credentials.',
        };
      }
    };

    try {
      // 0. Sync verified PayPal environment variables server-to-server to Cloudflare Pages
      // so tamsdreamworld.com immediately supports live automatic PayPal payments
      const paypalSync = await syncPayPalEnvToCloudflare();

      // 1. Build fresh production dist/
      await execFileAsync('npm', ['run', 'build'], {
        cwd: __dirname,
        timeout: 120000,
        env: process.env,
      });

      // Remove raw user attachment folder from dist/ (keeps Cloudflare Pages well under 25MB/file cap)
      const aistudioCopy = path.join(__dirname, 'dist', 'assets', 'aistudio');
      await fs.rm(aistudioCopy, {recursive: true, force: true}).catch(() => undefined);

      // 2. Deploy dist/ to Cloudflare Pages using Wrangler with server-side credentials
      const {stdout, stderr} = await execFileAsync(
        'npx',
        [
          '--yes',
          'wrangler@3',
          'pages',
          'deploy',
          'dist',
          '--project-name',
          projectName,
          '--branch',
          'main',
          '--commit-dirty=true',
        ],
        {
          cwd: __dirname,
          timeout: 180000,
          env: {
            ...process.env,
            CLOUDFLARE_API_TOKEN: getCfToken(),
            CLOUDFLARE_ACCOUNT_ID: verified.accountId,
            CI: '1',
          },
        },
      );

      const combined = `${stdout}\n${stderr}`;
      const urlMatch = combined.match(/https:\/\/[a-zA-Z0-9.-]+\.pages\.dev[^\s]*/);
      res.json({
        success: true,
        projectName,
        deploymentUrl: urlMatch ? urlMatch[0] : `https://${projectName}.pages.dev`,
        paypalEnvSynced: paypalSync.synced,
        paypalEnvError: paypalSync.error || null,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Cloudflare Pages deployment failed.';
      res.status(500).json({
        success: false,
        error: message.slice(0, 800),
      });
    }
  });

  // Protected: Sync verified PayPal env vars to Cloudflare Pages without rebuilding
  app.post('/api/deploy/cloudflare-sync-paypal', async (req: Request, res: Response) => {
    if (!(await isAuthorizedAdminRequest(req))) {
      res.status(401).json({error: 'Admin authorization required.'});
      return;
    }
    const projectName =
      typeof req.body?.projectName === 'string' &&
      PAGES_PROJECT_REGEX.test(req.body.projectName.trim())
        ? req.body.projectName.trim()
        : 'tamras-dream-world';

    const verified = await verifyCfToken();
    if (!verified.valid || !verified.accountId) {
      res.status(401).json({
        error: verified.error || 'Valid Cloudflare API token and Account ID are required.',
      });
      return;
    }

    try {
      const ppVerified = await resolveVerifiedPayPalAuth();
      const ppCurrency = resolvePayPalCurrency(undefined, undefined);
      const envVars: Record<string, {type: string; value: string}> = {
        PAYPAL_CLIENT_ID: {type: 'secret_text', value: ppVerified.clientId},
        PAYPAL_CLIENT_SECRET: {type: 'secret_text', value: ppVerified.clientSecret},
        PAYPAL_MODE: {type: 'secret_text', value: ppVerified.mode},
        PAYPAL_CURRENCY: {type: 'secret_text', value: ppCurrency},
      };
      const patchRes = await cfRequest(
        `/accounts/${verified.accountId}/pages/projects/${encodeURIComponent(projectName)}`,
        {
          method: 'PATCH',
          body: {
            deployment_configs: {
              production: {env_vars: envVars},
              preview: {env_vars: envVars},
            },
          },
        },
      );
      res.status(patchRes.ok ? 200 : patchRes.status || 500).json({
        ok: patchRes.ok,
        status: patchRes.status,
        mode: ppVerified.mode,
        currencyCode: ppCurrency,
        error: patchRes.error || null,
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to sync PayPal env vars.',
      });
    }
  });

  // List Cloudflare zones
  app.get('/api/cloudflare/zones', async (_req: Request, res: Response) => {
    const result = await cfRequest<
      Array<{
        id: string;
        name: string;
        status: string;
        paused: boolean;
        name_servers: string[];
        original_name_servers?: string[];
        plan?: {name?: string};
      }>
    >('/zones?per_page=50');

    if (!result.ok) {
      res.status(result.status).json({error: result.error});
      return;
    }
    res.json({zones: result.data?.result || []});
  });

  // Add a domain/zone to Cloudflare to obtain nameservers
  app.post('/api/cloudflare/zones', async (req: Request, res: Response) => {
    const domain = normalizeHostname(req.body?.name);
    if (!domain) {
      res.status(400).json({error: 'Provide a valid root domain name (e.g. example.com).'});
      return;
    }
    const rootDomain = getRootDomain(domain);
    const accountId = await resolveAccountId();
    const payload: Record<string, unknown> = {
      name: rootDomain,
      type: 'full',
      jump_start: true,
    };
    if (accountId) {
      payload.account = {id: accountId};
    }

    const result = await cfRequest<{
      id: string;
      name: string;
      status: string;
      name_servers: string[];
    }>('/zones', {method: 'POST', body: payload});

    if (!result.ok) {
      res.status(result.status).json({error: result.error});
      return;
    }
    res.status(201).json({zone: result.data?.result});
  });

  // List DNS records for a zone
  app.get('/api/cloudflare/zones/:zoneId/dns', async (req: Request, res: Response) => {
    const {zoneId} = req.params;
    if (!isValidCfId(zoneId)) {
      res.status(400).json({error: 'Invalid Cloudflare zone ID.'});
      return;
    }

    const result = await cfRequest<
      Array<{
        id: string;
        type: string;
        name: string;
        content: string;
        proxied: boolean;
        proxiable: boolean;
        ttl: number;
      }>
    >(`/zones/${zoneId}/dns_records?per_page=100`);

    if (!result.ok) {
      res.status(result.status).json({error: result.error});
      return;
    }
    res.json({records: result.data?.result || []});
  });

  // Create a DNS record in a zone
  app.post('/api/cloudflare/zones/:zoneId/dns', async (req: Request, res: Response) => {
    const {zoneId} = req.params;
    if (!isValidCfId(zoneId)) {
      res.status(400).json({error: 'Invalid Cloudflare zone ID.'});
      return;
    }

    const type = typeof req.body?.type === 'string' ? req.body.type.toUpperCase() : '';
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
    const proxied = Boolean(req.body?.proxied);
    const ttl = Number(req.body?.ttl) || 1;
    const priority = req.body?.priority !== undefined ? Number(req.body.priority) : undefined;

    if (!ALLOWED_DNS_TYPES.has(type)) {
      res.status(400).json({error: 'Unsupported DNS record type.'});
      return;
    }
    if (!name || name.length > 253 || !content || content.length > 2048) {
      res.status(400).json({error: 'Record name and content are required.'});
      return;
    }

    const body: Record<string, unknown> = {
      type,
      name,
      content,
      ttl: ttl === 1 ? 1 : Math.max(60, Math.min(86400, ttl)),
    };
    if (type === 'A' || type === 'AAAA' || type === 'CNAME') {
      body.proxied = proxied;
    }
    if (type === 'MX' && priority !== undefined && Number.isFinite(priority)) {
      body.priority = Math.max(0, Math.min(65535, Math.round(priority)));
    }

    const result = await cfRequest(`/zones/${zoneId}/dns_records`, {
      method: 'POST',
      body,
    });
    if (!result.ok) {
      res.status(result.status).json({error: result.error});
      return;
    }
    res.status(201).json({record: result.data?.result});
  });

  // Update DNS record (e.g. toggle Cloudflare orange-cloud proxy)
  app.patch(
    '/api/cloudflare/zones/:zoneId/dns/:recordId',
    async (req: Request, res: Response) => {
      const {zoneId, recordId} = req.params;
      if (!isValidCfId(zoneId) || !isValidCfId(recordId)) {
        res.status(400).json({error: 'Invalid Cloudflare zone or record ID.'});
        return;
      }
      if (typeof req.body?.proxied !== 'boolean') {
        res.status(400).json({error: 'Specify boolean proxied field.'});
        return;
      }

      const result = await cfRequest(`/zones/${zoneId}/dns_records/${recordId}`, {
        method: 'PATCH',
        body: {proxied: req.body.proxied},
      });
      if (!result.ok) {
        res.status(result.status).json({error: result.error});
        return;
      }
      res.json({record: result.data?.result});
    },
  );

  // Delete a DNS record
  app.delete(
    '/api/cloudflare/zones/:zoneId/dns/:recordId',
    async (req: Request, res: Response) => {
      const {zoneId, recordId} = req.params;
      if (!isValidCfId(zoneId) || !isValidCfId(recordId)) {
        res.status(400).json({error: 'Invalid Cloudflare zone or record ID.'});
        return;
      }
      const result = await cfRequest(`/zones/${zoneId}/dns_records/${recordId}`, {
        method: 'DELETE',
      });
      if (!result.ok) {
        res.status(result.status).json({error: result.error});
        return;
      }
      res.json({deleted: true});
    },
  );

  // Get SSL/TLS settings for a zone
  app.get('/api/cloudflare/zones/:zoneId/ssl', async (req: Request, res: Response) => {
    const {zoneId} = req.params;
    if (!isValidCfId(zoneId)) {
      res.status(400).json({error: 'Invalid Cloudflare zone ID.'});
      return;
    }
    const [sslRes, httpsRes] = await Promise.all([
      cfRequest<{value: string}>(`/zones/${zoneId}/settings/ssl`),
      cfRequest<{value: string}>(`/zones/${zoneId}/settings/always_use_https`),
    ]);

    if (!sslRes.ok) {
      res.status(sslRes.status).json({error: sslRes.error});
      return;
    }

    res.json({
      sslMode: sslRes.data?.result?.value || 'flexible',
      alwaysUseHttps: httpsRes.ok ? httpsRes.data?.result?.value === 'on' : false,
    });
  });

  // Update SSL/TLS settings for a zone
  app.patch('/api/cloudflare/zones/:zoneId/ssl', async (req: Request, res: Response) => {
    const {zoneId} = req.params;
    if (!isValidCfId(zoneId)) {
      res.status(400).json({error: 'Invalid Cloudflare zone ID.'});
      return;
    }

    const sslMode = typeof req.body?.sslMode === 'string' ? req.body.sslMode : undefined;
    const alwaysUseHttps =
      typeof req.body?.alwaysUseHttps === 'boolean' ? req.body.alwaysUseHttps : undefined;

    if (sslMode !== undefined && !ALLOWED_SSL_MODES.has(sslMode)) {
      res.status(400).json({error: 'Invalid SSL mode.'});
      return;
    }

    if (sslMode !== undefined) {
      const r = await cfRequest(`/zones/${zoneId}/settings/ssl`, {
        method: 'PATCH',
        body: {value: sslMode},
      });
      if (!r.ok) {
        res.status(r.status).json({error: r.error});
        return;
      }
    }

    if (alwaysUseHttps !== undefined) {
      const r = await cfRequest(`/zones/${zoneId}/settings/always_use_https`, {
        method: 'PATCH',
        body: {value: alwaysUseHttps ? 'on' : 'off'},
      });
      if (!r.ok) {
        res.status(r.status).json({error: r.error});
        return;
      }
    }

    res.json({updated: true});
  });

  // List Cloudflare Pages projects
  app.get('/api/cloudflare/pages', async (_req: Request, res: Response) => {
    const accountId = await resolveAccountId();
    if (!accountId) {
      res.status(400).json({
        error:
          'Cloudflare Account ID could not be resolved. Set CLOUDFLARE_ACCOUNT_ID in Secrets or ensure your token includes Account:Read.',
      });
      return;
    }

    const result = await cfRequest<
      Array<{
        name: string;
        subdomain: string;
        domains: string[];
        production_branch: string;
        latest_deployment?: {
          url?: string;
          created_on?: string;
          latest_stage?: {name?: string; status?: string};
        };
      }>
    >(`/accounts/${accountId}/pages/projects`);

    if (!result.ok) {
      res.status(result.status).json({error: result.error});
      return;
    }
    res.json({projects: result.data?.result || [], accountId});
  });

  // Bind a custom domain to a Cloudflare Pages project
  app.post(
    '/api/cloudflare/pages/:projectName/domains',
    async (req: Request, res: Response) => {
      const {projectName} = req.params;
      if (!PAGES_PROJECT_REGEX.test(projectName)) {
        res.status(400).json({error: 'Invalid Cloudflare Pages project name.'});
        return;
      }
      const domain = normalizeHostname(req.body?.name);
      if (!domain) {
        res.status(400).json({error: 'Enter a valid domain name to bind.'});
        return;
      }

      const accountId = await resolveAccountId();
      if (!accountId) {
        res.status(400).json({error: 'Cloudflare Account ID is required.'});
        return;
      }

      const result = await cfRequest(
        `/accounts/${accountId}/pages/projects/${projectName}/domains`,
        {method: 'POST', body: {name: domain}},
      );
      if (!result.ok) {
        res.status(result.status).json({error: result.error});
        return;
      }
      res.status(201).json({domain: result.data?.result});
    },
  );

  async function getSsrRenderContext(manifest?: Record<string, {file: string}>) {
    const store = await readStoreData();
    const publicSettings: StoreSettings = {
      ...DEFAULT_SSR_SETTINGS,
      ...(store.settings && typeof store.settings === 'object'
        ? (store.settings as Partial<StoreSettings>)
        : {}),
      tamEmail: '',
    };
    const resolveAssetUrl = (assetPath: string): string => {
      const clean = assetPath.replace(/^\/+/, '');
      const hashed = manifest?.[clean]?.file;
      if (hashed) return `/${hashed.replace(/^\/+/, '')}`;
      return `/${clean}`;
    };
    const persistedProducts = Array.isArray(store.products)
      ? (store.products as Product[])
      : null;
    const ssrProducts = buildSsrProducts(resolveAssetUrl, persistedProducts);
    return {ssrProducts, publicSettings};
  }

  // Serve Vite in dev or pre-rendered static HTML / dist in production
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    const distProductsDir = path.resolve(distDir, 'product');
    let manifest: Record<string, {file: string}> = {};
    try {
      const rawManifest = await fs.readFile(
        path.join(distDir, '.vite', 'manifest.json'),
        'utf8',
      );
      manifest = JSON.parse(rawManifest) as Record<string, {file: string}>;
    } catch {
      manifest = {};
    }

    app.get('/', async (_req: Request, res: Response) => {
      try {
        const templateHtml = await fs.readFile(
          path.join(distDir, 'index.html'),
          'utf8',
        );
        const {ssrProducts, publicSettings} = await getSsrRenderContext(manifest);
        const html = renderPreRenderedHomeHtml(
          templateHtml,
          ssrProducts,
          publicSettings,
        );
        res.status(200).type('text/html; charset=utf-8').send(html);
      } catch {
        res.sendFile(path.join(distDir, 'index.html'));
      }
    });

    app.get('/product/:slug', async (req: Request, res: Response) => {
      const safeSlug = slugifyText(req.params.slug || '');
      if (safeSlug) {
        const staticProductFile = path.resolve(
          distProductsDir,
          `${safeSlug}.html`,
        );
        if (staticProductFile.startsWith(`${distProductsDir}${path.sep}`)) {
          try {
            const {ssrProducts, publicSettings} =
              await getSsrRenderContext(manifest);
            const matched = findProductBySlug(ssrProducts, safeSlug);
            if (matched) {
              const templateHtml = await fs.readFile(
                path.join(distDir, 'index.html'),
                'utf8',
              );
              const html = renderPreRenderedProductHtml(
                templateHtml,
                matched,
                ssrProducts,
                publicSettings,
              );
              res.status(200).type('text/html; charset=utf-8').send(html);
              return;
            }
            res.sendFile(staticProductFile);
            return;
          } catch {
            // Fall through to SPA shell
          }
        }
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });

    for (const collection of SEO_COLLECTIONS) {
      app.get(`/${collection.slug}`, async (_req: Request, res: Response) => {
        try {
          const staticColFile = path.join(distDir, `${collection.slug}.html`);
          const html = await fs.readFile(staticColFile, 'utf8');
          res.status(200).type('text/html; charset=utf-8').send(html);
        } catch {
          try {
            const templateHtml = await fs.readFile(
              path.join(distDir, 'index.html'),
              'utf8',
            );
            const {ssrProducts, publicSettings} = await getSsrRenderContext(manifest);
            const matching = getProductsForCollection(ssrProducts, collection);
            const html = renderPreRenderedCollectionHtml(
              templateHtml,
              collection,
              matching,
              SEO_COLLECTIONS,
              publicSettings,
            );
            res.status(200).type('text/html; charset=utf-8').send(html);
          } catch {
            res.sendFile(path.join(distDir, 'index.html'));
          }
        }
      });
    }

    app.get('/sitemap.xml', async (_req: Request, res: Response) => {
      try {
        const xml = await fs.readFile(path.join(distDir, 'sitemap.xml'), 'utf8');
        res.status(200).type('application/xml; charset=utf-8').send(xml);
      } catch {
        const {ssrProducts, publicSettings} = await getSsrRenderContext(manifest);
        const domain = (publicSettings.domain || 'tamsdreamworld.com')
          .replace(/^https?:\/\//i, '')
          .replace(/\/+$/, '');
        const xml = buildSitemapXml(
          `https://${domain}`,
          ssrProducts.map((p) => p.slug),
        );
        res.status(200).type('application/xml; charset=utf-8').send(xml);
      }
    });

    app.get('/feed.xml', async (_req: Request, res: Response) => {
      try {
        const xml = await fs.readFile(path.join(distDir, 'feed.xml'), 'utf8');
        res.status(200).type('application/rss+xml; charset=utf-8').send(xml);
      } catch {
        const {ssrProducts, publicSettings} = await getSsrRenderContext(manifest);
        const xml = buildRssFeedXml(ssrProducts, publicSettings);
        res.status(200).type('application/rss+xml; charset=utf-8').send(xml);
      }
    });

    app.get('/robots.txt', async (_req: Request, res: Response) => {
      try {
        const txt = await fs.readFile(path.join(distDir, 'robots.txt'), 'utf8');
        res.status(200).type('text/plain; charset=utf-8').send(txt);
      } catch {
        res
          .status(200)
          .type('text/plain; charset=utf-8')
          .send(
            'User-agent: *\nAllow: /\nDisallow: /promo-helper\n\nSitemap: https://tamsdreamworld.com/sitemap.xml\n',
          );
      }
    });

    app.get('/finder', async (_req: Request, res: Response) => {
      try {
        const html = await fs.readFile(path.join(distDir, 'finder.html'), 'utf8');
        res.status(200).type('text/html; charset=utf-8').send(html);
      } catch {
        res.sendFile(path.join(distDir, 'index.html'));
      }
    });

    for (const staticHub of ['visualizer', 'meanings', 'hint', 'guides']) {
      app.get(`/${staticHub}`, async (_req: Request, res: Response) => {
        try {
          const html = await fs.readFile(path.join(distDir, `${staticHub}.html`), 'utf8');
          res.status(200).type('text/html; charset=utf-8').send(html);
        } catch {
          res.sendFile(path.join(distDir, 'index.html'));
        }
      });
    }

    app.get('/guides/:slug', async (req: Request, res: Response) => {
      const matched = findSeoGuideBySlug(req.params.slug || '');
      if (matched) {
        try {
          const html = await fs.readFile(
            path.join(distDir, 'guides', `${matched.slug}.html`),
            'utf8',
          );
          res.status(200).type('text/html; charset=utf-8').send(html);
          return;
        } catch {
          // Fall through to SPA shell
        }
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });

    app.get('/promo-helper', async (_req: Request, res: Response) => {
      try {
        const promoFile = path.join(distDir, 'promo-helper.html');
        const html = await fs.readFile(promoFile, 'utf8');
        res.status(200).type('text/html; charset=utf-8').send(html);
      } catch {
        try {
          const templateHtml = await fs.readFile(
            path.join(distDir, 'index.html'),
            'utf8',
          );
          res
            .status(200)
            .type('text/html; charset=utf-8')
            .send(renderNoIndexPromoHelperHtml(templateHtml));
        } catch {
          res.sendFile(path.join(distDir, 'index.html'));
        }
      }
    });

    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });

    app.get('/', async (req: Request, res: Response, next) => {
      try {
        const rawTemplate = await fs.readFile(
          path.resolve(__dirname, 'index.html'),
          'utf8',
        );
        const {ssrProducts, publicSettings} = await getSsrRenderContext();
        const ssrHtml = renderPreRenderedHomeHtml(
          rawTemplate,
          ssrProducts,
          publicSettings,
        );
        const html = await vite.transformIndexHtml(req.originalUrl, ssrHtml);
        res.status(200).type('text/html; charset=utf-8').send(html);
      } catch (err) {
        next(err);
      }
    });

    app.get('/product/:slug', async (req: Request, res: Response, next) => {
      try {
        const safeSlug = slugifyText(req.params.slug || '');
        const rawTemplate = await fs.readFile(
          path.resolve(__dirname, 'index.html'),
          'utf8',
        );
        const {ssrProducts, publicSettings} = await getSsrRenderContext();
        const matched = safeSlug ? findProductBySlug(ssrProducts, safeSlug) : undefined;
        const ssrHtml = matched
          ? renderPreRenderedProductHtml(
              rawTemplate,
              matched,
              ssrProducts,
              publicSettings,
            )
          : rawTemplate;
        const html = await vite.transformIndexHtml(req.originalUrl, ssrHtml);
        res.status(200).type('text/html; charset=utf-8').send(html);
      } catch (err) {
        next(err);
      }
    });

    for (const collection of SEO_COLLECTIONS) {
      app.get(`/${collection.slug}`, async (req: Request, res: Response, next) => {
        try {
          const rawTemplate = await fs.readFile(
            path.resolve(__dirname, 'index.html'),
            'utf8',
          );
          const {ssrProducts, publicSettings} = await getSsrRenderContext();
          const matching = getProductsForCollection(ssrProducts, collection);
          const ssrHtml = renderPreRenderedCollectionHtml(
            rawTemplate,
            collection,
            matching,
            SEO_COLLECTIONS,
            publicSettings,
          );
          const html = await vite.transformIndexHtml(req.originalUrl, ssrHtml);
          res.status(200).type('text/html; charset=utf-8').send(html);
        } catch (err) {
          next(err);
        }
      });
    }

    app.get('/sitemap.xml', async (_req: Request, res: Response, next) => {
      try {
        const {ssrProducts, publicSettings} = await getSsrRenderContext();
        const domain = (publicSettings.domain || 'tamsdreamworld.com')
          .replace(/^https?:\/\//i, '')
          .replace(/\/+$/, '');
        const xml = buildSitemapXml(
          `https://${domain}`,
          ssrProducts.map((p) => p.slug),
        );
        res.status(200).type('application/xml; charset=utf-8').send(xml);
      } catch (err) {
        next(err);
      }
    });

    app.get('/robots.txt', async (_req: Request, res: Response, next) => {
      try {
        const {publicSettings} = await getSsrRenderContext();
        const domain = (publicSettings.domain || 'tamsdreamworld.com')
          .replace(/^https?:\/\//i, '')
          .replace(/\/+$/, '');
        res
          .status(200)
          .type('text/plain; charset=utf-8')
          .send(
            `User-agent: *\nAllow: /\nDisallow: /promo-helper\n\nSitemap: https://${domain}/sitemap.xml\n`,
          );
      } catch (err) {
        next(err);
      }
    });

    app.get('/finder', async (req: Request, res: Response, next) => {
      try {
        const rawTemplate = await fs.readFile(
          path.resolve(__dirname, 'index.html'),
          'utf8',
        );
        const {ssrProducts, publicSettings} = await getSsrRenderContext();
        const ssrHtml = renderPreRenderedFinderHtml(
          rawTemplate,
          ssrProducts,
          publicSettings,
        );
        const html = await vite.transformIndexHtml(req.originalUrl, ssrHtml);
        res.status(200).type('text/html; charset=utf-8').send(html);
      } catch (err) {
        next(err);
      }
    });

    app.get('/visualizer', async (req: Request, res: Response, next) => {
      try {
        const rawTemplate = await fs.readFile(path.resolve(__dirname, 'index.html'), 'utf8');
        const {ssrProducts, publicSettings} = await getSsrRenderContext();
        const html = await vite.transformIndexHtml(
          req.originalUrl,
          renderPreRenderedVisualizerHtml(rawTemplate, ssrProducts, publicSettings),
        );
        res.status(200).type('text/html; charset=utf-8').send(html);
      } catch (err) {
        next(err);
      }
    });

    app.get('/meanings', async (req: Request, res: Response, next) => {
      try {
        const rawTemplate = await fs.readFile(path.resolve(__dirname, 'index.html'), 'utf8');
        const {ssrProducts, publicSettings} = await getSsrRenderContext();
        const html = await vite.transformIndexHtml(
          req.originalUrl,
          renderPreRenderedMeaningsHtml(rawTemplate, ssrProducts, publicSettings),
        );
        res.status(200).type('text/html; charset=utf-8').send(html);
      } catch (err) {
        next(err);
      }
    });

    app.get('/hint', async (req: Request, res: Response, next) => {
      try {
        const rawTemplate = await fs.readFile(path.resolve(__dirname, 'index.html'), 'utf8');
        const {ssrProducts, publicSettings} = await getSsrRenderContext();
        const html = await vite.transformIndexHtml(
          req.originalUrl,
          renderPreRenderedHintHtml(rawTemplate, ssrProducts, publicSettings),
        );
        res.status(200).type('text/html; charset=utf-8').send(html);
      } catch (err) {
        next(err);
      }
    });

    app.get('/guides', async (req: Request, res: Response, next) => {
      try {
        const rawTemplate = await fs.readFile(path.resolve(__dirname, 'index.html'), 'utf8');
        const {publicSettings} = await getSsrRenderContext();
        const html = await vite.transformIndexHtml(
          req.originalUrl,
          renderPreRenderedGuidesIndexHtml(rawTemplate, publicSettings),
        );
        res.status(200).type('text/html; charset=utf-8').send(html);
      } catch (err) {
        next(err);
      }
    });

    for (const guide of SEO_GUIDES) {
      app.get(`/guides/${guide.slug}`, async (req: Request, res: Response, next) => {
        try {
          const rawTemplate = await fs.readFile(path.resolve(__dirname, 'index.html'), 'utf8');
          const {ssrProducts, publicSettings} = await getSsrRenderContext();
          const html = await vite.transformIndexHtml(
            req.originalUrl,
            renderPreRenderedGuideArticleHtml(rawTemplate, guide, ssrProducts, publicSettings),
          );
          res.status(200).type('text/html; charset=utf-8').send(html);
        } catch (err) {
          next(err);
        }
      });
    }

    app.get('/feed.xml', async (_req: Request, res: Response, next) => {
      try {
        const {ssrProducts, publicSettings} = await getSsrRenderContext();
        const xml = buildRssFeedXml(ssrProducts, publicSettings);
        res.status(200).type('application/rss+xml; charset=utf-8').send(xml);
      } catch (err) {
        next(err);
      }
    });

    app.get('/products.json', async (_req: Request, res: Response, next) => {
      try {
        const {ssrProducts, publicSettings} = await getSsrRenderContext();
        const payload = buildStructuredProductsJson(ssrProducts, publicSettings);
        res.status(200).type('application/json; charset=utf-8').json(payload);
      } catch (err) {
        next(err);
      }
    });

    app.get('/promo-helper', async (req: Request, res: Response, next) => {
      try {
        const rawTemplate = await fs.readFile(
          path.resolve(__dirname, 'index.html'),
          'utf8',
        );
        const ssrHtml = renderNoIndexPromoHelperHtml(rawTemplate);
        const html = await vite.transformIndexHtml(req.originalUrl, ssrHtml);
        res.status(200).type('text/html; charset=utf-8').send(html);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp();
