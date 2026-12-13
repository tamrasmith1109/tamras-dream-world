interface KVNamespaceLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}

interface Env {
  ANALYTICS_KV?: KVNamespaceLike;
}

const STORE_KEY = 'tdw_analytics_v1';
const ALLOWED_PAGES = new Set(['home', 'product', 'about', 'custom', 'contact']);
const ALLOWED_ACTIONS = new Set(['view', 'cart', 'paypal']);

interface ProductClick {
  productId: string;
  productName: string;
  category: string;
  views: number;
  cartClicks: number;
  paypalClicks: number;
  totalClicks: number;
  lastClickedAt: string;
}

interface StoreAnalyticsShape {
  totalVisitors: number;
  totalSessions: number;
  totalPageViews: number;
  totalProductClicks: number;
  pageViews: Record<string, number>;
  products: Record<string, ProductClick>;
  daily: Array<{
    date: string;
    visitors: number;
    pageViews: number;
    productClicks: number;
  }>;
  recentActivity: Array<{
    id: string;
    type: 'visit' | 'product_click';
    label: string;
    detail: string;
    action?: string;
    page?: string;
    productId?: string;
    timestamp: string;
  }>;
  updatedAt: string;
}

function emptyAnalytics(): StoreAnalyticsShape {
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

export async function onRequestPost(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  try {
    const body = (await context.request.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    const eventType = String(body.eventType || '').trim();
    if (!['visit', 'page_view', 'product_click'].includes(eventType)) {
      return Response.json(
        { ok: false, error: 'Invalid analytics eventType.' },
        { status: 400 },
      );
    }

    const pageRaw = String(body.page || 'home').trim().toLowerCase();
    const page = ALLOWED_PAGES.has(pageRaw) ? pageRaw : 'home';
    const actionRaw = String(body.action || 'view').trim().toLowerCase();
    const action = ALLOWED_ACTIONS.has(actionRaw) ? actionRaw : 'view';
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
      return Response.json(
        { ok: false, error: 'productId is required.' },
        { status: 400 },
      );
    }

    if (!context.env.ANALYTICS_KV) {
      return Response.json({
        ok: true,
        persisted: 'client',
      });
    }

    const raw = await context.env.ANALYTICS_KV.get(STORE_KEY);
    const a: StoreAnalyticsShape = raw
      ? ({ ...emptyAnalytics(), ...JSON.parse(raw) } as StoreAnalyticsShape)
      : emptyAnalytics();

    const nowIso = new Date().toISOString();
    const todayKey = nowIso.slice(0, 10);
    let bucket = a.daily.find((d) => d.date === todayKey);
    if (!bucket) {
      bucket = { date: todayKey, visitors: 0, pageViews: 0, productClicks: 0 };
      a.daily.push(bucket);
      if (a.daily.length > 30) a.daily = a.daily.slice(-30);
    }

    const isNewVisitor = body.isNewVisitor === true;
    const isNewSession = body.isNewSession === true;

    if (eventType === 'visit') {
      if (isNewVisitor || a.totalVisitors === 0) a.totalVisitors += 1;
      if (isNewSession || isNewVisitor || a.totalSessions === 0) {
        a.totalSessions += 1;
        bucket.visitors += 1;
      }
      a.totalPageViews += 1;
      a.pageViews[page] = (a.pageViews[page] || 0) + 1;
      bucket.pageViews += 1;
    } else if (eventType === 'page_view') {
      a.totalPageViews += 1;
      a.pageViews[page] = (a.pageViews[page] || 0) + 1;
      bucket.pageViews += 1;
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
      if (action === 'cart') existing.cartClicks += 1;
      else if (action === 'paypal') existing.paypalClicks += 1;
      else existing.views += 1;
      existing.totalClicks += 1;
      existing.lastClickedAt = nowIso;
      a.products[productId] = existing;
      a.totalProductClicks += 1;
      bucket.productClicks += 1;
    }

    a.updatedAt = nowIso;
    await context.env.ANALYTICS_KV.put(STORE_KEY, JSON.stringify(a));

    const productClicks: Record<string, number> = {};
    for (const p of Object.values(a.products)) {
      productClicks[p.productId] = p.totalClicks;
    }

    return Response.json({
      ok: true,
      persisted: 'kv',
      summary: {
        totalVisitors: a.totalVisitors,
        totalPageViews: a.totalPageViews,
        totalProductClicks: a.totalProductClicks,
        productClicks,
        topProducts: Object.values(a.products)
          .sort((x, y) => y.totalClicks - x.totalClicks)
          .slice(0, 8),
        updatedAt: a.updatedAt,
      },
    });
  } catch (err) {
    return Response.json(
      { ok: false, error: err instanceof Error ? err.message : 'Analytics error' },
      { status: 500 },
    );
  }
}
