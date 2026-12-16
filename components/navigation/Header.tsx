'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Heart, Menu, Search, ShieldCheck, ShoppingBag, User, X } from 'lucide-react';
import { useStore } from '@/components/shopping/StoreProvider';

const NAV_ITEMS = [
  { label: 'Collections', href: '/collections' },
  { label: 'All Jewelry', href: '/products' },
  { label: 'Bridal', href: '/products?tag=Bridal' },
  { label: 'New Arrivals', href: '/products?filter=new' },
  { label: 'Track Order', href: '/track' },
];

export function Header() {
  const { cartCount, wishlist, setCartOpen } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="container header-inner">
        <button
          className="icon-btn mobile-only"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <Link href="/" className="brand-wordmark" aria-label="SHIV JEWELRY Home">
          <span className="brand-wordmark-main">SHIV JEWELRY</span>
          <span className="brand-wordmark-sub">Fine Atelier • Est. India</span>
        </Link>

        <nav className="nav-links" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => (
            <Link key={item.href} href={item.href} className="nav-link">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="header-actions">
          <Link href="/products?focus=search" className="icon-btn" aria-label="Search jewelry">
            <Search size={18} />
          </Link>
          <Link href="/account" className="icon-btn" aria-label="Customer account">
            <User size={18} />
          </Link>
          <Link href="/account?tab=wishlist" className="icon-btn" aria-label="Wishlist">
            <Heart size={18} />
            {wishlist.length > 0 && <span className="badge-count">{wishlist.length}</span>}
          </Link>
          <button
            className="icon-btn"
            onClick={() => setCartOpen(true)}
            aria-label="Open shopping bag"
          >
            <ShoppingBag size={18} />
            {cartCount > 0 && <span className="badge-count">{cartCount}</span>}
          </button>
          <Link href="/admin" className="icon-btn" aria-label="Admin dashboard" title="Admin Atelier">
            <ShieldCheck size={18} />
          </Link>
        </div>
      </div>

      {mobileOpen && (
        <div
          style={{
            borderTop: '1px solid var(--gold-border)',
            background: '#090807',
            padding: '1.25rem 1.5rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
          }}
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="nav-link"
              onClick={() => setMobileOpen(false)}
              style={{ fontSize: '0.86rem' }}
            >
              {item.label}
            </Link>
          ))}
          <Link href="/admin" className="nav-link" onClick={() => setMobileOpen(false)}>
            Admin Atelier
          </Link>
        </div>
      )}
    </header>
  );
}
