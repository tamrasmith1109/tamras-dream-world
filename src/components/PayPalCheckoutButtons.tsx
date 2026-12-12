import React, { useEffect, useRef, useState } from 'react';
import { Loader2, ShieldCheck } from 'lucide-react';
import { createPayPalOrder, capturePayPalOrder } from '../utils/storeApi';
import type { CartItem } from '../types';

declare global {
  interface Window {
    paypal?: {
      Buttons?: (config: {
        style?: Record<string, string | number | boolean>;
        onClick?: (
          data: unknown,
          actions: { resolve: () => Promise<void>; reject: () => Promise<void> },
        ) => Promise<void> | void;
        createOrder: () => Promise<string>;
        onApprove: (data: { orderID?: string }) => Promise<void>;
        onCancel?: () => void;
        onError?: (err: unknown) => void;
      }) => {
        isEligible?: () => boolean;
        render: (container: HTMLElement) => Promise<void>;
        close?: () => Promise<void>;
      };
    };
  }
}

export interface PayPalCapturedResult {
  orderNumber: string;
  paypalOrderId: string;
  captureId: string;
  payerEmail: string;
  amount: string;
  currencyCode: string;
  paidAt: string;
}

interface PayPalCheckoutButtonsProps {
  clientId: string;
  currencyCode: string;
  mode: 'sandbox' | 'live';
  cart: CartItem[];
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  orderNotes: string;
  onValidateBeforePay: () => boolean;
  onError: (msg: string) => void;
  onPaymentCaptured: (result: PayPalCapturedResult) => Promise<void>;
}

const SDK_SCRIPT_ID = 'tdw-paypal-js-sdk';

function loadPayPalSdkScript(clientId: string, currencyCode: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const expectedKey = `${clientId}:${currencyCode}`;
    const existing = document.getElementById(SDK_SCRIPT_ID) as HTMLScriptElement | null;

    if (existing) {
      if (existing.dataset.sdkKey === expectedKey && window.paypal?.Buttons) {
        resolve();
        return;
      }
      if (existing.dataset.sdkKey === expectedKey && existing.dataset.loading === '1') {
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener(
          'error',
          () => reject(new Error('Failed to load PayPal Checkout SDK.')),
          { once: true },
        );
        return;
      }
      existing.remove();
      delete window.paypal;
    }

    const script = document.createElement('script');
    script.id = SDK_SCRIPT_ID;
    script.dataset.sdkKey = expectedKey;
    script.dataset.loading = '1';
    script.async = true;
    const params = new URLSearchParams({
      'client-id': clientId,
      currency: currencyCode,
      intent: 'capture',
      components: 'buttons',
      'enable-funding': 'card,venmo',
    });
    script.src = `https://www.paypal.com/sdk/js?${params.toString()}`;
    script.onload = () => {
      script.dataset.loading = '0';
      if (window.paypal?.Buttons) {
        resolve();
      } else {
        reject(new Error('PayPal Buttons did not initialize.'));
      }
    };
    script.onerror = () => {
      script.dataset.loading = '0';
      reject(new Error('Unable to load PayPal SDK. Please check your connection.'));
    };
    document.head.appendChild(script);
  });
}

