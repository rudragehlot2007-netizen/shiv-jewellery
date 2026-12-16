'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Product, Review } from '@/types';
import { buildWhatsAppUrl, formatINR, getEffectivePrice } from '@/lib/utilities/format';
import { useStore } from '@/components/shopping/StoreProvider';
import {
  Check,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  ZoomIn,
} from 'lucide-react';

interface ProductDetailClientProps {
  product: Product;
  initialReviews: Review[];
}

export function ProductDetailClient({ product, initialReviews }: ProductDetailClientProps) {
  const router = useRouter();
  const { addToCart, toggleWishlist, isWishlisted, showToast } = useStore();

  const images = product.images && product.images.length > 0
    ? [...product.images].sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.display_order - b.display_order)
    : [{ id: 'fallback', product_id: product.id, image_url: '/images/gallery-1.jpg', alt_text: product.name, display_order: 1, is_primary: true }];

  const [activeImage, setActiveImage] = useState(images[0].image_url);
  const [zoomed, setZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState('50% 50%');
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    product.variants?.[0]?.id ?? null
  );
  const [quantity, setQuantity] = useState(1);

  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [reviewerName, setReviewerName] = useState('');
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewNotice, setReviewNotice] = useState<string | null>(null);
  const [reviewAuthRequired, setReviewAuthRequired] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);

  const selectedVariant = product.variants?.find((v) => v.id === selectedVariantId) ?? null;
  const basePrice = getEffectivePrice(product.price_inr, product.discount_price_inr);
  const unitPrice = basePrice + (selectedVariant?.price_delta_inr || 0);
  const maxStock = selectedVariant?.stock_quantity ?? product.stock_quantity ?? 0;
  const isAvailable = maxStock > 0;
  const wishlisted = isWishlisted(product.id);

  const whatsappUrl = buildWhatsAppUrl(
    `Namaste SHIV JEWELRY, I am interested in "${product.name}" (SKU: ${product.sku}, ${formatINR(unitPrice)}). Could you share bespoke sizing or viewing details?`
  );

  const handleVariantChange = (variantId: string) => {
    setSelectedVariantId(variantId);
    const nextVariant = product.variants?.find((v) => v.id === variantId);
    const nextMax = nextVariant?.stock_quantity ?? product.stock_quantity ?? 1;
    setQuantity((q) => Math.max(1, Math.min(nextMax || 1, q)));
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!zoomed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin(`${x.toFixed(1)}% ${y.toFixed(1)}%`);
  };

  const handleAdd = (goCheckout = false) => {
    if (!isAvailable) {
      showToast('This edition is currently made-to-order. Contact concierge via WhatsApp.');
      return;
    }
    addToCart({
      productId: product.id,
      variantId: selectedVariant?.id ?? null,
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      variantName: selectedVariant?.variant_name ?? null,
      unitPriceInr: unitPrice,
      quantity,
      imageUrl: activeImage,
      maxStock,
    });
    if (goCheckout) {
      router.push('/checkout');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewerName.trim() || !reviewComment.trim()) return;
    setReviewNotice(null);
    setReviewAuthRequired(false);
    setSubmittingReview(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          reviewerName,
          rating,
          title: reviewTitle,
          comment: reviewComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReviewAuthRequired(res.status === 401);
        setReviewNotice(data.error || 'Please sign in to submit a review.');
        return;
      }
      setReviews((prev) => [data.review, ...prev]);
      setReviewerName('');
      setReviewTitle('');
      setReviewComment('');
      showToast('Thank you for sharing your review.');
    } catch {
      setReviewNotice('Unable to submit review right now.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '3rem',
          alignItems: 'start',
        }}
      >
        {/* Left: Gallery + Interactive Pan Zoom */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div
            onClick={() => setZoomed((z) => !z)}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setZoomOrigin('50% 50%')}
            style={{
              position: 'relative',
              aspectRatio: '4 / 4.5',
              borderRadius: '14px',
              overflow: 'hidden',
              border: '1px solid var(--gold-border-strong)',
              background: '#090807',
              cursor: zoomed ? 'zoom-out' : 'zoom-in',
            }}
          >
            <img
              src={activeImage}
              alt={product.name}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transformOrigin: zoomOrigin,
                transform: zoomed ? 'scale(1.85)' : 'scale(1)',
                transition: zoomed ? 'transform 0.12s ease-out' : 'transform 0.45s var(--transition-luxury)',
              }}
            />
            <span
              style={{
                position: 'absolute',
                bottom: '1rem',
                right: '1rem',
                background: 'rgba(7,6,6,0.82)',
                border: '1px solid var(--gold-border)',
                borderRadius: '999px',
                padding: '0.4rem 0.85rem',
                fontSize: '0.72rem',
                color: 'var(--champagne)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                pointerEvents: 'none',
              }}
            >
              <ZoomIn size={13} /> {zoomed ? 'Move to Inspect • Click to Reset' : 'Click to Zoom'}
            </span>
          </div>

          {images.length > 1 && (
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              {images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => {
                    setActiveImage(img.image_url);
                    setZoomed(false);
                  }}
                  style={{
                    width: 82,
                    height: 92,
                    borderRadius: '8px',
                    overflow: 'hidden',
                    border: activeImage === img.image_url ? '2px solid var(--gold)' : '1px solid var(--gold-border)',
                  }}
                >
                  <img src={img.image_url} alt={img.alt_text || product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Info, Variants & Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="eyebrow">{product.collection_tag || 'SHIV ATELIER'} • SKU {product.sku}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.82rem', color: 'var(--champagne)' }}>
              <Star size={14} fill="var(--gold)" color="var(--gold)" />
              {product.rating_avg.toFixed(1)} ({reviews.length || product.review_count})
            </span>
          </div>

          <h1 className="section-title" style={{ fontSize: 'clamp(2rem, 3.6vw, 2.9rem)' }}>
            {product.name}
          </h1>

          <div className="product-price-row">
            <span className="price-current" style={{ fontSize: '1.75rem' }}>
              {formatINR(unitPrice)}
            </span>
            {product.discount_price_inr && (
              <span className="price-compare" style={{ fontSize: '1.05rem' }}>
                {formatINR(product.price_inr + (selectedVariant?.price_delta_inr || 0))}
              </span>
            )}
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>(Incl. GST)</span>
          </div>

          <p style={{ color: 'var(--text-muted)', fontSize: '0.96rem', lineHeight: 1.7 }}>
            {product.description || product.short_description}
          </p>

          {/* Variants */}
          {product.variants && product.variants.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              <span style={{ fontSize: '0.76rem', letterSpacing: '0.16em', textTransform: 'uppercase', color: 'var(--gold)' }}>
                Select Edition / Size
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => handleVariantChange(v.id)}
                    className={selectedVariantId === v.id ? 'btn btn-gold btn-sm' : 'btn btn-outline btn-sm'}
                  >
                    {v.variant_name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity & Actions */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', alignItems: 'center', marginTop: '0.5rem' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                border: '1px solid var(--gold-border-strong)',
                borderRadius: '4px',
                height: 46,
              }}
            >
              <button
                type="button"
                style={{ padding: '0 0.85rem', height: '100%' }}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                disabled={!isAvailable}
              >
                <Minus size={14} />
              </button>
              <span style={{ paddingInline: '0.75rem', fontWeight: 600 }}>{quantity}</span>
              <button
                type="button"
                style={{ padding: '0 0.85rem', height: '100%' }}
                onClick={() => setQuantity((q) => Math.min(maxStock || 1, q + 1))}
                aria-label="Increase quantity"
                disabled={!isAvailable}
              >
                <Plus size={14} />
              </button>
            </div>

            <button
              type="button"
              className="btn btn-gold"
              style={{ flex: 1 }}
              onClick={() => handleAdd(false)}
              disabled={!isAvailable}
            >
              <ShoppingBag size={16} /> {isAvailable ? 'Add to Vault Bag' : 'Made to Order'}
            </button>

            <button
              type="button"
              className="btn btn-outline"
              onClick={() => handleAdd(true)}
              disabled={!isAvailable}
            >
              Buy Now
            </button>

            <button
              type="button"
              className="btn btn-outline"
              onClick={() => toggleWishlist(product.id)}
              aria-label="Toggle wishlist"
            >
              <Heart size={16} fill={wishlisted ? 'var(--gold)' : 'none'} color="var(--gold)" />
            </button>
          </div>

          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline btn-sm"
              style={{ width: 'fit-content' }}
            >
              <MessageCircle size={15} /> Enquire About This Piece on WhatsApp
            </a>
          )}

          {/* Specifications */}
          <div
            className="luxury-card"
            style={{
              padding: '1.25rem',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.85rem',
              fontSize: '0.85rem',
            }}
          >
            <div>
              <span style={{ color: 'var(--text-subtle)', display: 'block', fontSize: '0.72rem', textTransform: 'uppercase' }}>Metal</span>
              <strong>{product.metal_type || '22K Hallmarked Gold'}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-subtle)', display: 'block', fontSize: '0.72rem', textTransform: 'uppercase' }}>Purity &amp; Cert</span>
              <strong>{product.purity || 'BIS 916'}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-subtle)', display: 'block', fontSize: '0.72rem', textTransform: 'uppercase' }}>Gross Weight</span>
              <strong>{product.weight_grams ? `${product.weight_grams} g` : 'Bespoke'}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-subtle)', display: 'block', fontSize: '0.72rem', textTransform: 'uppercase' }}>Gemstones</span>
              <strong>{product.gemstones || 'VVS-EF Diamonds'}</strong>
            </div>
          </div>

          {/* Delivery & Assurance */}
          <div style={{ display: 'grid', gap: '0.55rem', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <Truck size={15} color="var(--gold)" /> Complimentary insured armored delivery across India (3–7 business days).
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <ShieldCheck size={15} color="var(--gold)" /> Delivered with BIS HUID certificate &amp; independent gemological dossier.
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <Check size={15} color="var(--gold)" /> 15-day exchange &amp; lifetime buyback assurance.
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <div style={{ marginTop: '5rem', paddingTop: '3.5rem', borderTop: '1px solid var(--gold-border)' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '3rem',
          }}
        >
          <div>
            <span className="eyebrow">Patron Reviews</span>
            <h2 className="section-title" style={{ fontSize: '2.1rem', marginTop: '0.4rem', marginBottom: '1.5rem' }}>
              Verified Impressions
            </h2>

            {reviews.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>
                Be the first patron to review {product.name}.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {reviews.map((r) => (
                  <div key={r.id} className="luxury-card" style={{ padding: '1.25rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                      <strong style={{ color: 'var(--champagne)' }}>{r.reviewer_name}</strong>
                      <div style={{ display: 'flex', gap: '0.2rem' }}>
                        {Array.from({ length: r.rating }).map((_, idx) => (
                          <Star key={idx} size={12} fill="var(--gold)" color="var(--gold)" />
                        ))}
                      </div>
                    </div>
                    {r.title && <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>{r.title}</div>}
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>{r.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={handleReviewSubmit} className="luxury-card" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <h3 className="font-serif" style={{ fontSize: '1.55rem' }}>Share Your Experience</h3>
            <input
              type="text"
              required
              placeholder="Your Name"
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              className="input-luxury"
            />
            <select
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="select-luxury"
              aria-label="Rating"
            >
              <option value={5}>5 Stars — Extraordinary</option>
              <option value={4}>4 Stars — Refined</option>
              <option value={3}>3 Stars — Good</option>
              <option value={2}>2 Stars — Fair</option>
              <option value={1}>1 Star — Needs Care</option>
            </select>
            <input
              type="text"
              placeholder="Headline (Optional)"
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              className="input-luxury"
            />
            <textarea
              required
              rows={3}
              placeholder="Describe the craftsmanship, fit, and finish..."
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              className="textarea-luxury"
            />
            {reviewNotice && (
              <p style={{ fontSize: '0.82rem', color: 'var(--danger)' }}>
                {reviewNotice}
                {reviewAuthRequired && (
                  <>
                    {' '}
                    <Link href={`/login?next=/products/${product.slug}`} style={{ color: 'var(--champagne)', textDecoration: 'underline' }}>
                      Sign in here
                    </Link>
                  </>
                )}
              </p>
            )}
            <button type="submit" className="btn btn-gold" disabled={submittingReview}>
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
