interface Env {
  PAYPAL_CLIENT_ID?: string;
  PAYPAL_CLIENT_SECRET?: string;
  PAYPAL_MODE?: string;
}

const PAYPAL_ORDER_ID_REGEX = /^[A-Z0-9_-]{8,40}$/i;

function getPayPalBaseUrl(mode?: string): string {
  return (mode || '').trim().toLowerCase() === 'live'
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com';
}

async function getAccessToken(env: Env): Promise<string> {
  const clientId = (env.PAYPAL_CLIENT_ID || '').trim();
  const clientSecret = (env.PAYPAL_CLIENT_SECRET || '').trim();
  if (!clientId || !clientSecret) {
    throw new Error('PayPal is not configured on the server yet.');
  }
  const baseUrl = getPayPalBaseUrl(env.PAYPAL_MODE);
  const auth = btoa(`${clientId}:${clientSecret}`);
  const res = await fetch(`${baseUrl}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  const data = (await res.json()) as { access_token?: string; error_description?: string };
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || 'Unable to authenticate with PayPal.');
  }
  return data.access_token;
}

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  try {
    const body = (await context.request.json()) as { paypalOrderId?: string };
    const paypalOrderId = String(body.paypalOrderId || '').trim();
    if (!PAYPAL_ORDER_ID_REGEX.test(paypalOrderId)) {
      return Response.json(
        { error: 'Valid PayPal Order ID is required.' },
        { status: 400 },
      );
    }

    const accessToken = await getAccessToken(context.env);
    const baseUrl = getPayPalBaseUrl(context.env.PAYPAL_MODE);

    const ppRes = await fetch(
      `${baseUrl}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}/capture`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      },
    );

    const ppData = (await ppRes.json()) as {
      id?: string;
      status?: string;
      message?: string;
      payer?: { email_address?: string };
      purchase_units?: Array<{
        reference_id?: string;
        custom_id?: string;
        payments?: {
          captures?: Array<{
            id?: string;
            status?: string;
            amount?: { value?: string; currency_code?: string };
          }>;
        };
      }>;
    };

    if (!ppRes.ok || ppData.status !== 'COMPLETED') {
      return Response.json(
        {
          error:
            ppData.message ||
            `PayPal payment was not completed (status: ${ppData.status || 'unknown'}).`,
        },
        { status: 402 },
      );
    }

    const unit = ppData.purchase_units?.[0];
    const capture = unit?.payments?.captures?.[0];
    const captureId = capture?.id || ppData.id || paypalOrderId;
    const capturedAmount = capture?.amount?.value || '';
    const capturedCurrency = capture?.amount?.currency_code || 'NZD';
    const orderNumber =
      unit?.custom_id ||
      unit?.reference_id ||
      `TDW-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const payerEmail = ppData.payer?.email_address || '';

    return Response.json({
      ok: true,
      status: 'COMPLETED',
      orderNumber,
      paypalOrderId,
      captureId,
      payerEmail,
      amount: capturedAmount,
      currencyCode: capturedCurrency,
      paidAt: new Date().toISOString(),
    });
  } catch (err) {
    return Response.json(
      {
        error:
          err instanceof Error ? err.message : 'Unable to capture PayPal payment.',
      },
      { status: 500 },
    );
  }
};
