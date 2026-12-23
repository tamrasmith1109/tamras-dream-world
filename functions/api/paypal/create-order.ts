interface Env {
  PAYPAL_CLIENT_ID?: string;
  PAYPAL_CLIENT_SECRET?: string;
  PAYPAL_MODE?: string;
  PAYPAL_CURRENCY?: string;
}

interface IncomingItem {
  productId?: string;
  name?: string;
  size?: string;
  price?: string | number;
  quantity?: number;
  isCustom?: boolean;
}

const ALLOWED_CURRENCIES = new Set(['NZD', 'AUD', 'USD', 'GBP', 'EUR', 'CAD']);

function resolveCurrency(symbolOrCode?: string, fallbackEnv?: string): string {
  const cleaned = (symbolOrCode || '').trim().toUpperCase();
  if (ALLOWED_CURRENCIES.has(cleaned)) return cleaned;
  if (cleaned === 'NZ$') return 'NZD';
  if (cleaned === 'A$' || cleaned === 'AU$') return 'AUD';
  if (cleaned === '£') return 'GBP';
  if (cleaned === '€') return 'EUR';
  const envCode = (fallbackEnv || '').trim().toUpperCase();
  return ALLOWED_CURRENCIES.has(envCode) ? envCode : 'AUD';
}

function parsePriceCents(raw: unknown): number | null {
  const str = String(raw ?? '')
    .replace(/^(NZ\$|AU\$|A\$|US\$|NZD|AUD|USD|\$|£|€)\s*/i, '')
    .replace(/,/g, '')
    .trim();
  if (!/^\d+(\.\d{1,2})?$/.test(str)) return null;
  const num = Number(str);
  if (!Number.isFinite(num) || num <= 0 || num > 25000) return null;
  return Math.round(num * 100);
}

async function resolveAuth(env: Env): Promise<{ token: string; baseUrl: string }> {
  const rawId = (env.PAYPAL_CLIENT_ID || '').trim();
  const rawSecret = (env.PAYPAL_CLIENT_SECRET || '').trim();
  if (!rawId || !rawSecret) {
    throw new Error('PayPal is not configured on the server yet.');
  }
  const preferredMode: 'sandbox' | 'live' =
    (env.PAYPAL_MODE || '').trim().toLowerCase() === 'live' ? 'live' : 'sandbox';
  const altMode: 'sandbox' | 'live' =
    preferredMode === 'live' ? 'sandbox' : 'live';

  const attempts: Array<{ id: string; secret: string; mode: 'sandbox' | 'live' }> = [
    { id: rawId, secret: rawSecret, mode: preferredMode },
    { id: rawId, secret: rawSecret, mode: altMode },
    { id: rawSecret, secret: rawId, mode: preferredMode },
    { id: rawSecret, secret: rawId, mode: altMode },
  ];

  for (const attempt of attempts) {
    const baseUrl =
      attempt.mode === 'live'
        ? 'https://api-m.paypal.com'
        : 'https://api-m.sandbox.paypal.com';
    const res = await fetch(`${baseUrl}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${btoa(`${attempt.id}:${attempt.secret}`)}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });
    if (res.ok) {
      const data = (await res.json()) as { access_token?: string };
      if (data.access_token) {
        return { token: data.access_token, baseUrl };
      }
    }
  }
  throw new Error('Unable to authenticate with PayPal.');
}

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  try {
    const body = (await context.request.json()) as {
      customerName?: string;
      customerEmail?: string;
      deliveryAddress?: string;
      currencyCode?: string;
      items?: IncomingItem[];
    };

    const customerName = String(body.customerName || '').trim().slice(0, 120);
    const customerEmail = String(body.customerEmail || '').trim().slice(0, 160);
    const deliveryAddress = String(body.deliveryAddress || '').trim().slice(0, 400);

    if (
      !customerName ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail) ||
      !deliveryAddress
    ) {
      return Response.json(
        { error: 'Please complete your name, valid email, and delivery address.' },
        { status: 400 },
      );
    }

    if (!Array.isArray(body.items) || body.items.length === 0) {
      return Response.json({ error: 'Cart cannot be empty.' }, { status: 400 });
    }

    const currencyCode = resolveCurrency(
      body.currencyCode,
      context.env.PAYPAL_CURRENCY,
    );

    let itemTotalCents = 0;
    const paypalItems: Array<{
      name: string;
      quantity: string;
      unit_amount: { currency_code: string; value: string };
      category: string;
    }> = [];

    for (const rawItem of body.items.slice(0, 25)) {
      let unitCents: number | null = null;
      if (rawItem.isCustom) {
        const sizeKey = String(rawItem.size || '').trim().toLowerCase();
        unitCents = sizeKey.includes('small')
          ? 4500
          : sizeKey.includes('large')
            ? 6500
            : 5500;
      } else {
        unitCents = parsePriceCents(rawItem.price);
      }
      const qty = Math.max(
        1,
        Math.min(rawItem.isCustom ? 5 : 10, Math.floor(Number(rawItem.quantity) || 1)),
      );
      if (!unitCents) {
        return Response.json(
          { error: 'All items in automatic PayPal checkout must have a valid price.' },
          { status: 400 },
        );
      }
      itemTotalCents += unitCents * qty;
      paypalItems.push({
        name: String(rawItem.name || 'Handmade Creation').trim().slice(0, 120),
        quantity: String(qty),
        unit_amount: {
          currency_code: currencyCode,
          value: (unitCents / 100).toFixed(2),
        },
        category: 'PHYSICAL_GOODS',
      });
    }

    if (itemTotalCents <= 0) {
      return Response.json({ error: 'Invalid order total.' }, { status: 400 });
    }

    const FREE_SHIPPING_THRESHOLD_CENTS = 8000;
    const STANDARD_AU_SHIPPING_CENTS = 995;
    const shippingCents =
      itemTotalCents >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : STANDARD_AU_SHIPPING_CENTS;
    const grandTotalCents = itemTotalCents + shippingCents;

    const itemTotalStr = (itemTotalCents / 100).toFixed(2);
    const shippingStr = (shippingCents / 100).toFixed(2);
    const totalStr = (grandTotalCents / 100).toFixed(2);
    const orderNumber = `TDW-${new Date().getFullYear()}-${Math.floor(
      1000 + Math.random() * 9000,
    )}`;

    const { token, baseUrl } = await resolveAuth(context.env);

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
                item_total: {
                  currency_code: currencyCode,
                  value: itemTotalStr,
                },
                shipping: {
                  currency_code: currencyCode,
                  value: shippingStr,
                },
              },
            },
            items: paypalItems,
          },
        ],
        application_context: {
          brand_name: "Tam's Dream World",
          shipping_preference: 'NO_SHIPPING',
          user_action: 'PAY_NOW',
        },
      }),
    });

    const ppData = (await ppRes.json()) as { id?: string; message?: string };
    if (!ppRes.ok || !ppData.id) {
      return Response.json(
        { error: ppData.message || 'PayPal could not create the payment order.' },
        { status: 502 },
      );
    }

    return Response.json({
      ok: true,
      paypalOrderId: ppData.id,
      orderNumber,
      subtotalAmount: itemTotalStr,
      shippingAmount: shippingStr,
      totalAmount: totalStr,
      currencyCode,
    });
  } catch (err) {
    return Response.json(
      {
        error:
          err instanceof Error ? err.message : 'Unable to start PayPal checkout.',
      },
      { status: 500 },
    );
  }
};
