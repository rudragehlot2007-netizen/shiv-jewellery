'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { useStore } from '@/components/shopping/StoreProvider';
import { formatINR, getEffectivePrice } from '@/lib/utilities/format';
import { LogOut, Package, Heart, User as UserIcon, MapPin, Plus, Trash2 } from 'lucide-react';
import { OrderRecord, Product } from '@/types';

interface AddressRow {
  id: string;
  full_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  postal_code: string;
  is_default: boolean;
}

export function AccountClient({ catalogProducts }: { catalogProducts: Product[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'wishlist' ? 'wishlist' : 'orders';

  const { wishlist, toggleWishlist, showToast } = useStore();
  const [activeTab, setActiveTab] = useState<'orders' | 'wishlist' | 'addresses' | 'profile'>(initialTab);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [addresses, setAddresses] = useState<AddressRow[]>([]);
  const [loading, setLoading] = useState(true);

  // New Address Form
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPin, setAddrPin] = useState('');

  useEffect(() => {
    const loadAccount = async () => {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          router.push('/login?next=/account');
          return;
        }
        setUserId(user.id);
        setUserEmail(user.email || null);

        const [{ data: profile }, { data: orderRows }, { data: addressRows }] = await Promise.all([
          supabase.from('profiles').select('full_name, phone').eq('id', user.id).maybeSingle(),
          supabase
            .from('orders')
            .select('*, order_items(*)')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false }),
          supabase
            .from('addresses')
            .select('*')
            .eq('user_id', user.id)
            .order('is_default', { ascending: false }),
        ]);

        setFullName(profile?.full_name || user.user_metadata?.full_name || '');
        setPhone(profile?.phone || '');
        if (orderRows) setOrders(orderRows as OrderRecord[]);
        if (addressRows) setAddresses(addressRows as AddressRow[]);
      } catch {
        // Fallback if DB tables not yet created
      } finally {
        setLoading(false);
      }
    };
    void loadAccount();
  }, [router]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('profiles')
        .update({ full_name: fullName, phone })
        .eq('id', userId);
      if (error) throw error;
      showToast('Profile details updated.');
    } catch {
      showToast('Run database/schema.sql in Supabase to save profile updates.');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('addresses')
        .insert({
          user_id: userId,
          full_name: addrName,
          phone: addrPhone,
          line1: addrLine1,
          city: addrCity,
          state: addrState,
          postal_code: addrPin,
          is_default: addresses.length === 0,
        })
        .select()
        .single();
      if (error) throw error;
      if (data) setAddresses((prev) => [...prev, data as AddressRow]);
      setAddrName('');
      setAddrPhone('');
      setAddrLine1('');
      setAddrCity('');
      setAddrState('');
      setAddrPin('');
      showToast('Address saved to your vault.');
    } catch {
      showToast('Unable to save address.');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      const supabase = createClient();
      await supabase.from('addresses').delete().eq('id', id);
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      showToast('Address removed.');
    } catch {
      showToast('Unable to remove address.');
    }
  };

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  };

  const wishlistedProducts = catalogProducts.filter((p) => wishlist.includes(p.id));

  if (loading) {
    return (
      <div className="container section-pad">
        <p style={{ color: 'var(--text-muted)' }}>Opening your SHIV JEWELRY vault...</p>
      </div>
    );
  }

  return (
    <div className="container section-pad">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <span className="eyebrow">Patron Vault</span>
          <h1 className="section-title" style={{ fontSize: '2.4rem' }}>
            Welcome{fullName ? `, ${fullName}` : ''}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>{userEmail}</p>
        </div>
        <button type="button" onClick={handleSignOut} className="btn btn-outline btn-sm">
          <LogOut size={14} /> Sign Out
        </button>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '2rem' }}>
        {[
          { id: 'orders', label: `Orders (${orders.length})`, icon: Package },
          { id: 'wishlist', label: `Wishlist (${wishlistedProducts.length})`, icon: Heart },
          { id: 'addresses', label: `Addresses (${addresses.length})`, icon: MapPin },
          { id: 'profile', label: 'Profile', icon: UserIcon },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as typeof activeTab)}
              className={activeTab === t.id ? 'btn btn-gold btn-sm' : 'btn btn-outline btn-sm'}
            >
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'orders' && (
        <section className="luxury-card" style={{ padding: '1.75rem', display: 'grid', gap: '1rem' }}>
          <h2 className="font-serif" style={{ fontSize: '1.6rem' }}>Order History</h2>
          {orders.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              No orders recorded yet. Once you complete a purchase, your insured dispatches appear here.
            </p>
          ) : (
            orders.map((order) => (
              <div key={order.id} style={{ padding: '1rem 1.25rem', border: '1px solid var(--gold-border)', borderRadius: '6px', display: 'grid', gap: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', fontWeight: 600 }}>
                  <span style={{ color: 'var(--champagne)' }}>{order.order_number}</span>
                  <span>{formatINR(Number(order.total_inr))}</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Status: <strong style={{ color: 'var(--text-warm)' }}>{order.order_status.toUpperCase()}</strong> • Payment: {order.payment_status.toUpperCase()}
                  {order.tracking_number ? ` • AWB: ${order.tracking_number}` : ''}
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {activeTab === 'wishlist' && (
        <section className="luxury-card" style={{ padding: '1.75rem', display: 'grid', gap: '1rem' }}>
          <h2 className="font-serif" style={{ fontSize: '1.6rem' }}>Saved Wishlist</h2>
          {wishlistedProducts.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Tap the heart icon on any creation to save it to your private curation.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: '0.85rem' }}>
              {wishlistedProducts.map((p) => (
                <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', borderBottom: '1px solid var(--gold-border)', paddingBottom: '0.85rem', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <img
                      src={p.images?.[0]?.image_url || '/images/gallery-1.jpg'}
                      alt={p.name}
                      style={{ width: 56, height: 64, objectFit: 'cover', borderRadius: '4px', border: '1px solid var(--gold-border)' }}
                    />
                    <div>
                      <Link href={`/products/${p.slug}`} className="font-serif" style={{ fontSize: '1.2rem' }}>
                        {p.name}
                      </Link>
                      <div style={{ fontSize: '0.85rem', color: 'var(--champagne)' }}>
                        {formatINR(getEffectivePrice(p.price_inr, p.discount_price_inr))}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.6rem' }}>
                    <Link href={`/products/${p.slug}`} className="btn btn-outline btn-sm">View</Link>
                    <button type="button" onClick={() => toggleWishlist(p.id)} className="btn btn-ghost btn-sm">
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'addresses' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '1.75rem' }}>
          <form onSubmit={handleAddAddress} className="luxury-card" style={{ padding: '1.75rem', display: 'grid', gap: '0.85rem' }}>
            <h2 className="font-serif" style={{ fontSize: '1.5rem' }}>Add Insured Delivery Address</h2>
            <input required placeholder="Recipient Name" value={addrName} onChange={(e) => setAddrName(e.target.value)} className="input-luxury" />
            <input required placeholder="Phone (+91)" value={addrPhone} onChange={(e) => setAddrPhone(e.target.value)} className="input-luxury" />
            <input required placeholder="Street / House / Building" value={addrLine1} onChange={(e) => setAddrLine1(e.target.value)} className="input-luxury" />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.6rem' }}>
              <input required placeholder="City" value={addrCity} onChange={(e) => setAddrCity(e.target.value)} className="input-luxury" />
              <input required placeholder="State" value={addrState} onChange={(e) => setAddrState(e.target.value)} className="input-luxury" />
              <input required placeholder="PIN" value={addrPin} onChange={(e) => setAddrPin(e.target.value)} className="input-luxury" />
            </div>
            <button type="submit" className="btn btn-gold btn-sm" style={{ width: 'fit-content' }}>
              <Plus size={14} /> Save Address
            </button>
          </form>

          <div className="luxury-card" style={{ padding: '1.75rem', display: 'grid', gap: '1rem' }}>
            <h2 className="font-serif" style={{ fontSize: '1.5rem' }}>Saved Addresses</h2>
            {addresses.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No saved addresses yet.</p>
            ) : (
              addresses.map((a) => (
                <div key={a.id} style={{ padding: '0.9rem', border: '1px solid var(--gold-border)', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', gap: '0.75rem' }}>
                  <div style={{ fontSize: '0.86rem' }}>
                    <strong>{a.full_name}</strong> ({a.phone})
                    <div style={{ color: 'var(--text-muted)' }}>{a.line1}, {a.city}, {a.state} – {a.postal_code}</div>
                  </div>
                  <button type="button" onClick={() => handleDeleteAddress(a.id)} aria-label="Delete address" style={{ color: 'var(--text-muted)' }}>
                    <Trash2 size={15} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="luxury-card" style={{ maxWidth: 520, padding: '1.75rem', display: 'grid', gap: '1rem' }}>
          <h2 className="font-serif" style={{ fontSize: '1.5rem' }}>Concierge Profile</h2>
          <input value={userEmail || ''} disabled className="input-luxury" style={{ opacity: 0.7 }} />
          <input placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-luxury" />
          <input placeholder="Mobile Number" value={phone} onChange={(e) => setPhone(e.target.value)} className="input-luxury" />
          <button type="submit" className="btn btn-gold btn-sm" style={{ width: 'fit-content' }}>
            Save Profile
          </button>
        </form>
      )}
    </div>
  );
}
