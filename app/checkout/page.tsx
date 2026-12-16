'use client';

import { Suspense, useEffect, useState } from 'react';
import Script from 'next/script';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, ShieldCheck, AlertCircle } from 'lucide-react';
import { useStore } from '@/components/shopping/StoreProvider';
import { formatINR } from '@/lib/utilities/format';
import { createClient } from '@/lib/supabase/client';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (resp: { error?: { description?: string } }) => void) => void;
    };
  }
}

interface SavedAddressRow {
  id: string;
  full_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  postal_code: string;
  is_default: boolean;
}

function CheckoutForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { cart, cartSubtotal, clearCart, showToast } = useStore();

  const [savedAddresses, setSavedAddresses] = useState<SavedAddressRow[]>([]);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [couponCode, setCouponCode] = useState(searchParams.get('coupon') || '');
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [discountInr, setDiscountInr] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const loadUserPrefill = async () => {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        setEmail((prev) => prev || user.email || '');
        setFullName((prev) => prev || user.user_metadata?.full_name || '');

        const { data: addrs } = await supabase
          .from('addresses')
          .select('*')
          .eq('user_id', user.id)
          .order('is_default', { ascending: false });

        if (addrs && addrs.length > 0) {
          setSavedAddresses(addrs as SavedAddressRow[]);
          const def = addrs[0] as SavedAddressRow;
          setFullName((prev) => prev || def.full_name);
          setPhone((prev) => prev || def.phone);
          setLine1((prev) => prev || def.line1);
          setLine2((prev) => prev || def.line2 || '');
          setCity((prev) => prev || def.city);
          setStateName((prev) => prev || def.state);
          setPostalCode((prev) => prev || def.postal_code);
        }
      } catch {
        // Guest checkout
      }
    };
    void loadUserPrefill();
  }, []);

  useEffect(() => {
    const codeToCheck = appliedCouponCode || searchParams.get('coupon');
    if (!codeToCheck || cartSubtotal <= 0) return;
    let active = true;
    fetch('/api/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: codeToCheck, subtotalInr: cartSubtotal }),
    })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (ok && data.valid) {
          setDiscountInr(data.discountInr);
          setAppliedCouponCode(codeToCheck.trim().toUpperCase());
        } else {
          setDiscountInr(0);
          setAppliedCouponCode(null);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [appliedCouponCode, cartSubtotal, searchParams]);

  const applySavedAddress = (addr: SavedAddressRow) => {
    setFullName(addr.full_name);
    setPhone(addr.phone);
    setLine1(addr.line1);
    setLine2(addr.line2 || '');
    setCity(addr.city);
    setStateName(addr.state);
    setPostalCode(addr.postal_code);
  };

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponCode, subtotalInr: cartSubtotal }),
      });
      const data = await res.json();
      if (res.ok && data.valid) {
        setDiscountInr(data.discountInr);
        setAppliedCouponCode(couponCode.trim().toUpperCase());
        showToast(data.message);
      } else {
        setDiscountInr(0);
        setAppliedCouponCode(null);
        showToast(data.message || 'Invalid code');
      }
    } catch {
      showToast('Unable to validate privilege code.');
    }
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      const res = await fetch('/api/payments/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart,
          couponCode: appliedCouponCode || couponCode.trim() || null,
          shippingAddress: {
            fullName,
            email,
            phone,
            line1,
            line2,
            city,
            state: stateName,
            postalCode,
            country: 'India',
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not start Razorpay checkout.');
        setLoading(false);
        return;
      }

      if (!window.Razorpay) {
        setErrorMsg('Razorpay SDK failed to load. Please refresh and try again.');
        setLoading(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: 'SHIV JEWELRY',
        description: `Order ${data.orderNumber}`,
        order_id: data.razorpayOrderId,
        prefill: { name: fullName, email, contact: phone },
        theme: { color: '#D4AF37' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await fetch('/api/payments/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                ...response,
                orderNumber: data.orderNumber,
              }),
            });
            const verifyData = await verifyRes.json();
            if (verifyRes.ok && verifyData.verified) {
              clearCart();
              router.push(`/orders/confirmation?order=${encodeURIComponent(data.orderNumber)}&payment=${encodeURIComponent(response.razorpay_payment_id)}`);
            } else {
              setErrorMsg(verifyData.error || 'Payment verification failed.');
            }
          } catch {
            setErrorMsg('Network error while verifying payment. Please contact concierge with your payment reference.');
          }
        },
      });

      rzp.on('payment.failed', (resp) => {
        const desc = resp.error?.description || 'Payment failed or was cancelled.';
        setErrorMsg(desc);
        fetch('/api/payments/razorpay/fail', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            razorpay_order_id: data.razorpayOrderId,
            reason: desc,
          }),
        }).catch(() => {});
      });

      rzp.open();
    } catch {
      setErrorMsg('Network error during checkout initialization.');
    } finally {
      setLoading(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="luxury-card" style={{ padding: '3.5rem 2rem', textAlign: 'center' }}>
        <h2 className="font-serif" style={{ fontSize: '1.75rem', marginBottom: '0.75rem' }}>
          Your Vault Bag is Empty
        </h2>
        <Link href="/products" className="btn btn-gold">
          Explore Fine Jewelry
        </Link>
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
        gap: '2.5rem',
        alignItems: 'start',
      }}
    >
      <form onSubmit={handlePay} className="luxury-card" style={{ padding: '2rem', display: 'grid', gap: '1rem' }}>
        <h2 className="font-serif" style={{ fontSize: '1.65rem' }}>Insured Delivery Details</h2>

        {savedAddresses.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {savedAddresses.map((addr) => (
              <button
                key={addr.id}
                type="button"
                onClick={() => applySavedAddress(addr)}
                className="btn btn-outline btn-sm"
              >
                Use: {addr.city} ({addr.postal_code})
              </button>
            ))}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
          <input required placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-luxury" />
          <input required type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} className="input-luxury" />
        </div>

        <input required placeholder="Mobile Number (+91)" value={phone} onChange={(e) => setPhone(e.target.value)} className="input-luxury" />
        <input required placeholder="Address Line 1 (House / Building / Street)" value={line1} onChange={(e) => setLine1(e.target.value)} className="input-luxury" />
        <input placeholder="Address Line 2 / Landmark (Optional)" value={line2} onChange={(e) => setLine2(e.target.value)} className="input-luxury" />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.85rem' }}>
          <input required placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} className="input-luxury" />
          <input required placeholder="State" value={stateName} onChange={(e) => setStateName(e.target.value)} className="input-luxury" />
          <input required placeholder="PIN Code" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} className="input-luxury" />
        </div>

        {errorMsg && (
          <div
            style={{
              padding: '0.9rem 1rem',
              borderRadius: '6px',
              border: '1px solid var(--danger)',
              background: 'rgba(217, 107, 107, 0.08)',
              color: '#f5b5b5',
              fontSize: '0.85rem',
              display: 'flex',
              gap: '0.6rem',
              alignItems: 'flex-start',
            }}
          >
            <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        <button type="submit" className="btn btn-gold" disabled={loading}>
          <Lock size={15} /> {loading ? 'Preparing Secure Gateway...' : `Pay ${formatINR(Math.max(0, cartSubtotal - discountInr))} via Razorpay`}
        </button>

        <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <ShieldCheck size={14} color="var(--gold)" /> UPI, Cards, NetBanking &amp; EMI verified server-side via Razorpay.
        </p>
      </form>

      <div className="luxury-card" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <h2 className="font-serif" style={{ fontSize: '1.5rem' }}>Order Summary</h2>
        {cart.map((item) => (
          <div key={`${item.productId}-${item.variantId ?? 'base'}`} style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', fontSize: '0.88rem' }}>
            <span>
              {item.name} × {item.quantity}
            </span>
            <span style={{ color: 'var(--champagne)' }}>{formatINR(item.unitPriceInr * item.quantity)}</span>
          </div>
        ))}

        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
          <input
            placeholder="Privilege Code"
            value={couponCode}
            onChange={(e) => {
              const next = e.target.value;
              setCouponCode(next);
              if (appliedCouponCode && next.trim().toUpperCase() !== appliedCouponCode) {
                setAppliedCouponCode(null);
                setDiscountInr(0);
              }
            }}
            className="input-luxury"
          />
          <button type="button" onClick={applyCoupon} className="btn btn-outline btn-sm">
            Apply
          </button>
        </div>

        <div style={{ borderTop: '1px solid var(--gold-border)', paddingTop: '1rem', display: 'grid', gap: '0.45rem', fontSize: '0.92rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--text-muted)' }}>Subtotal</span>
            <span>{formatINR(cartSubtotal)}</span>
          </div>
          {discountInr > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--success)' }}>
              <span>Privilege Discount</span>
              <span>-{formatINR(discountInr)}</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.15rem', fontWeight: 600, marginTop: '0.3rem' }}>
            <span>Payable Total</span>
            <span style={{ color: 'var(--champagne)' }}>{formatINR(Math.max(0, cartSubtotal - discountInr))}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <div className="container section-pad">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      <div className="section-header">
        <span className="eyebrow">SHIV JEWELRY Secure Checkout</span>
        <h1 className="section-title">Complete Your Acquisition</h1>
      </div>
      <Suspense fallback={<p style={{ color: 'var(--text-muted)' }}>Loading secure checkout...</p>}>
        <CheckoutForm />
      </Suspense>
    </div>
  );
}
