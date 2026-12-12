interface Env {
  PAYPAL_CLIENT_ID?: string;
  PAYPAL_CLIENT_SECRET?: string;
  PAYPAL_MODE?: string;
  PAYPAL_CURRENCY?: string;
}

const ALLOWED_CURRENCIES = new Set(['NZD', 'AUD', 'USD', 'GBP', 'EUR', 'CAD']);

function resolveCurrency(raw?: string): string {
  const code = (raw || '').trim().toUpperCase();
  return ALLOWED_CURRENCIES.has(code) ? code : 'AUD';
}

async function tryOAuth(
  clientId: string,
  clientSecret: string,
  mode: 'sandbox' | 'live',
): Promise<boolean> {
  const baseUrl =
    mode === 'live'
      ? 'https://api-m.paypal.com'
      : 'https://api-m.sandbox.paypal.com';
  try {
    const res = await fetch(`${baseUrl}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { access_token?: string };
    return Boolean(data.access_token);
  } catch {
    return false;
  }
}

export const onRequestGet = async (context: { env: Env }) => {
  const rawId = (context.env.PAYPAL_CLIENT_ID || '').trim();
  const rawSecret = (context.env.PAYPAL_CLIENT_SECRET || '').trim();
  const preferredMode: 'sandbox' | 'live' =
    (context.env.PAYPAL_MODE || '').trim().toLowerCase() === 'live'
      ? 'live'
      : 'sandbox';
  const altMode: 'sandbox' | 'live' =
    preferredMode === 'live' ? 'sandbox' : 'live';
  const currencyCode = resolveCurrency(context.env.PAYPAL_CURRENCY);

  if (rawId && rawSecret) {
    const attempts: Array<{ id: string; secret: string; mode: 'sandbox' | 'live' }> = [
      { id: rawId, secret: rawSecret, mode: preferredMode },
      { id: rawId, secret: rawSecret, mode: altMode },
      { id: rawSecret, secret: rawId, mode: preferredMode },
      { id: rawSecret, secret: rawId, mode: altMode },
    ];
    for (const attempt of attempts) {
      if (await tryOAuth(attempt.id, attempt.secret, attempt.mode)) {
        return new Response(
          JSON.stringify({
            configured: true,
            clientId: attempt.id,
            mode: attempt.mode,
            currencyCode,
          }),
          {
            status: 200,
            headers: {
              'Content-Type': 'application/json',
              'Cache-Control': 'no-store',
            },
          },
        );
      }
    }
  }

  return new Response(
    JSON.stringify({
      configured: false,
      clientId: '',
      mode: preferredMode,
      currencyCode,
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    },
  );
};
