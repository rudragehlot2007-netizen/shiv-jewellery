'use client';

import { useState } from 'react';
import { formatINR } from '@/lib/utilities/format';
import { Category, Coupon, OrderRecord, Product } from '@/types';
import { BarChart3, Box, FolderTree, MessageSquare, Package, Tag, Users, Plus, Trash2, Upload, Save } from 'lucide-react';

interface AdminReviewRow {
  id: string;
  reviewer_name: string;
  rating: number;
  title: string | null;
  comment: string;
  is_approved: boolean;
  created_at: string;
}

interface AdminCustomerRow {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  role: string;
  created_at: string;
}

interface AdminSubscriberRow {
  id: string;
  email: string;
  is_active: boolean;
  created_at: string;
}

interface AdminDashboardClientProps {
  initialProducts: Product[];
  initialCategories: Category[];
  initialOrders: OrderRecord[];
  initialCoupons: Coupon[];
  initialReviews: AdminReviewRow[];
  initialCustomers: AdminCustomerRow[];
  initialSubscribers: AdminSubscriberRow[];
}

export function AdminDashboardClient({
  initialProducts,
  initialCategories,
  initialOrders,
  initialCoupons,
  initialReviews,
  initialCustomers,
  initialSubscribers,
}: AdminDashboardClientProps) {
  const [tab, setTab] = useState<'overview' | 'products' | 'categories' | 'orders' | 'coupons' | 'reviews' | 'patrons'>('overview');
  const [products, setProducts] = useState(initialProducts);
  const [categories, setCategories] = useState(initialCategories);
  const [orders, setOrders] = useState(initialOrders);
  const [coupons, setCoupons] = useState(initialCoupons);
  const [reviews, setReviews] = useState(initialReviews);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  // New Product form
  const [newName, setNewName] = useState('');
  const [newSku, setNewSku] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newDiscountPrice, setNewDiscountPrice] = useState('');
  const [newStock, setNewStock] = useState('5');
  const [newCategoryId, setNewCategoryId] = useState(initialCategories[0]?.id || '');
  const [newTag, setNewTag] = useState('Heritage');
  const [newImage, setNewImage] = useState('/images/gallery-1.jpg');

  // Inline Edit Product state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [editDiscountPrice, setEditDiscountPrice] = useState('');
  const [editStock, setEditStock] = useState('');

  // New Category form
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // Order edits
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>({});
  const [statusDrafts, setStatusDrafts] = useState<Record<string, string>>({});

  // New Coupon form
  const [couponCode, setCouponCode] = useState('');
  const [couponType, setCouponType] = useState<'percentage' | 'fixed'>('percentage');
  const [couponValue, setCouponValue] = useState('10');
  const [couponMinOrder, setCouponMinOrder] = useState('0');

  const paidOrders = orders.filter((o) => o.payment_status === 'paid');
  const totalRevenue = paidOrders.reduce((acc, o) => acc + Number(o.total_inr), 0);
  const lowStockCount = products.filter((p) => p.stock_quantity <= 2).length;

  const callAdminApi = async (payload: Record<string, unknown>) => {
    setStatusMsg(null);
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMsg(data.error || 'Action failed');
      return null;
    }
    setStatusMsg('Saved successfully.');
    return data;
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setStatusMsg(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/admin', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setNewImage(data.publicUrl);
      setStatusMsg('Uploaded image to Supabase Storage.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await callAdminApi({
      action: 'create_product',
      name: newName,
      sku: newSku,
      category_id: newCategoryId,
      price_inr: Number(newPrice),
      discount_price_inr: newDiscountPrice ? Number(newDiscountPrice) : null,
      stock_quantity: Number(newStock),
      collection_tag: newTag,
      image_url: newImage,
      is_new_arrival: true,
    });
    if (res?.product) {
      setProducts((prev) => [res.product, ...prev]);
      setNewName('');
      setNewSku('');
      setNewPrice('');
      setNewDiscountPrice('');
    }
  };

  const startEditProduct = (p: Product) => {
    setEditingId(p.id);
    setEditPrice(String(p.price_inr));
    setEditDiscountPrice(p.discount_price_inr ? String(p.discount_price_inr) : '');
    setEditStock(String(p.stock_quantity));
  };

  const handleSaveEditProduct = async (p: Product) => {
    const res = await callAdminApi({
      action: 'update_product',
      id: p.id,
      name: p.name,
      price_inr: Number(editPrice),
      discount_price_inr: editDiscountPrice ? Number(editDiscountPrice) : null,
      stock_quantity: Number(editStock),
      is_active: p.is_active,
    });
    if (res?.product) {
      setProducts((prev) => prev.map((item) => (item.id === p.id ? { ...item, ...res.product } : item)));
      setEditingId(null);
    }
  };

  const handleOrderSave = async (o: OrderRecord) => {
    const nextStatus = statusDrafts[o.id] ?? o.order_status;
    const nextTracking = trackingDrafts[o.id] ?? (o.tracking_number || '');
    const res = await callAdminApi({
      action: 'update_order_status',
      id: o.id,
      order_status: nextStatus,
      tracking_number: nextTracking,
    });
    if (res) {
      setOrders((prev) =>
        prev.map((row) =>
          row.id === o.id
            ? { ...row, order_status: nextStatus as OrderRecord['order_status'], tracking_number: nextTracking }
            : row
        )
      );
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await callAdminApi({ action: 'create_category', name: catName, description: catDesc });
    if (res?.category) {
      setCategories((prev) => [...prev, res.category]);
      setCatName('');
      setCatDesc('');
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await callAdminApi({
      action: 'create_coupon',
      code: couponCode,
      discount_type: couponType,
      discount_value: Number(couponValue),
      min_order_inr: Number(couponMinOrder || 0),
    });
    if (res?.coupon) {
      setCoupons((prev) => [res.coupon, ...prev]);
      setCouponCode('');
    }
  };

  return (
    <div style={{ display: 'grid', gap: '2rem' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
        {[
          { id: 'overview', label: 'Overview', icon: BarChart3 },
          { id: 'products', label: 'Products & Inventory', icon: Box },
          { id: 'categories', label: 'Categories', icon: FolderTree },
          { id: 'orders', label: 'Orders & Tracking', icon: Package },
          { id: 'coupons', label: 'Coupons', icon: Tag },
          { id: 'reviews', label: 'Reviews', icon: MessageSquare },
          { id: 'patrons', label: 'Customers & Subscribers', icon: Users },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={tab === item.id ? 'btn btn-gold btn-sm' : 'btn btn-outline btn-sm'}
            >
              <Icon size={14} /> {item.label}
            </button>
          );
        })}
      </div>

      {statusMsg && (
        <div className="luxury-card" style={{ padding: '0.85rem 1.2rem', color: 'var(--champagne)', fontSize: '0.86rem' }}>
          {statusMsg}
        </div>
      )}

      {tab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1.25rem' }}>
          <div className="luxury-card" style={{ padding: '1.5rem' }}>
            <span className="eyebrow">Verified Revenue</span>
            <div className="font-serif" style={{ fontSize: '2rem', color: 'var(--champagne)', marginTop: '0.4rem' }}>
              {formatINR(totalRevenue)}
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              {paidOrders.length} paid order(s)
            </div>
          </div>
          <div className="luxury-card" style={{ padding: '1.5rem' }}>
            <span className="eyebrow">Catalogue &amp; Low Stock</span>
            <div className="font-serif" style={{ fontSize: '2rem', marginTop: '0.4rem' }}>
              {products.length} Pieces
            </div>
            <div style={{ fontSize: '0.78rem', color: lowStockCount > 0 ? 'var(--gold)' : 'var(--text-muted)', marginTop: '0.25rem' }}>
              {lowStockCount} low-stock item(s)
            </div>
          </div>
          <div className="luxury-card" style={{ padding: '1.5rem' }}>
            <span className="eyebrow">Total Orders</span>
            <div className="font-serif" style={{ fontSize: '2rem', marginTop: '0.4rem' }}>
              {orders.length}
            </div>
          </div>
          <div className="luxury-card" style={{ padding: '1.5rem' }}>
            <span className="eyebrow">Patrons &amp; Newsletter</span>
            <div className="font-serif" style={{ fontSize: '2rem', marginTop: '0.4rem' }}>
              {initialCustomers.length} / {initialSubscribers.length}
            </div>
          </div>
        </div>
      )}

      {tab === 'products' && (
        <div style={{ display: 'grid', gap: '2rem' }}>
          <form onSubmit={handleCreateProduct} className="luxury-card" style={{ padding: '1.5rem', display: 'grid', gap: '0.9rem' }}>
            <h2 className="font-serif" style={{ fontSize: '1.45rem' }}>Add New Jewelry Creation</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
              <input required placeholder="Product Name" value={newName} onChange={(e) => setNewName(e.target.value)} className="input-luxury" />
              <input required placeholder="SKU (e.g. SJ-NCK-010)" value={newSku} onChange={(e) => setNewSku(e.target.value)} className="input-luxury" />
              <select value={newCategoryId} onChange={(e) => setNewCategoryId(e.target.value)} className="select-luxury">
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <input required type="number" placeholder="Price (INR)" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} className="input-luxury" />
              <input type="number" placeholder="Discount Price (Optional)" value={newDiscountPrice} onChange={(e) => setNewDiscountPrice(e.target.value)} className="input-luxury" />
              <input required type="number" placeholder="Stock" value={newStock} onChange={(e) => setNewStock(e.target.value)} className="input-luxury" />
              <input placeholder="Collection Tag" value={newTag} onChange={(e) => setNewTag(e.target.value)} className="input-luxury" />
              <input placeholder="Image URL" value={newImage} onChange={(e) => setNewImage(e.target.value)} className="input-luxury" />
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
              <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={14} /> {uploadingImage ? 'Uploading...' : 'Upload Image to Storage'}
                <input type="file" accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
              </label>
              <button type="submit" className="btn btn-gold btn-sm">
                <Plus size={14} /> Add Product
              </button>
            </div>
          </form>

          {products.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>
              No database products found yet. Run <code>database/seed.sql</code> in Supabase or add a product above.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              {products.map((p) => (
                <div key={p.id} className="luxury-card" style={{ padding: '1rem 1.25rem', display: 'grid', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                    <div>
                      <strong className="font-serif" style={{ fontSize: '1.2rem' }}>{p.name}</strong>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        SKU: {p.sku} • {formatINR(p.price_inr)} {p.discount_price_inr ? `(Sale: ${formatINR(p.discount_price_inr)})` : ''} • Stock: {p.stock_quantity}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => startEditProduct(p)}>
                        Edit Price / Stock
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={async () => {
                          const ok = await callAdminApi({ action: 'delete_product', id: p.id });
                          if (ok) setProducts((prev) => prev.filter((item) => item.id !== p.id));
                        }}
                        aria-label={`Delete ${p.name}`}
                      >
                        <Trash2 size={15} color="var(--danger)" />
                      </button>
                    </div>
                  </div>

                  {editingId === p.id && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center', paddingTop: '0.6rem', borderTop: '1px solid var(--gold-border)' }}>
                      <input type="number" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} placeholder="Price INR" className="input-luxury" style={{ maxWidth: 160 }} />
                      <input type="number" value={editDiscountPrice} onChange={(e) => setEditDiscountPrice(e.target.value)} placeholder="Discount INR" className="input-luxury" style={{ maxWidth: 160 }} />
                      <input type="number" value={editStock} onChange={(e) => setEditStock(e.target.value)} placeholder="Stock" className="input-luxury" style={{ maxWidth: 120 }} />
                      <button type="button" className="btn btn-gold btn-sm" onClick={() => handleSaveEditProduct(p)}>
                        <Save size={13} /> Save
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditingId(null)}>
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'categories' && (
        <div style={{ display: 'grid', gap: '1.5rem' }}>
          <form onSubmit={handleCreateCategory} className="luxury-card" style={{ padding: '1.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            <input required placeholder="Category Name" value={catName} onChange={(e) => setCatName(e.target.value)} className="input-luxury" style={{ maxWidth: 240 }} />
            <input placeholder="Description" value={catDesc} onChange={(e) => setCatDesc(e.target.value)} className="input-luxury" style={{ maxWidth: 340 }} />
            <button type="submit" className="btn btn-gold btn-sm"><Plus size={14} /> Add Category</button>
          </form>
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {categories.map((c) => (
              <div key={c.id} className="luxury-card" style={{ padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong className="font-serif" style={{ fontSize: '1.2rem' }}>{c.name}</strong>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>/{c.slug}</div>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={async () => {
                    const ok = await callAdminApi({ action: 'delete_category', id: c.id });
                    if (ok) setCategories((prev) => prev.filter((item) => item.id !== c.id));
                  }}
                >
                  <Trash2 size={15} color="var(--danger)" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {orders.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No orders found in Supabase yet.</p>
          ) : (
            orders.map((o) => (
              <div key={o.id} className="luxury-card" style={{ padding: '1.25rem', display: 'grid', gap: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <strong style={{ color: 'var(--champagne)' }}>{o.order_number} — {o.customer_name} ({o.customer_email})</strong>
                  <span>{formatINR(Number(o.total_inr))} ({o.payment_status})</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
                  <select
                    value={statusDrafts[o.id] ?? o.order_status}
                    className="select-luxury"
                    style={{ maxWidth: 200 }}
                    onChange={(e) => setStatusDrafts((d) => ({ ...d, [o.id]: e.target.value }))}
                  >
                    <option value="pending">pending</option>
                    <option value="confirmed">confirmed</option>
                    <option value="crafted">crafted</option>
                    <option value="shipped">shipped</option>
                    <option value="delivered">delivered</option>
                    <option value="cancelled">cancelled</option>
                  </select>
                  <input
                    value={trackingDrafts[o.id] ?? (o.tracking_number || '')}
                    placeholder="AWB Tracking Number"
                    className="input-luxury"
                    style={{ maxWidth: 260 }}
                    onChange={(e) => setTrackingDrafts((d) => ({ ...d, [o.id]: e.target.value }))}
                  />
                  <button type="button" className="btn btn-gold btn-sm" onClick={() => handleOrderSave(o)}>
                    <Save size={13} /> Save Order
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'coupons' && (
        <div style={{ display: 'grid', gap: '1.5rem' }}>
          <form onSubmit={handleCreateCoupon} className="luxury-card" style={{ padding: '1.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            <input required placeholder="Code (e.g. BRIDAL15)" value={couponCode} onChange={(e) => setCouponCode(e.target.value)} className="input-luxury" style={{ maxWidth: 200 }} />
            <select value={couponType} onChange={(e) => setCouponType(e.target.value as 'percentage' | 'fixed')} className="select-luxury" style={{ maxWidth: 160 }}>
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed INR (₹)</option>
            </select>
            <input required type="number" placeholder="Value" value={couponValue} onChange={(e) => setCouponValue(e.target.value)} className="input-luxury" style={{ maxWidth: 130 }} />
            <input type="number" placeholder="Min Order INR" value={couponMinOrder} onChange={(e) => setCouponMinOrder(e.target.value)} className="input-luxury" style={{ maxWidth: 160 }} />
            <button type="submit" className="btn btn-gold btn-sm">Create Coupon</button>
          </form>
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {coupons.map((c) => (
              <div key={c.id} className="luxury-card" style={{ padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div>
                  <strong style={{ color: 'var(--champagne)' }}>{c.code}</strong>
                  <span style={{ marginLeft: '0.75rem', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                    {c.discount_type === 'percentage' ? `${c.discount_value}%` : formatINR(c.discount_value)} off
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={async () => {
                      const next = !c.is_active;
                      const ok = await callAdminApi({ action: 'toggle_coupon', id: c.id, is_active: next });
                      if (ok) setCoupons((prev) => prev.map((row) => (row.id === c.id ? { ...row, is_active: next } : row)));
                    }}
                  >
                    {c.is_active ? 'Active' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={async () => {
                      const ok = await callAdminApi({ action: 'delete_coupon', id: c.id });
                      if (ok) setCoupons((prev) => prev.filter((row) => row.id !== c.id));
                    }}
                  >
                    <Trash2 size={15} color="var(--danger)" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'reviews' && (
        <div style={{ display: 'grid', gap: '0.85rem' }}>
          {reviews.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No customer reviews in Supabase yet.</p>
          ) : (
            reviews.map((r) => (
              <div key={r.id} className="luxury-card" style={{ padding: '1.15rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <strong style={{ color: 'var(--champagne)' }}>{r.reviewer_name}</strong> ({r.rating}★)
                  {r.title && <div>{r.title}</div>}
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{r.comment}</p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={async () => {
                      const next = !r.is_approved;
                      const ok = await callAdminApi({ action: 'toggle_review', id: r.id, is_approved: next });
                      if (ok) setReviews((prev) => prev.map((row) => (row.id === r.id ? { ...row, is_approved: next } : row)));
                    }}
                  >
                    {r.is_approved ? 'Approved' : 'Hidden'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={async () => {
                      const ok = await callAdminApi({ action: 'delete_review', id: r.id });
                      if (ok) setReviews((prev) => prev.filter((row) => row.id !== r.id));
                    }}
                  >
                    <Trash2 size={15} color="var(--danger)" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'patrons' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
          <div className="luxury-card" style={{ padding: '1.5rem', display: 'grid', gap: '0.75rem' }}>
            <h2 className="font-serif" style={{ fontSize: '1.4rem' }}>Registered Customers ({initialCustomers.length})</h2>
            {initialCustomers.map((c) => (
              <div key={c.id} style={{ borderBottom: '1px solid var(--gold-border)', paddingBottom: '0.5rem', fontSize: '0.85rem' }}>
                <strong>{c.full_name || 'Customer'}</strong> ({c.role})
                <div style={{ color: 'var(--text-muted)' }}>{c.email}</div>
              </div>
            ))}
          </div>
          <div className="luxury-card" style={{ padding: '1.5rem', display: 'grid', gap: '0.75rem' }}>
            <h2 className="font-serif" style={{ fontSize: '1.4rem' }}>Newsletter Subscribers ({initialSubscribers.length})</h2>
            {initialSubscribers.map((s) => (
              <div key={s.id} style={{ borderBottom: '1px solid var(--gold-border)', paddingBottom: '0.5rem', fontSize: '0.85rem' }}>
                {s.email}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
