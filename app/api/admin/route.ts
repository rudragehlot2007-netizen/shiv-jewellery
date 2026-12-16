import { NextResponse } from 'next/server';
import { verifyAdminUser } from '@/lib/supabase/auth-admin';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { slugify } from '@/lib/utilities/format';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VALID_ORDER_STATUSES = new Set(['pending', 'confirmed', 'crafted', 'shipped', 'delivered', 'cancelled']);

export async function POST(request: Request) {
  const { isAdmin } = await verifyAdminUser();
  if (!isAdmin) {
    return NextResponse.json({ error: 'Unauthorized: Admin privileges required.' }, { status: 403 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: 'Admin Supabase client not configured.' }, { status: 503 });
  }

  try {
    const contentType = request.headers.get('content-type') || '';

    // Handle multipart image upload to Supabase Storage ('jewelry-media')
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file') as File | null;
      if (!file) {
        return NextResponse.json({ error: 'No image file provided.' }, { status: 400 });
      }
      if (!file.type || !file.type.startsWith('image/')) {
        return NextResponse.json({ error: 'Only image files are allowed.' }, { status: 400 });
      }
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const path = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const arrayBuffer = await file.arrayBuffer();

      const { error: uploadErr } = await admin.storage
        .from('jewelry-media')
        .upload(path, Buffer.from(arrayBuffer), {
          contentType: file.type || 'image/jpeg',
          upsert: false,
        });

      if (uploadErr) {
        return NextResponse.json({ error: uploadErr.message }, { status: 400 });
      }

      const { data: pub } = admin.storage.from('jewelry-media').getPublicUrl(path);
      return NextResponse.json({ ok: true, publicUrl: pub.publicUrl });
    }

    const body = await request.json();
    const action = String(body.action || '');

    if (action === 'create_product') {
      const name = String(body.name || '').trim();
      const priceInr = Number(body.price_inr || 0);
      const discountPriceInr = body.discount_price_inr ? Number(body.discount_price_inr) : null;
      const stock = Number(body.stock_quantity || 0);
      const sku = String(body.sku || `SJ-${Date.now().toString().slice(-5)}`).trim();
      const categoryId = body.category_id && UUID_RE.test(String(body.category_id)) ? String(body.category_id) : null;

      if (!name || priceInr <= 0) {
        return NextResponse.json({ error: 'Product name and valid INR price are required.' }, { status: 400 });
      }

      const { data: created, error } = await admin
        .from('products')
        .insert({
          category_id: categoryId,
          name,
          slug: `${slugify(name)}-${Date.now().toString().slice(-4)}`,
          sku,
          short_description: body.short_description || null,
          price_inr: priceInr,
          discount_price_inr: discountPriceInr,
          metal_type: body.metal_type || '22K Hallmarked Gold',
          collection_tag: body.collection_tag || 'Heritage',
          stock_quantity: stock,
          is_featured: Boolean(body.is_featured),
          is_new_arrival: Boolean(body.is_new_arrival),
          is_bridal: Boolean(body.is_bridal),
        })
        .select('*, category:categories(*), images:product_images(*)')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      if (body.image_url && created) {
        const { data: imgRow } = await admin
          .from('product_images')
          .insert({
            product_id: created.id,
            image_url: String(body.image_url),
            alt_text: name,
            is_primary: true,
          })
          .select()
          .single();
        if (imgRow) created.images = [imgRow];
      }

      return NextResponse.json({ ok: true, product: created });
    }

    if (action === 'update_product') {
      const id = String(body.id || '');
      if (!UUID_RE.test(id)) {
        return NextResponse.json({ error: 'Cannot edit non-database demo item. Run seed.sql first.' }, { status: 400 });
      }
      const name = String(body.name || '').trim();
      const priceInr = Number(body.price_inr);
      if (!name || !Number.isFinite(priceInr) || priceInr <= 0) {
        return NextResponse.json({ error: 'Valid product name and positive INR price are required.' }, { status: 400 });
      }
      const { data, error } = await admin
        .from('products')
        .update({
          name,
          price_inr: priceInr,
          discount_price_inr: body.discount_price_inr ? Number(body.discount_price_inr) : null,
          stock_quantity: Math.max(0, Number(body.stock_quantity || 0)),
          is_active: body.is_active !== undefined ? Boolean(body.is_active) : true,
        })
        .eq('id', id)
        .select('*, category:categories(*), images:product_images(*)')
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true, product: data });
    }

    if (action === 'delete_product') {
      const id = String(body.id || '');
      if (!UUID_RE.test(id)) {
        return NextResponse.json({ error: 'Cannot delete demo item until database/seed.sql is applied.' }, { status: 400 });
      }
      const { error } = await admin.from('products').delete().eq('id', id);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true });
    }

    if (action === 'create_category') {
      const name = String(body.name || '').trim();
      if (!name) return NextResponse.json({ error: 'Category name required.' }, { status: 400 });
      const { data, error } = await admin
        .from('categories')
        .insert({
          name,
          slug: slugify(name),
          description: body.description || null,
          image_url: body.image_url || '/images/gallery-1.jpg',
          is_featured: true,
        })
        .select()
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true, category: data });
    }

    if (action === 'delete_category') {
      const id = String(body.id || '');
      if (!UUID_RE.test(id)) return NextResponse.json({ error: 'Invalid category ID.' }, { status: 400 });
      const { error } = await admin.from('categories').delete().eq('id', id);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true });
    }

    if (action === 'update_order_status') {
      const id = String(body.id || '');
      const order_status = String(body.order_status || '');
      if (!UUID_RE.test(id) || !VALID_ORDER_STATUSES.has(order_status)) {
        return NextResponse.json({ error: 'Valid order ID and order status are required.' }, { status: 400 });
      }
      const updatePayload: Record<string, unknown> = {
        order_status,
        tracking_number: body.tracking_number ? String(body.tracking_number) : null,
      };
      if ('shipping_carrier' in body) {
        updatePayload.shipping_carrier = body.shipping_carrier ? String(body.shipping_carrier) : null;
      }
      const { error } = await admin
        .from('orders')
        .update(updatePayload)
        .eq('id', id);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true });
    }

    if (action === 'create_coupon') {
      const code = String(body.code || '').trim().toUpperCase();
      if (!code) return NextResponse.json({ error: 'Coupon code required.' }, { status: 400 });
      const { data, error } = await admin
        .from('coupons')
        .insert({
          code,
          discount_type: body.discount_type === 'fixed' ? 'fixed' : 'percentage',
          discount_value: Number(body.discount_value || 10),
          min_order_inr: Number(body.min_order_inr || 0),
          is_active: true,
        })
        .select()
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true, coupon: data });
    }

    if (action === 'toggle_coupon') {
      const { id, is_active } = body;
      const { error } = await admin.from('coupons').update({ is_active: Boolean(is_active) }).eq('id', id);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true });
    }

    if (action === 'delete_coupon') {
      const { error } = await admin.from('coupons').delete().eq('id', body.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true });
    }

    if (action === 'toggle_review') {
      const { id, is_approved } = body;
      const { error } = await admin.from('reviews').update({ is_approved: Boolean(is_approved) }).eq('id', id);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true });
    }

    if (action === 'delete_review') {
      const { error } = await admin.from('reviews').delete().eq('id', body.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Unknown admin action.' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'Admin action failed.' }, { status: 500 });
  }
}
