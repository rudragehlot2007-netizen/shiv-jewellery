import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return NextResponse.json({ orders: [] });

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ orders: [] });

    const { data } = await supabase
      .from('orders')
      .select('id, order_number, customer_name, total_inr, payment_status, order_status, tracking_number, shipping_carrier, created_at, order_items(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    return NextResponse.json({ orders: data || [] });
  } catch {
    return NextResponse.json({ orders: [] });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const orderNumber = String(body.orderNumber || '').trim().toUpperCase();
    const email = String(body.email || '').trim().toLowerCase();

    if (!orderNumber || !email) {
      return NextResponse.json({ error: 'Order ID and email are required.' }, { status: 400 });
    }

    const admin = createAdminSupabaseClient();
    if (!admin) {
      return NextResponse.json({ error: 'Database connection unavailable.' }, { status: 503 });
    }

    const { data, error } = await admin
      .from('orders')
      .select('id, order_number, customer_name, customer_email, total_inr, payment_status, order_status, tracking_number, shipping_carrier, created_at, order_items(*)')
      .eq('order_number', orderNumber)
      .maybeSingle();

    if (error || !data || String(data.customer_email || '').trim().toLowerCase() !== email) {
      return NextResponse.json(
        { error: 'No matching order found for that Order ID and email.' },
        { status: 404 }
      );
    }

    const { customer_email: _email, ...safeOrder } = data;
    void _email;
    return NextResponse.json({ order: safeOrder });
  } catch {
    return NextResponse.json({ error: 'Unable to look up order.' }, { status: 500 });
  }
}
