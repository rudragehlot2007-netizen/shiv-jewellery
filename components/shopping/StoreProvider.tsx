'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CartItem, Product } from '@/types';
import { formatINR, getEffectivePrice } from '@/lib/utilities/format';
import { createClient } from '@/lib/supabase/client';
import { X, ShoppingBag, Trash2, Plus, Minus, Heart } from 'lucide-react';
import Link from 'next/link';

interface StoreContextValue {
  cart: CartItem[];
  wishlist: string[];
  isCartOpen: boolean;
  quickViewProduct: Product | null;
  toastMessage: string | null;
  cartCount: number;
  cartSubtotal: number;
  setCartOpen: (open: boolean) => void;
  setQuickViewProduct: (product: Product | null) => void;
  addToCart: (item: CartItem) => void;
  removeFromCart: (productId: string, variantId?: string | null) => void;
  updateQuantity: (productId: string, variantId: string | null | undefined, quantity: number) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  showToast: (msg: string) => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const CART_KEY = 'shiv_jewelry_cart_v1';
const WISHLIST_KEY = 'shiv_jewelry_wishlist_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [isCartOpen, setCartOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const hydratedRef = useRef(false);
  const wishlistRef = useRef<string[]>([]);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    wishlistRef.current = wishlist;
  }, [wishlist]);

  useEffect(() => {
    let active = true;

    const hydrateStore = async () => {
      let localCart: CartItem[] = [];
      let localWishlist: string[] = [];

      try {
        const savedCart = localStorage.getItem(CART_KEY);
        const savedWishlist = localStorage.getItem(WISHLIST_KEY);
        if (savedCart) localCart = JSON.parse(savedCart);
        if (savedWishlist) localWishlist = JSON.parse(savedWishlist);
      } catch {
        // Ignore storage errors
      }

      try {
        const [cartRes, wishRes] = await Promise.all([
          fetch('/api/store/cart'),
          fetch('/api/store/wishlist'),
        ]);
        const cartData = cartRes.ok ? await cartRes.json() : { items: null };
        const wishData = wishRes.ok ? await wishRes.json() : { productIds: null };

        if (Array.isArray(cartData.items)) {
          // Merge local guest items into authenticated Supabase cart if needed
          const merged = [...cartData.items] as CartItem[];
          for (const guestItem of localCart) {
            const exists = merged.some(
              (m) => m.productId === guestItem.productId && (m.variantId ?? null) === (guestItem.variantId ?? null)
            );
            if (!exists) merged.push(guestItem);
          }
          localCart = merged;
        }

        if (Array.isArray(wishData.productIds)) {
          const remoteSet = new Set<string>(wishData.productIds);
          const guestOnly = localWishlist.filter((id) => !remoteSet.has(id));
          localWishlist = Array.from(new Set([...wishData.productIds, ...localWishlist]));
          for (const id of guestOnly) {
            fetch('/api/store/wishlist', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ productId: id, action: 'add' }),
            }).catch(() => {});
          }
        }
      } catch {
        // Offline or guest fallback
      }

      if (!active) return;
      hydratedRef.current = true;
      setCart(localCart);
      setWishlist(localWishlist);
    };

    void hydrateStore();

    let unsubscribe: (() => void) | undefined;
    try {
      const supabase = createClient();
      const { data } = supabase.auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_OUT') {
          try {
            localStorage.removeItem(CART_KEY);
            localStorage.removeItem(WISHLIST_KEY);
          } catch {
            // Ignore storage errors
          }
          setCart([]);
          setWishlist([]);
        } else if (event === 'SIGNED_IN') {
          void hydrateStore();
        }
      });
      unsubscribe = () => data.subscription.unsubscribe();
    } catch {
      // Supabase client not configured
    }

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage errors
    }
    const timer = setTimeout(() => {
      fetch('/api/store/cart', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: cart }),
      }).catch(() => {});
    }, 350);
    return () => clearTimeout(timer);
  }, [cart]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // Ignore storage errors
    }
  }, [wishlist]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  const addToCart = useCallback(
    (incoming: CartItem) => {
      setCart((prev) => {
        const idx = prev.findIndex(
          (i) => i.productId === incoming.productId && (i.variantId ?? null) === (incoming.variantId ?? null)
        );
        if (idx >= 0) {
          const next = [...prev];
          const cap = Math.max(1, next[idx].maxStock || 5);
          next[idx] = {
            ...next[idx],
            quantity: Math.min(cap, next[idx].quantity + incoming.quantity),
          };
          return next;
        }
        return [...prev, incoming];
      });
      setCartOpen(true);
      showToast(`Added ${incoming.name} to your vault bag`);
    },
    [showToast]
  );

  const removeFromCart = useCallback((productId: string, variantId?: string | null) => {
    setCart((prev) =>
      prev.filter(
        (i) => !(i.productId === productId && (i.variantId ?? null) === (variantId ?? null))
      )
    );
  }, []);

  const updateQuantity = useCallback(
    (productId: string, variantId: string | null | undefined, quantity: number) => {
      if (quantity <= 0) {
        removeFromCart(productId, variantId);
        return;
      }
      setCart((prev) =>
        prev.map((i) =>
          i.productId === productId && (i.variantId ?? null) === (variantId ?? null)
            ? { ...i, quantity: Math.min(Math.max(1, i.maxStock || 5), quantity) }
            : i
        )
      );
    },
    [removeFromCart]
  );

  const clearCart = useCallback(() => setCart([]), []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      const exists = wishlistRef.current.includes(productId);
      setWishlist((prev) =>
        exists ? prev.filter((id) => id !== productId) : prev.includes(productId) ? prev : [...prev, productId]
      );
      showToast(exists ? 'Removed from your wishlist' : 'Saved to your wishlist');
      fetch('/api/store/wishlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, action: exists ? 'remove' : 'add' }),
      }).catch(() => {});
    },
    [showToast]
  );

  const isWishlisted = useCallback((productId: string) => wishlist.includes(productId), [wishlist]);

  const cartCount = useMemo(() => cart.reduce((acc, item) => acc + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () => cart.reduce((acc, item) => acc + item.unitPriceInr * item.quantity, 0),
    [cart]
  );

  const quickViewImages = useMemo(() => {
    if (!quickViewProduct?.images?.length) return '/images/gallery-1.jpg';
    const sorted = [...quickViewProduct.images].sort(
      (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.display_order - b.display_order
    );
    return sorted[0]?.image_url || '/images/gallery-1.jpg';
  }, [quickViewProduct]);

  return (
    <StoreContext.Provider
      value={{
        cart,
        wishlist,
        isCartOpen,
        quickViewProduct,
        toastMessage,
        cartCount,
        cartSubtotal,
        setCartOpen,
        setQuickViewProduct,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        toggleWishlist,
        isWishlisted,
        showToast,
      }}
    >
      {children}

      {/* Cart Slide-over Drawer */}
      {isCartOpen && (
        <div className="drawer-backdrop" onClick={() => setCartOpen(false)}>
          <aside className="drawer-panel" onClick={(e) => e.stopPropagation()} aria-label="Shopping Bag">
            <div
              style={{
                padding: '1.25rem 1.5rem',
                borderBottom: '1px solid var(--gold-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <ShoppingBag size={18} color="var(--gold)" />
                <span className="font-serif" style={{ fontSize: '1.35rem' }}>
                  Your Vault Bag ({cartCount})
                </span>
              </div>
              <button className="icon-btn" onClick={() => setCartOpen(false)} aria-label="Close bag">
                <X size={18} />
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {cart.length === 0 ? (
                <div style={{ textAlign: 'center', paddingBlock: '4rem', color: 'var(--text-muted)' }}>
                  <p className="font-serif" style={{ fontSize: '1.4rem', color: 'var(--text-warm)', marginBottom: '0.5rem' }}>
                    Your bag is empty
                  </p>
                  <p style={{ fontSize: '0.88rem', marginBottom: '1.5rem' }}>
                    Explore our BIS-hallmarked gold and diamond creations.
                  </p>
                  <Link href="/products" className="btn btn-outline btn-sm" onClick={() => setCartOpen(false)}>
                    Explore Catalogue
                  </Link>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={`${item.productId}-${item.variantId ?? 'base'}`}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '76px 1fr',
                      gap: '1rem',
                      paddingBottom: '1rem',
                      borderBottom: '1px solid var(--gold-border)',
                    }}
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      style={{ width: 76, height: 92, objectFit: 'cover', borderRadius: '6px', border: '1px solid var(--gold-border)' }}
                    />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                        <Link
                          href={`/products/${item.slug}`}
                          onClick={() => setCartOpen(false)}
                          className="font-serif"
                          style={{ fontSize: '1.05rem', lineHeight: 1.2 }}
                        >
                          {item.name}
                        </Link>
                        <button
                          onClick={() => removeFromCart(item.productId, item.variantId)}
                          aria-label="Remove item"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                      {item.variantName && (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.variantName}</span>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.35rem' }}>
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            border: '1px solid var(--gold-border)',
                            borderRadius: '4px',
                          }}
                        >
                          <button
                            style={{ padding: '0.25rem 0.55rem' }}
                            onClick={() => updateQuantity(item.productId, item.variantId, item.quantity - 1)}
                            aria-label="Decrease quantity"
                          >
                            <Minus size={12} />
                          </button>
                          <span style={{ paddingInline: '0.5rem', fontSize: '0.82rem' }}>{item.quantity}</span>
                          <button
                            style={{ padding: '0.25rem 0.55rem' }}
                            onClick={() => updateQuantity(item.productId, item.variantId, item.quantity + 1)}
                            aria-label="Increase quantity"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                        <span style={{ color: 'var(--champagne)', fontWeight: 600, fontSize: '0.92rem' }}>
                          {formatINR(item.unitPriceInr * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div style={{ padding: '1.25rem 1.5rem', borderTop: '1px solid var(--gold-border)', background: '#0b0a09' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Insured Subtotal</span>
                  <span style={{ color: 'var(--champagne)', fontWeight: 600, fontSize: '1.08rem' }}>
                    {formatINR(cartSubtotal)}
                  </span>
                </div>
                <p style={{ fontSize: '0.74rem', color: 'var(--text-subtle)', marginBottom: '1rem' }}>
                  Complimentary armored & insured delivery across India.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <Link href="/cart" className="btn btn-outline btn-sm" onClick={() => setCartOpen(false)}>
                    View Bag
                  </Link>
                  <Link href="/checkout" className="btn btn-gold btn-sm" onClick={() => setCartOpen(false)}>
                    Checkout
                  </Link>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Quick View Modal */}
      {quickViewProduct && (
        <div className="modal-backdrop" onClick={() => setQuickViewProduct(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
              <div style={{ background: '#090808', minHeight: 340 }}>
                <img
                  src={quickViewImages}
                  alt={quickViewProduct.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
              <div style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <span className="eyebrow">{quickViewProduct.collection_tag || 'SHIV ATELIER'}</span>
                  <button className="icon-btn" onClick={() => setQuickViewProduct(null)} aria-label="Close quick view">
                    <X size={18} />
                  </button>
                </div>
                <h3 className="font-serif" style={{ fontSize: '1.85rem', lineHeight: 1.15 }}>
                  {quickViewProduct.name}
                </h3>
                <div className="product-price-row">
                  <span className="price-current" style={{ fontSize: '1.3rem' }}>
                    {formatINR(getEffectivePrice(quickViewProduct.price_inr, quickViewProduct.discount_price_inr))}
                  </span>
                  {quickViewProduct.discount_price_inr && (
                    <span className="price-compare">{formatINR(quickViewProduct.price_inr)}</span>
                  )}
                </div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  {quickViewProduct.short_description || quickViewProduct.description}
                </p>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'grid', gap: '0.3rem', borderBlock: '1px solid var(--gold-border)', paddingBlock: '0.75rem' }}>
                  {quickViewProduct.metal_type && <div>Metal: <strong style={{ color: 'var(--text-warm)' }}>{quickViewProduct.metal_type}</strong></div>}
                  {quickViewProduct.purity && <div>Certification: <strong style={{ color: 'var(--text-warm)' }}>{quickViewProduct.purity}</strong></div>}
                  {quickViewProduct.gemstones && <div>Gemstones: <strong style={{ color: 'var(--text-warm)' }}>{quickViewProduct.gemstones}</strong></div>}
                </div>
                <div style={{ display: 'flex', gap: '0.75rem', marginTop: 'auto', flexWrap: 'wrap' }}>
                  <button
                    className="btn btn-gold"
                    style={{ flex: 1 }}
                    onClick={() => {
                      addToCart({
                        productId: quickViewProduct.id,
                        name: quickViewProduct.name,
                        slug: quickViewProduct.slug,
                        sku: quickViewProduct.sku,
                        unitPriceInr: getEffectivePrice(quickViewProduct.price_inr, quickViewProduct.discount_price_inr),
                        quantity: 1,
                        imageUrl: quickViewImages,
                        maxStock: quickViewProduct.stock_quantity || 5,
                      });
                      setQuickViewProduct(null);
                    }}
                  >
                    Add to Bag
                  </button>
                  <button
                    className="btn btn-outline"
                    onClick={() => toggleWishlist(quickViewProduct.id)}
                    aria-label="Toggle wishlist"
                  >
                    <Heart size={16} fill={isWishlisted(quickViewProduct.id) ? 'currentColor' : 'none'} />
                  </button>
                </div>
                <Link
                  href={`/products/${quickViewProduct.slug}`}
                  onClick={() => setQuickViewProduct(null)}
                  style={{ fontSize: '0.78rem', letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--champagne)', textAlign: 'center', marginTop: '0.25rem' }}
                >
                  View Full Specifications →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            bottom: '1.5rem',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 100,
            background: '#14110d',
            border: '1px solid var(--gold-border-strong)',
            color: 'var(--champagne)',
            padding: '0.75rem 1.4rem',
            borderRadius: '999px',
            fontSize: '0.82rem',
            letterSpacing: '0.08em',
            boxShadow: '0 14px 35px rgba(0,0,0,0.65)',
          }}
        >
          {toastMessage}
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
