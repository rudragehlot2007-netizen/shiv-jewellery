import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { CartItem } from '@/types';
import { getEffectivePrice } from '@/lib/utilities/format';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return NextResponse.json({ items: null });

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ items: null });

    const { data: cartRow } = await supabase
      .from('carts')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!cartRow) return NextResponse.json({ items: [] });

    const { data: rows, error } = await supabase
      .from('cart_items')
      .select('product_id, variant_id, quantity, product:products(id, name, slug, sku, price_inr, discount_price_inr, stock_quantity, images:product_images(image_url, is_primary, display_order)), variant:product_variants(id, variant_name, price_delta_inr, stock_quantity)')
      .eq('cart_id', cartRow.id);

    if (error || !rows) return NextResponse.json({ items: null });

    const items: CartItem[] = [];
    for (const row of rows as unknown as Array<{
      product_id: string;
      variant_id: string | null;
      quantity: number;
      product: {
        id: string;
        name: string;
        slug: string;
        sku: string;
        price_inr: number;
        discount_price_inr: number | null;
        stock_quantity: number;
        images?: Array<{ image_url: string; is_primary: boolean; display_order: number }>;
      } | null;
      variant: {
        id: string;
        variant_name: string;
        price_delta_inr: number;
        stock_quantity: number;
      } | null;
    }>) {
      if (!row.product) continue;
      const sortedImgs = [...(row.product.images || [])].sort(
        (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.display_order - b.display_order
      );
      const unitPrice =
        getEffectivePrice(Number(row.product.price_inr), row.product.discount_price_inr ? Number(row.product.discount_price_inr) : null) +
        Number(row.variant?.price_delta_inr || 0);

      items.push({
        productId: row.product.id,
        variantId: row.variant_id,
        name: row.product.name,
        slug: row.product.slug,
        sku: row.product.sku,
        variantName: row.variant?.variant_name || null,
        unitPriceInr: unitPrice,
        quantity: row.quantity,
        imageUrl: sortedImgs[0]?.image_url || '/images/gallery-1.jpg',
        maxStock: row.variant?.stock_quantity ?? row.product.stock_quantity ?? 5,
      });
    }

    return NextResponse.json({ items });
  } catch {
    return NextResponse.json({ items: null });
  }
}

export async function PUT(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return NextResponse.json({ synced: false });

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ synced: false });

    const body = await request.json();
    const items = (body.items || []) as CartItem[];

    let { data: cartRow } = await supabase
      .from('carts')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!cartRow) {
      const { data: created } = await supabase
        .from('carts')
        .insert({ user_id: user.id })
        .select('id')
        .single();
      cartRow = created;
    }

    if (!cartRow) return NextResponse.json({ synced: false });

    // Replace cart items cleanly for valid UUID products
    await supabase.from('cart_items').delete().eq('cart_id', cartRow.id);

    const validRows = items
      .filter((i) => UUID_RE.test(i.productId))
      .map((i) => ({
        cart_id: cartRow!.id,
        product_id: i.productId,
        variant_id: i.variantId && UUID_RE.test(i.variantId) ? i.variantId : null,
        quantity: Math.max(1, i.quantity),
      }));

    if (validRows.length > 0) {
      await supabase.from('cart_items').insert(validRows);
    }

    return NextResponse.json({ synced: true });
  } catch {
    return NextResponse.json({ synced: false });
  }
}
