import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { verifyAdminUser } from '@/lib/supabase/auth-admin';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { AdminDashboardClient } from '@/components/admin/AdminDashboardClient';
import { Category, Coupon, OrderRecord, Product } from '@/types';

export default async function AdminPage() {
  const { isAdmin, email } = await verifyAdminUser();

  if (!isAdmin) {
    return (
      <div className="container section-pad" style={{ maxWidth: 640 }}>
        <div className="luxury-card" style={{ padding: '2.5rem', textAlign: 'center', display: 'grid', gap: '1rem' }}>
          <ShieldAlert size={36} color="var(--gold)" style={{ marginInline: 'auto' }} />
          <span className="eyebrow">Server-Protected Atelier</span>
          <h1 className="section-title" style={{ fontSize: '2rem' }}>Admin Access Required</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
            Signed in as <strong>{email || 'Guest'}</strong>. To access the SHIV JEWELRY Admin Dashboard, add your email to <code style={{ color: 'var(--champagne)' }}>ADMIN_EMAILS</code> in <code style={{ color: 'var(--champagne)' }}>.env.local</code> or set <code style={{ color: 'var(--champagne)' }}>role = &apos;admin&apos;</code> in the <code style={{ color: 'var(--champagne)' }}>profiles</code> table.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem' }}>
            <Link href="/" className="btn btn-outline btn-sm">Return Home</Link>
            <Link href="/account" className="btn btn-gold btn-sm">My Account</Link>
          </div>
        </div>
      </div>
    );
  }

  const admin = createAdminSupabaseClient();

  let products: Product[] = [];
  let categories: Category[] = [];
  let orders: OrderRecord[] = [];
  let coupons: Coupon[] = [];
  let reviews: Array<{ id: string; reviewer_name: string; rating: number; title: string | null; comment: string; is_approved: boolean; created_at: string }> = [];
  let customers: Array<{ id: string; email: string; full_name: string | null; phone: string | null; role: string; created_at: string }> = [];
  let subscribers: Array<{ id: string; email: string; is_active: boolean; created_at: string }> = [];

  if (admin) {
    const [prodRes, catRes, ordersRes, couponsRes, revRes, custRes, subRes] = await Promise.all([
      admin.from('products').select('*, category:categories(*), images:product_images(*)').order('created_at', { ascending: false }),
      admin.from('categories').select('*').order('display_order', { ascending: true }),
      admin.from('orders').select('*').order('created_at', { ascending: false }).limit(50),
      admin.from('coupons').select('*').order('created_at', { ascending: false }),
      admin.from('reviews').select('id, reviewer_name, rating, title, comment, is_approved, created_at').order('created_at', { ascending: false }).limit(50),
      admin.from('profiles').select('id, email, full_name, phone, role, created_at').order('created_at', { ascending: false }).limit(50),
      admin.from('newsletter_subscribers').select('id, email, is_active, created_at').order('created_at', { ascending: false }).limit(100),
    ]);

    products = ((prodRes.data || []) as Product[]).map((p) => ({
      ...p,
      price_inr: Number(p.price_inr),
      discount_price_inr: p.discount_price_inr ? Number(p.discount_price_inr) : null,
    }));
    categories = (catRes.data || []) as Category[];
    orders = (ordersRes.data || []) as OrderRecord[];
    coupons = (couponsRes.data || []) as Coupon[];
    reviews = revRes.data || [];
    customers = custRes.data || [];
    subscribers = subRes.data || [];
  }

  return (
    <div className="container section-pad">
      <div className="section-header" style={{ marginBottom: '2rem' }}>
        <span className="eyebrow">SHIV JEWELRY Atelier Control</span>
        <h1 className="section-title">Admin Dashboard</h1>
      </div>

      <AdminDashboardClient
        initialProducts={products}
        initialCategories={categories}
        initialOrders={orders}
        initialCoupons={coupons}
        initialReviews={reviews}
        initialCustomers={customers}
        initialSubscribers={subscribers}
      />
    </div>
  );
}
