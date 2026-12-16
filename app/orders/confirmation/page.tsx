import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';

export default async function OrderConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; payment?: string }>;
}) {
  const { order, payment } = await searchParams;

  return (
    <div className="container section-pad" style={{ maxWidth: 680 }}>
      <div className="luxury-card" style={{ padding: '3rem 2rem', textAlign: 'center', display: 'grid', gap: '1.1rem' }}>
        <CheckCircle2 size={44} color="var(--gold)" style={{ marginInline: 'auto' }} />
        <span className="eyebrow">Acquisition Confirmed</span>
        <h1 className="section-title" style={{ fontSize: '2.3rem' }}>
          Thank You for Choosing SHIV JEWELRY
        </h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Your payment has been verified on our server. Our atelier team is preparing your BIS hallmarking certificate and insured dispatch.
        </p>
        {order && (
          <div className="luxury-card" style={{ padding: '1rem', background: '#0b0a09' }}>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Order Number</div>
            <div style={{ fontSize: '1.25rem', color: 'var(--champagne)', fontWeight: 600 }}>{order}</div>
            {payment && <div style={{ fontSize: '0.76rem', color: 'var(--text-subtle)', marginTop: '0.25rem' }}>Payment Ref: {payment}</div>}
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
          <Link href="/track" className="btn btn-gold">
            Track Your Order
          </Link>
          <Link href="/products" className="btn btn-outline">
            Continue Exploring
          </Link>
        </div>
      </div>
    </div>
  );
}
