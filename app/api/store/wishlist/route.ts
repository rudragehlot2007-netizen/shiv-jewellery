import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return NextResponse.json({ productIds: null });

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ productIds: null });

    const { data, error } = await supabase
      .from('wishlists')
      .select('product_id')
      .eq('user_id', user.id);

    if (error || !data) return NextResponse.json({ productIds: null });
    return NextResponse.json({ productIds: data.map((r) => r.product_id) });
  } catch {
    return NextResponse.json({ productIds: null });
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return NextResponse.json({ synced: false });

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ synced: false });

    const body = await request.json();
    const productId = String(body.productId || '');
    const action = body.action === 'remove' ? 'remove' : 'add';

    if (!UUID_RE.test(productId)) {
      return NextResponse.json({ synced: false });
    }

    if (action === 'remove') {
      await supabase
        .from('wishlists')
        .delete()
        .eq('user_id', user.id)
        .eq('product_id', productId);
    } else {
      await supabase
        .from('wishlists')
        .upsert({ user_id: user.id, product_id: productId }, { onConflict: 'user_id,product_id' });
    }

    return NextResponse.json({ synced: true });
  } catch {
    return NextResponse.json({ synced: false });
  }
}
