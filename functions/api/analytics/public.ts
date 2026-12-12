interface KVNamespaceLike {
  get(key: string): Promise<string | null>;
}

interface Env {
  ANALYTICS_KV?: KVNamespaceLike;
}

const STORE_KEY = 'tdw_analytics_v1';

export async function onRequestGet(context: { env: Env }): Promise<Response> {
  if (!context.env.ANALYTICS_KV) {
    return Response.json({
      persisted: 'client',
      totalVisitors: 0,
      totalPageViews: 0,
      totalProductClicks: 0,
      productClicks: {},
      topProducts: [],
      updatedAt: new Date().toISOString(),
    });
  }

  const raw = await context.env.ANALYTICS_KV.get(STORE_KEY);
  if (!raw) {
    return Response.json({
      persisted: 'kv',
      totalVisitors: 0,
      totalPageViews: 0,
      totalProductClicks: 0,
      productClicks: {},
      topProducts: [],
      updatedAt: new Date().toISOString(),
    });
  }

  try {
    const a = JSON.parse(raw) as {
      totalVisitors?: number;
      totalPageViews?: number;
      totalProductClicks?: number;
      products?: Record<
        string,
        {
          productId: string;
          productName: string;
          totalClicks: number;
          views: number;
          cartClicks: number;
          paypalClicks: number;
        }
      >;
      updatedAt?: string;
    };
    const list = Object.values(a.products || {});
    const productClicks: Record<string, number> = {};
    for (const p of list) {
      productClicks[p.productId] = p.totalClicks || 0;
    }
    return Response.json({
      persisted: 'kv',
      totalVisitors: a.totalVisitors || 0,
      totalPageViews: a.totalPageViews || 0,
      totalProductClicks: a.totalProductClicks || 0,
      productClicks,
      topProducts: [...list]
        .sort((x, y) => (y.totalClicks || 0) - (x.totalClicks || 0))
        .slice(0, 8),
      updatedAt: a.updatedAt || new Date().toISOString(),
    });
  } catch {
    return Response.json({
      persisted: 'client',
      totalVisitors: 0,
      totalPageViews: 0,
      totalProductClicks: 0,
      productClicks: {},
      topProducts: [],
      updatedAt: new Date().toISOString(),
    });
  }
}