export const PayPalCheckoutButtons: React.FC<PayPalCheckoutButtonsProps> = ({
  clientId,
  currencyCode,
  mode,
  cart,
  customerName,
  customerEmail,
  customerPhone,
  deliveryAddress,
  orderNotes,
  onValidateBeforePay,
  onError,
  onPaymentCaptured,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [sdkReady, setSdkReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [loadError, setLoadError] = useState('');

  // Keep latest form/cart values accessible inside PayPal SDK callbacks without remounting buttons
  const latestRef = useRef({
    cart,
    customerName,
    customerEmail,
    customerPhone,
    deliveryAddress,
    orderNotes,
    currencyCode,
    onValidateBeforePay,
    onError,
    onPaymentCaptured,
  });
  latestRef.current = {
    cart,
    customerName,
    customerEmail,
    customerPhone,
    deliveryAddress,
    orderNotes,
    currencyCode,
    onValidateBeforePay,
    onError,
    onPaymentCaptured,
  };

  useEffect(() => {
    let cancelled = false;
    let buttonsInstance: { close?: () => Promise<void> } | null = null;
    setSdkReady(false);
    setLoadError('');

    loadPayPalSdkScript(clientId, currencyCode)
      .then(async () => {
        if (cancelled || !containerRef.current || !window.paypal?.Buttons) return;
        containerRef.current.replaceChildren();

        const instance = window.paypal.Buttons({
          style: {
            layout: 'vertical',
            color: 'gold',
            shape: 'pill',
            label: 'paypal',
            height: 46,
            tagline: false,
          },
          onClick: (_data, actions) => {
            const ok = latestRef.current.onValidateBeforePay();
            return ok ? actions.resolve() : actions.reject();
          },
          createOrder: async () => {
            const cur = latestRef.current;
            cur.onError('');
            const res = await createPayPalOrder({
              customerName: cur.customerName.trim(),
              customerEmail: cur.customerEmail.trim(),
              customerPhone: cur.customerPhone.trim(),
              deliveryAddress: cur.deliveryAddress.trim(),
              notes: cur.orderNotes.trim(),
              currencyCode: cur.currencyCode,
              items: cur.cart.map((item) => ({
                productId: item.productId,
                name: item.name,
                category: item.category,
                colours: item.colours,
                size: item.size,
                price: item.price,
                quantity: item.quantity,
                isCustom: item.isCustom,
              })),
            });
            if (!res.ok || !res.paypalOrderId) {
              const errMsg =
                res.error || 'Could not start PayPal checkout. Please try again.';
              cur.onError(errMsg);
              throw new Error(errMsg);
            }
            return res.paypalOrderId;
          },
          onApprove: async (data) => {
            const cur = latestRef.current;
            const orderId = data.orderID || '';
            if (!orderId) {
              cur.onError('PayPal did not return a valid order reference.');
              return;
            }
            setCapturing(true);
            cur.onError('');
            try {
              const cap = await capturePayPalOrder({
                paypalOrderId: orderId,
                customerName: cur.customerName.trim(),
                customerEmail: cur.customerEmail.trim(),
                customerPhone: cur.customerPhone.trim(),
                deliveryAddress: cur.deliveryAddress.trim(),
                notes: cur.orderNotes.trim(),
              });
              if (!cap.ok || !cap.captureId) {
                cur.onError(
                  cap.error || 'Payment capture could not be verified. Please retry.',
                );
                setCapturing(false);
                return;
              }
              await cur.onPaymentCaptured({
                orderNumber: cap.orderNumber,
                paypalOrderId: orderId,
                captureId: cap.captureId,
                payerEmail: cap.payerEmail,
                amount: cap.amount,
                currencyCode: cap.currencyCode,
                paidAt: cap.paidAt,
              });
            } catch (err) {
              cur.onError(
                err instanceof Error
                  ? err.message
                  : 'Unexpected error while confirming PayPal payment.',
              );
            } finally {
              setCapturing(false);
            }
          },
          onCancel: () => {
            latestRef.current.onError(
              'PayPal window was closed before completing payment. Your cart is still saved.',
            );
          },
          onError: () => {
            latestRef.current.onError(
              'PayPal encountered an error. Please check your details and try again.',
            );
          },
        });

        buttonsInstance = instance;
        if (instance.isEligible && !instance.isEligible()) {
          setLoadError('PayPal buttons are not available in this browser.');
          return;
        }
        await instance.render(containerRef.current);
        if (!cancelled) setSdkReady(true);
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : 'Unable to load PayPal buttons.',
          );
        }
      });

    return () => {
      cancelled = true;
      if (buttonsInstance?.close) {
        buttonsInstance.close().catch(() => undefined);
      }
    };
  }, [clientId, currencyCode]);

  return (
    <div className="space-y-2.5">
      {capturing && (
        <div className="rounded-2xl bg-[#00FF9D]/15 border border-[#00FF9D] p-3.5 flex items-center justify-center gap-2.5 text-xs sm:text-sm font-display font-bold text-[#7CF2C0]">
          <Loader2 className="w-4 h-4 animate-spin text-[#00FF9D]" />
          Confirming your PayPal payment automatically...
        </div>
      )}

      {loadError ? (
        <div className="rounded-2xl bg-[#FF2E9A]/15 border border-[#FF2E9A]/70 p-3.5 text-xs text-white text-center">
          {loadError}
        </div>
      ) : (
        <div className="rounded-2xl bg-white p-3.5 shadow-[0_0_25px_rgba(0,212,255,0.22)] border border-white/80">
          {!sdkReady && (
            <div className="py-4 flex items-center justify-center gap-2 text-xs font-semibold text-slate-600">
              <Loader2 className="w-4 h-4 animate-spin text-[#003087]" />
              Loading secure PayPal buttons...
            </div>
          )}
          <div ref={containerRef} />
        </div>
      )}

      <div className="flex items-center justify-between gap-2 text-[11px] text-[#E9D5FF]/75 px-1">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[#00FF9D] shrink-0" />
          Encrypted PayPal Buyer Protection • Instant Receipt
        </span>
        {mode === 'sandbox' && (
          <span className="px-2 py-0.5 rounded-full bg-[#FFD166]/20 border border-[#FFD166]/60 text-[#FFD166] font-display font-bold uppercase text-[10px]">
            Sandbox
          </span>
        )}
      </div>
    </div>
  );
};
