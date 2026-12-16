import { NextResponse } from 'next/server';
import { getCatalogData, validateCouponCode } from '@/lib/data/catalog';
import { getEffectivePrice } from '@/lib/utilities/format';
import { getRazorpayClient } from '@/lib/payments/razorpay';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { CartItem, ShippingAddress } from '@/types';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const items = (body.items || []) as CartItem[];
    const shippingAddress = body.shippingAddress as ShippingAddress;
    const couponCode = body.couponCode ? String(body.couponCode).trim().toUpperCase() : null;

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'Your vault bag is empty.' }, { status: 400 });
    }

    if (
      !shippingAddress?.fullName ||
      !shippingAddress?.email ||
      !shippingAddress?.phone ||
      !shippingAddress?.line1 ||
      !shippingAddress?.city ||
      !shippingAddress?.state ||
      !shippingAddress?.postalCode
    ) {
      return NextResponse.json({ error: 'Please complete all required shipping fields.' }, { status: 400 });
    }

    const razorpay = getRazorpayClient();
    if (!razorpay) {
      return NextResponse.json(
        {
          error:
            'Razorpay credentials are not configured. Set NEXT_PUBLIC_RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env.local to enable live payments.',
          code: 'RAZORPAY_NOT_CONFIGURED',
        },
        { status: 503 }
      );
    }

    // Recompute authoritative prices & verify stock on the server
    const { products } = await getCatalogData();
    let subtotalInr = 0;
    const verifiedItems: Array<{
      productId: string;
      variantId: string | null;
      productName: string;
      variantName: string | null;
      sku: string;
      unitPriceInr: number;
      quantity: number;
      totalPriceInr: number;
      imageUrl: string;
    }> = [];

    for (const item of items) {
      const product = products.find((p) => p.id === item.productId || p.slug === item.slug);
      if (!product) {
        return NextResponse.json({ error: `Product not found: ${item.name}` }, { status: 400 });
      }
      const variant = item.variantId
        ? product.variants?.find((v) => v.id === item.variantId)
        : undefined;

      const availableStock = variant ? variant.stock_quantity : product.stock_quantity;
      const parsedQty = Math.floor(Number(item.quantity || 1));
      const qty = Math.max(1, Math.min(10, Number.isFinite(parsedQty) ? parsedQty : 1));

      if (availableStock <= 0) {
        return NextResponse.json(
          { error: `"${product.name}" is currently out of stock.` },
          { status: 400 }
        );
      }
      if (qty > availableStock) {
        return NextResponse.json(
          { error: `Only ${availableStock} unit(s) available for "${product.name}".` },
          { status: 400 }
        );
      }

      const unitPrice =
        getEffectivePrice(product.price_inr, product.discount_price_inr) +
        (variant?.price_delta_inr || 0);
      const lineTotal = unitPrice * qty;
      subtotalInr += lineTotal;

      verifiedItems.push({
        productId: product.id,
        variantId: variant?.id ?? null,
        productName: product.name,
        variantName: variant?.variant_name ?? item.variantName ?? null,
        sku: product.sku,
        unitPriceInr: unitPrice,
        quantity: qty,
        totalPriceInr: lineTotal,
        imageUrl: product.images?.[0]?.image_url || '/images/gallery-1.jpg',
      });
    }

    let discountInr = 0;
    let appliedCoupon: string | null = null;
    if (couponCode) {
      const couponRes = await validateCouponCode(couponCode, subtotalInr);
      if (!couponRes.valid) {
        return NextResponse.json({ error: couponRes.message }, { status: 400 });
      }
      discountInr = couponRes.discountInr;
      appliedCoupon = couponCode;
    }

    const shippingInr = 0; // Complimentary insured armored delivery across India
    const totalInr = Math.max(1, subtotalInr - discountInr + shippingInr);
    const orderNumber = `SJ-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    const rzpOrder = await razorpay.orders.create({
      amount: Math.round(totalInr * 100), // paise
      currency: 'INR',
      receipt: orderNumber,
      notes: {
        brand: 'SHIV JEWELRY',
        customer_email: shippingAddress.email,
      },
    });

    const supabaseUserClient = await createServerSupabaseClient();
    const userRes = supabaseUserClient ? await supabaseUserClient.auth.getUser() : { data: { user: null } };
    const userId = userRes.data.user?.id ?? null;

    const admin = createAdminSupabaseClient();
    let dbOrderId: string | null = null;

    if (admin) {
      const { data: insertedOrder, error: orderErr } = await admin
        .from('orders')
        .insert({
          order_number: orderNumber,
          user_id: userId,
          customer_name: shippingAddress.fullName,
          customer_email: shippingAddress.email,
          customer_phone: shippingAddress.phone,
          shipping_address: shippingAddress,
          subtotal_inr: subtotalInr,
          discount_inr: discountInr,
          shipping_inr: shippingInr,
          total_inr: totalInr,
          coupon_code: appliedCoupon,
          payment_status: 'pending',
          order_status: 'pending',
        })
        .select('id')
        .single();

      if (orderErr || !insertedOrder) {
        console.error('Failed to insert order:', orderErr);
        return NextResponse.json({ error: 'Unable to record order in database.' }, { status: 500 });
      }

      dbOrderId = insertedOrder.id;

      const { error: itemsErr } = await admin.from('order_items').insert(
        verifiedItems.map((vi) => ({
          order_id: insertedOrder.id,
          product_id: UUID_RE.test(vi.productId) ? vi.productId : null,
          variant_id: vi.variantId && UUID_RE.test(vi.variantId) ? vi.variantId : null,
          product_name: vi.productName,
          variant_name: vi.variantName,
          sku: vi.sku,
          unit_price_inr: vi.unitPriceInr,
          quantity: vi.quantity,
          total_price_inr: vi.totalPriceInr,
          image_url: vi.imageUrl,
        }))
      );

      if (itemsErr) {
        console.error('Failed to insert order items:', itemsErr);
        return NextResponse.json({ error: 'Unable to record order items.' }, { status: 500 });
      }

      const { error: paymentErr } = await admin.from('payments').insert({
        order_id: insertedOrder.id,
        provider: 'razorpay',
        razorpay_order_id: rzpOrder.id,
        amount_inr: totalInr,
        currency: 'INR',
        status: 'created',
      });

      if (paymentErr) {
        console.error('Failed to insert payment record:', paymentErr);
        return NextResponse.json({ error: 'Unable to record payment session.' }, { status: 500 });
      }
    }

    return NextResponse.json({
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      orderNumber,
      dbOrderId,
      totalInr,
    });
  } catch (err) {
    console.error('Create Razorpay order error:', err);
    return NextResponse.json(
      { error: 'Unable to initiate payment order. Please try again.' },
      { status: 500 }
    );
  }
}
