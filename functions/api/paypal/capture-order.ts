interface Env {
  PAYPAL_CLIENT_ID?: string;
  PAYPAL_CLIENT_SECRET?: string;
  PAYPAL_MODE?: string;
}

const PAYPAL_ORDER_ID_REGEX = /^[A-Z0-9_-]{8,40}$/i;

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
    const body = (await context.request.json()) as { paypalOrderId?: string };
    const paypalOrderId = String(body.paypalOrderId || '').trim();
    if (!PAYPAL_ORDER_ID_REGEX.test(paypalOrderId)) {
      return Response.json(
        { error: 'Valid PayPal Order ID is required.' },
        { status: 400 },
      );
    }

    const { token, baseUrl } = await resolveAuth(context.env);

    const ppRes = await fetch(
      `${baseUrl}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}/capture`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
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

    const unit = ppData.purchase_units?.[0];
    const capture = unit?.payments?.captures?.[0];
    if (
      !ppRes.ok ||
      ppData.status !== 'COMPLETED' ||
      capture?.status === 'DECLINED' ||
      capture?.status === 'FAILED'
    ) {
      return Response.json(
        {
          error:
            ppData.message ||
            `PayPal payment was not completed (status: ${capture?.status || ppData.status || 'unknown'}).`,
        },
        { status: 402 },
      );
    }

    const captureId = capture?.id || ppData.id || paypalOrderId;
    const capturedAmount = capture?.amount?.value || '';
    const capturedCurrency = capture?.amount?.currency_code || 'AUD';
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
