'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Minus, Plus, ShoppingBag, Trash2, ArrowRight } from 'lucide-react';
import { useStore } from '@/components/shopping/StoreProvider';
import { formatINR } from '@/lib/utilities/format';

export default function CartPage() {
  const { cart, cartSubtotal, updateQuantity, removeFromCart, showToast } = useStore();
  const [couponInput, setCouponInput] = useState('');
  const [discountInr, setDiscountInr] = useState(0);
  const [appliedCode, setAppliedCode] = useState<string | null>(null);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!appliedCode || cartSubtotal <= 0) return;
    let active = true;
    fetch('/api/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: appliedCode, subtotalInr: cartSubtotal }),
    })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (ok && data.valid) {
          setDiscountInr(data.discountInr);
          setCouponMsg(data.message);
        } else {
          setDiscountInr(0);
          setAppliedCode(null);
          setCouponMsg(data.message || null);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [appliedCode, cartSubtotal]);

  const applyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponInput, subtotalInr: cartSubtotal }),
      });
      const data = await res.json();
      setCouponMsg(data.message);
      if (res.ok && data.valid) {
        setDiscountInr(data.discountInr);
        setAppliedCode(couponInput.trim().toUpperCase());
        showToast(data.message);
      } else {
        setDiscountInr(0);
        setAppliedCode(null);
      }
    } catch {
      setCouponMsg('Unable to verify privilege code.');
    }
  };

  const effectiveDiscountInr = cartSubtotal > 0 ? discountInr : 0;
  const finalTotal = Math.max(0, cartSubtotal - effectiveDiscountInr);

  return (
    <div className="container section-pad">
      <div className="section-header">
        <span className="eyebrow">SHIV JEWELRY Vault Bag</span>
        <h1 className="section-title">Your Shopping Bag</h1>
      </div>

      {cart.length === 0 ? (
        <div className="luxury-card" style={{ padding: '4rem 2rem', textAlign: 'center' }}>
          <ShoppingBag size={36} color="var(--gold)" style={{ marginInline: 'auto', marginBottom: '1rem' }} />
          <h2 className="font-serif" style={{ fontSize: '1.8rem', marginBottom: '0.5rem' }}>
            Your bag is currently empty
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.75rem' }}>
            Explore our hallmarked gold, polki, and diamond creations.
          </p>
          <Link href="/products" className="btn btn-gold">
            Browse Fine Jewelry
          </Link>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '2.5rem',
            alignItems: 'start',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {cart.map((item) => (
              <div
                key={`${item.productId}-${item.variantId ?? 'base'}`}
                className="luxury-card"
                style={{
                  padding: '1.25rem',
                  display: 'grid',
                  gridTemplateColumns: '100px 1fr',
                  gap: '1.25rem',
                  alignItems: 'center',
                }}
              >
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  style={{ width: 100, height: 115, objectFit: 'cover', borderRadius: '6px', border: '1px solid var(--gold-border)' }}
                />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                    <Link href={`/products/${item.slug}`} className="font-serif" style={{ fontSize: '1.3rem' }}>
                      {item.name}
                    </Link>
                    <button
                      onClick={() => removeFromCart(item.productId, item.variantId)}
                      aria-label="Remove item"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  {item.variantName && (
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{item.variantName}</span>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', border: '1px solid var(--gold-border)', borderRadius: '4px' }}>
                      <button
                        style={{ padding: '0.35rem 0.65rem' }}
                        onClick={() => updateQuantity(item.productId, item.variantId, item.quantity - 1)}
                      >
                        <Minus size={13} />
                      </button>
                      <span style={{ paddingInline: '0.75rem' }}>{item.quantity}</span>
                      <button
                        style={{ padding: '0.35rem 0.65rem' }}
                        onClick={() => updateQuantity(item.productId, item.variantId, item.quantity + 1)}
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                    <span style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--champagne)' }}>
                      {formatINR(item.unitPriceInr * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="luxury-card" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <h2 className="font-serif" style={{ fontSize: '1.65rem' }}>Order Summary</h2>

            <form onSubmit={applyCoupon} style={{ display: 'flex', gap: '0.6rem' }}>
              <input
                type="text"
                placeholder="Privilege code (e.g. SHIV10)"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                className="input-luxury"
              />
              <button type="submit" className="btn btn-outline btn-sm">Apply</button>
            </form>
            {couponMsg && (
              <p style={{ fontSize: '0.8rem', color: appliedCode ? 'var(--success)' : 'var(--danger)' }}>
                {couponMsg}
              </p>
            )}

            <div style={{ display: 'grid', gap: '0.6rem', borderTop: '1px solid var(--gold-border)', paddingTop: '1rem', fontSize: '0.92rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Subtotal</span>
                <span>{formatINR(cartSubtotal)}</span>
              </div>
              {effectiveDiscountInr > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--success)' }}>
                  <span>Privilege ({appliedCode})</span>
                  <span>-{formatINR(effectiveDiscountInr)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Insured Delivery</span>
                <span style={{ color: 'var(--champagne)' }}>Complimentary</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--gold-border)', paddingTop: '0.75rem', fontSize: '1.18rem', fontWeight: 600 }}>
                <span>Total (Incl. GST)</span>
                <span style={{ color: 'var(--champagne)' }}>{formatINR(finalTotal)}</span>
              </div>
            </div>

            <Link
              href={appliedCode ? `/checkout?coupon=${appliedCode}` : '/checkout'}
              className="btn btn-gold"
              style={{ width: '100%' }}
            >
              Proceed to Secure Checkout <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
