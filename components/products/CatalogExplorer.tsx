'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Category, Product } from '@/types';
import { ProductCard } from './ProductCard';
import { getEffectivePrice } from '@/lib/utilities/format';
import { Search, SlidersHorizontal, X } from 'lucide-react';

interface CatalogExplorerProps {
  products: Product[];
  categories: Category[];
  initialCategory?: string;
  initialTag?: string;
  initialFilter?: string;
  focusSearch?: boolean;
  usingDemoData?: boolean;
}

export function CatalogExplorer({
  products,
  categories,
  initialCategory = 'all',
  initialTag = 'all',
  initialFilter = 'all',
  focusSearch = false,
  usingDemoData = false,
}: CatalogExplorerProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);

  const ceilingPrice = useMemo(() => {
    const highest = products.reduce((max, p) => {
      const price = getEffectivePrice(p.price_inr, p.discount_price_inr);
      return price > max ? price : max;
    }, 800000);
    return Math.ceil(highest / 50000) * 50000;
  }, [products]);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedTag, setSelectedTag] = useState(initialTag);
  const [quickFilter, setQuickFilter] = useState(initialFilter);
  const [maxPrice, setMaxPrice] = useState<number>(ceilingPrice);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>('featured');

  // Sync URL navigation changes when navigating between /products?... links
  useEffect(() => {
    const timer = setTimeout(() => {
      setSelectedCategory(initialCategory);
      setSelectedTag(initialTag);
      setQuickFilter(initialFilter);
      if (focusSearch) {
        searchInputRef.current?.focus();
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [initialCategory, initialTag, initialFilter, focusSearch]);

  const tags = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.collection_tag) set.add(p.collection_tag);
    });
    return Array.from(set);
  }, [products]);

  const filtered = useMemo(() => {
    return products
      .filter((p) => {
        if (selectedCategory !== 'all') {
          const catMatch =
            p.category?.slug === selectedCategory ||
            categories.find((c) => c.id === p.category_id)?.slug === selectedCategory;
          if (!catMatch) return false;
        }
        if (selectedTag !== 'all' && p.collection_tag?.toLowerCase() !== selectedTag.toLowerCase()) {
          return false;
        }
        if (quickFilter === 'new' && !p.is_new_arrival) return false;
        if (quickFilter === 'bestseller' && !p.is_best_seller) return false;
        if (quickFilter === 'bridal' && !p.is_bridal) return false;

        const price = getEffectivePrice(p.price_inr, p.discount_price_inr);
        if (price > maxPrice) return false;

        if (search.trim()) {
          const q = search.toLowerCase();
          const haystack = `${p.name} ${p.sku} ${p.short_description ?? ''} ${p.metal_type ?? ''} ${p.gemstones ?? ''} ${p.collection_tag ?? ''}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const pa = getEffectivePrice(a.price_inr, a.discount_price_inr);
        const pb = getEffectivePrice(b.price_inr, b.discount_price_inr);
        if (sortBy === 'price-asc') return pa - pb;
        if (sortBy === 'price-desc') return pb - pa;
        if (sortBy === 'rating') return b.rating_avg - a.rating_avg;
        return Number(b.is_featured) - Number(a.is_featured);
      });
  }, [products, categories, selectedCategory, selectedTag, quickFilter, maxPrice, search, sortBy]);

  const resetFilters = () => {
    setSearch('');
    setSelectedCategory('all');
    setSelectedTag('all');
    setQuickFilter('all');
    setMaxPrice(ceilingPrice);
    setSortBy('featured');
  };

  return (
    <div className="container section-pad">
      <div className="section-header" style={{ marginBottom: '2rem' }}>
        <span className="eyebrow">SHIV JEWELRY Vault</span>
        <h1 className="section-title">Fine Jewelry Catalogue</h1>
        <p className="section-subtitle">
          Browse BIS-hallmarked 22K gold, uncut polki, and certified solitaire creations.
          {usingDemoData && ' (Showing demonstration collection)'}
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div
        className="luxury-card"
        style={{
          padding: '1.25rem',
          marginBottom: '2.25rem',
          display: 'grid',
          gap: '1rem',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '0.85rem',
            alignItems: 'center',
          }}
        >
          <div style={{ position: 'relative' }}>
            <Search
              size={16}
              color="var(--gold)"
              style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search necklaces, polki, diamonds..."
              className="input-luxury"
              style={{ paddingLeft: '2.4rem' }}
              aria-label="Search products"
            />
          </div>

          <select
            className="select-luxury"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            className="select-luxury"
            value={selectedTag}
            onChange={(e) => setSelectedTag(e.target.value)}
            aria-label="Filter by collection"
          >
            <option value="all">All Collections</option>
            {tags.map((t) => (
              <option key={t} value={t}>
                {t} Collection
              </option>
            ))}
          </select>

          <select
            className="select-luxury"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Sort products"
          >
            <option value="featured">Sort: Atelier Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            paddingTop: '0.5rem',
            borderTop: '1px solid var(--gold-border)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            <SlidersHorizontal size={14} color="var(--gold)" />
            {[
              { id: 'all', label: 'All' },
              { id: 'new', label: 'New Arrivals' },
              { id: 'bestseller', label: 'Best Sellers' },
              { id: 'bridal', label: 'Bridal' },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setQuickFilter(pill.id)}
                className={quickFilter === pill.id ? 'btn btn-gold btn-sm' : 'btn btn-outline btn-sm'}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
            <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Max Price: <strong style={{ color: 'var(--champagne)' }}>₹{maxPrice.toLocaleString('en-IN')}</strong>
            </label>
            <input
              type="range"
              min={50000}
              max={ceilingPrice}
              step={25000}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              style={{ accentColor: '#d4af37' }}
            />
            <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
              <X size={13} /> Reset
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="luxury-card" style={{ padding: '4rem 2rem', textAlign: 'center' }}>
          <h2 className="font-serif" style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>
            No creations match your current filters
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            Try widening your price ceiling or clearing a category filter.
          </p>
          <button type="button" className="btn btn-gold" onClick={resetFilters}>
            Show All Creations
          </button>
        </div>
      ) : (
        <div className="grid-products">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
