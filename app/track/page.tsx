'use client';

import { useEffect, useState } from 'react';
import { Search, Truck, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { OrderRecord } from '@/types';
import { formatINR } from '@/lib/utilities/format';

const STAGES: OrderRecord['order_status'][] = ['pending', 'confirmed', 'crafted', 'shipped', 'delivered'];

function OrderStatusCard({ order }: { order: OrderRecord }) {
  const currentStageIdx = STAGES.indexOf(order.order_status);

  return (
    <div className="luxury-card" style={{ padding: '2rem', display: 'grid', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div>
          <span className="eyebrow">Order {order.order_number}</span>
          <h2 className="font-serif" style={{ fontSize: '1.6rem' }}>{order.customer_name}</h2>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>
            Placed {new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
          </span>
        </div>
        <span style={{ color: 'var(--champagne)', fontSize: '1.2rem', fontWeight: 600 }}>
          {formatINR(Number(order.total_inr))}
        </span>
      </div>

      {/* Stage Timeline */}
      {order.order_status !== 'cancelled' && (
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${STAGES.length}, 1fr)`, gap: '0.4rem' }}>
          {STAGES.map((stage, idx) => {
            const reached = idx <= currentStageIdx;
            return (
              <div key={stage} style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <div
                  style={{
                    height: 3,
                    borderRadius: 2,
                    background: reached ? 'var(--gold)' : 'rgba(212, 175, 55, 0.16)',
                  }}
                />
                <span
                  style={{
                    fontSize: '0.68rem',
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    color: reached ? 'var(--champagne)' : 'var(--text-subtle)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                  }}
                >
                  {reached && <CheckCircle2 size={10} />}
                  {stage}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem', borderBlock: '1px solid var(--gold-border)', paddingBlock: '1rem', fontSize: '0.85rem' }}>
        <div>
          <span style={{ color: 'var(--text-subtle)', display: 'block' }}>Order Status</span>
          <strong style={{ color: 'var(--champagne)', textTransform: 'uppercase' }}>{order.order_status}</strong>
        </div>
        <div>
          <span style={{ color: 'var(--text-subtle)', display: 'block' }}>Payment</span>
          <strong style={{ textTransform: 'uppercase' }}>{order.payment_status}</strong>
        </div>
        <div>
          <span style={{ color: 'var(--text-subtle)', display: 'block' }}>Courier / AWB</span>
          <strong>{order.tracking_number ? `${order.shipping_carrier || 'Insured'} • ${order.tracking_number}` : 'Preparing Dispatch'}</strong>
        </div>
      </div>

      {order.order_items && order.order_items.length > 0 && (
        <div style={{ display: 'grid', gap: '0.4rem', fontSize: '0.85rem' }}>
          {order.order_items.map((item) => (
            <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
              <span>{item.product_name} × {item.quantity}</span>
              <span>{formatINR(Number(item.total_price_inr))}</span>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
        <Truck size={15} color="var(--gold)" />
        <span>Armored transit insured up to 100% of invoice value.</span>
        <ShieldCheck size={15} color="var(--gold)" />
      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState('');
  const [email, setEmail] = useState('');
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [myOrders, setMyOrders] = useState<OrderRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/orders/track')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.orders)) setMyOrders(d.orders);
      })
      .catch(() => {});
  }, []);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOrder(null);
    setLoading(true);
    try {
      const res = await fetch('/api/orders/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNumber, email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Order not found');
      setOrder(data.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to locate order.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container section-pad" style={{ maxWidth: 800 }}>
      <div className="section-header centered">
        <span className="eyebrow">Insured Dispatch Tracking</span>
        <h1 className="section-title">Track Your SHIV JEWELRY Order</h1>
        <p className="section-subtitle">
          Enter your order number and email address to inspect crafting, hallmarking, and armored courier status.
        </p>
      </div>

      <form onSubmit={handleTrack} className="luxury-card" style={{ padding: '2rem', display: 'grid', gap: '1rem', marginBottom: '2rem' }}>
        <input
          required
          placeholder="Order ID (e.g. SJ-123456-789)"
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          className="input-luxury"
        />
        <input
          required
          type="email"
          placeholder="Email used at checkout"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="input-luxury"
        />
        <button type="submit" className="btn btn-gold" disabled={loading}>
          <Search size={15} /> {loading ? 'Locating...' : 'Track Order'}
        </button>
        {error && <p style={{ color: 'var(--danger)', fontSize: '0.86rem' }}>{error}</p>}
      </form>

      {order && <div style={{ marginBottom: '2.5rem' }}><OrderStatusCard order={order} /></div>}

      {myOrders.length > 0 && (
        <div style={{ display: 'grid', gap: '1.25rem' }}>
          <span className="eyebrow">Your Vault Orders</span>
          {myOrders.map((o) => (
            <OrderStatusCard key={o.id} order={o} />
          ))}
        </div>
      )}
    </div>
  );
}
