import Link from 'next/link';
import { buildWhatsAppUrl } from '@/lib/utilities/format';
import { MessageCircle, ShieldCheck, Sparkles, Truck } from 'lucide-react';

export function Footer() {
  const whatsappUrl = buildWhatsAppUrl(
    'Namaste SHIV JEWELRY Concierge, I would like to book a private viewing or enquire about a creation.'
  );

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="brand-wordmark">
              <span className="brand-wordmark-main">SHIV JEWELRY</span>
              <span className="brand-wordmark-sub">Timeless Heritage • India</span>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', maxWidth: 340 }}>
              Bespoke 22K BIS-hallmarked gold, uncut polki, and IGI-certified diamond creations sculpted for generations.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', fontSize: '0.78rem', color: 'var(--champagne)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <ShieldCheck size={14} /> BIS 916
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <Sparkles size={14} /> IGI Certified
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <Truck size={14} /> Insured Delivery
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <span className="eyebrow" style={{ marginBottom: '0.3rem' }}>Collections</span>
            <Link href="/products?category=necklaces" className="nav-link">Necklaces</Link>
            <Link href="/products?category=bridal-jewelry" className="nav-link">Bridal Jewelry</Link>
            <Link href="/products?category=earrings" className="nav-link">Earrings</Link>
            <Link href="/products?category=rings" className="nav-link">Rings</Link>
            <Link href="/products?category=bangles" className="nav-link">Bangles &amp; Bracelets</Link>
            <Link href="/products?category=pendants" className="nav-link">Pendants</Link>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <span className="eyebrow" style={{ marginBottom: '0.3rem' }}>Client Care</span>
            <Link href="/track" className="nav-link">Track Your Order</Link>
            <Link href="/account" className="nav-link">My Vault Account</Link>
            <Link href="/cart" className="nav-link">Shopping Bag</Link>
            <Link href="/collections" className="nav-link">Curated Suites</Link>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <span className="eyebrow" style={{ marginBottom: '0.3rem' }}>Private Concierge</span>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
              Atelier Hours: Mon – Sat, 10:30 AM – 8:00 PM IST
            </p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
              concierge@shivjewelry.in
            </p>
            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline btn-sm"
                style={{ width: 'fit-content' }}
              >
                <MessageCircle size={15} /> WhatsApp Concierge
              </a>
            ) : (
              <span style={{ fontSize: '0.76rem', color: 'var(--text-subtle)' }}>
                Configure NEXT_PUBLIC_WHATSAPP_NUMBER to enable direct WhatsApp concierge.
              </span>
            )}
          </div>
        </div>

        <div
          style={{
            marginTop: '3.5rem',
            paddingTop: '1.5rem',
            borderTop: '1px solid var(--gold-border)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: '1rem',
            fontSize: '0.76rem',
            color: 'var(--text-subtle)',
          }}
        >
          <span>© 2026 SHIV JEWELRY. All rights reserved.</span>
          <span>Crafted in India • Prices in INR (₹)</span>
        </div>
      </div>
    </footer>
  );
}
