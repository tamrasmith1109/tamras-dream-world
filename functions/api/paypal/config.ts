interface Env {
  PAYPAL_CLIENT_ID?: string;
  PAYPAL_CLIENT_SECRET?: string;
  PAYPAL_MODE?: string;
  PAYPAL_CURRENCY?: string;
}

const ALLOWED_CURRENCIES = new Set(['NZD', 'AUD', 'USD', 'GBP', 'EUR', 'CAD']);

function resolveCurrency(raw?: string): string {
  const code = (raw || '').trim().toUpperCase();
  return ALLOWED_CURRENCIES.has(code) ? code : 'NZD';
}

export const onRequestGet = async (context: { env: Env }) => {
  const clientId = (context.env.PAYPAL_CLIENT_ID || '').trim();
  const clientSecret = (context.env.PAYPAL_CLIENT_SECRET || '').trim();
  const mode =
    (context.env.PAYPAL_MODE || '').trim().toLowerCase() === 'live'
      ? 'live'
      : 'sandbox';
  const configured = Boolean(clientId && clientSecret);
  const currencyCode = resolveCurrency(context.env.PAYPAL_CURRENCY);

  return new Response(
    JSON.stringify({
      configured,
      clientId: configured ? clientId : '',
      mode,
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
