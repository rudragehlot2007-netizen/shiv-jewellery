'use client';

import Link from 'next/link';
import { Eye, Heart, ShoppingBag, Star } from 'lucide-react';
import { Product } from '@/types';
import { formatINR, getDiscountPercent, getEffectivePrice } from '@/lib/utilities/format';
import { useStore } from '@/components/shopping/StoreProvider';

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, toggleWishlist, isWishlisted, setQuickViewProduct } = useStore();
  const primaryImage = product.images?.[0]?.image_url || '/images/gallery-1.jpg';
  const effectivePrice = getEffectivePrice(product.price_inr, product.discount_price_inr);
  const discountPct = getDiscountPercent(product.price_inr, product.discount_price_inr);
  const wishlisted = isWishlisted(product.id);

  return (
    <article className="luxury-card" data-animate="card">
      <div className="product-media">
        <div className="product-badges">
          {discountPct && <span className="pill-gold">{discountPct}% Privilege</span>}
          {product.is_new_arrival && <span className="pill-gold">New Arrival</span>}
          {product.is_bridal && <span className="pill-gold">Bridal</span>}
        </div>

        <div className="product-quick-actions">
          <button
            type="button"
            className={`action-circle ${wishlisted ? 'active' : ''}`}
            onClick={() => toggleWishlist(product.id)}
            aria-label={`Save ${product.name} to wishlist`}
          >
            <Heart size={15} fill={wishlisted ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            className="action-circle"
            onClick={() => setQuickViewProduct(product)}
            aria-label={`Quick view ${product.name}`}
          >
            <Eye size={15} />
          </button>
        </div>

        <Link href={`/products/${product.slug}`}>
          <img src={primaryImage} alt={product.name} loading="lazy" />
        </Link>
      </div>

      <div className="product-body">
        <div className="product-meta-row">
          <span>{product.collection_tag || product.category?.name || 'Fine Gold'}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
            <Star size={11} fill="var(--gold)" color="var(--gold)" />
            {product.rating_avg.toFixed(1)}
          </span>
        </div>

        <Link href={`/products/${product.slug}`} className="product-title">
          {product.name}
        </Link>

        <div className="product-price-row">
          <span className="price-current">{formatINR(effectivePrice)}</span>
          {product.discount_price_inr && (
            <span className="price-compare">{formatINR(product.price_inr)}</span>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.35rem', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.72rem', color: product.stock_quantity > 0 ? 'var(--success)' : 'var(--danger)' }}>
            {product.stock_quantity > 0 ? `In Stock (${product.stock_quantity})` : 'Made to Order'}
          </span>
          {product.stock_quantity > 0 ? (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() =>
                addToCart({
                  productId: product.id,
                  name: product.name,
                  slug: product.slug,
                  sku: product.sku,
                  unitPriceInr: effectivePrice,
                  quantity: 1,
                  imageUrl: primaryImage,
                  maxStock: product.stock_quantity,
                })
              }
            >
              <ShoppingBag size={13} /> Add
            </button>
          ) : (
            <Link href={`/products/${product.slug}`} className="btn btn-outline btn-sm">
              Enquire
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
