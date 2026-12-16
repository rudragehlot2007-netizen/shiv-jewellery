import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const productId = String(body.productId || '');
    const reviewerName = String(body.reviewerName || '').trim();
    const rating = Math.min(5, Math.max(1, Number(body.rating || 5)));
    const title = body.title ? String(body.title).trim() : null;
    const comment = String(body.comment || '').trim();

    if (!productId || !reviewerName || !comment) {
      return NextResponse.json({ error: 'Name and review comment are required.' }, { status: 400 });
    }

    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Authentication service is unavailable.' }, { status: 503 });
    }

    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) {
      return NextResponse.json(
        { error: 'Please sign in to your SHIV JEWELRY account to submit a verified review.' },
        { status: 401 }
      );
    }

    if (!UUID_RE.test(productId)) {
      return NextResponse.json(
        { error: 'Demo products cannot store database reviews until database/seed.sql is applied.' },
        { status: 400 }
      );
    }

    // Check if user has a paid order containing this product for verified badge
    const { data: paidOrders } = await supabase
      .from('orders')
      .select('id, order_items(product_id)')
      .eq('user_id', user.id)
      .eq('payment_status', 'paid');

    const isVerified = Boolean(
      paidOrders?.some((o) =>
        (o.order_items as Array<{ product_id: string | null }> | null)?.some(
          (i) => i.product_id === productId
        )
      )
    );

    const { data, error } = await supabase
      .from('reviews')
      .insert({
        product_id: productId,
        user_id: user.id,
        reviewer_name: reviewerName,
        rating,
        title,
        comment,
        is_verified_purchase: isVerified,
        is_approved: true,
      })
      .select()
      .single();

    if (error || !data) {
      return NextResponse.json({ error: error?.message || 'Unable to save review.' }, { status: 400 });
    }

    return NextResponse.json({ review: data });
  } catch {
    return NextResponse.json({ error: 'Unable to submit review.' }, { status: 500 });
  }
}
