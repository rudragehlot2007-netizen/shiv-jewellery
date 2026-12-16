import { NextResponse } from 'next/server';
import { verifyRazorpaySignature } from '@/lib/payments/razorpay';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const razorpayOrderId = String(body.razorpay_order_id || '');
    const razorpayPaymentId = String(body.razorpay_payment_id || '');
    const razorpaySignature = String(body.razorpay_signature || '');
    const orderNumber = String(body.orderNumber || '');

    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return NextResponse.json({ error: 'Missing payment verification fields.' }, { status: 400 });
    }

    const isValid = verifyRazorpaySignature({
      orderId: razorpayOrderId,
      paymentId: razorpayPaymentId,
      signature: razorpaySignature,
    });

    if (!isValid) {
      return NextResponse.json({ error: 'Payment signature verification failed.' }, { status: 400 });
    }

    const admin = createAdminSupabaseClient();
    if (admin) {
      // Idempotency check to prevent duplicate processing
      const { data: existingPayment } = await admin
        .from('payments')
        .select('id, order_id, status')
        .eq('razorpay_order_id', razorpayOrderId)
        .maybeSingle();

      if (existingPayment) {
        if (existingPayment.status === 'captured') {
          return NextResponse.json({ verified: true, orderNumber, alreadyProcessed: true });
        }

        await admin
          .from('payments')
          .update({
            razorpay_payment_id: razorpayPaymentId,
            razorpay_signature: razorpaySignature,
            status: 'captured',
          })
          .eq('id', existingPayment.id);

        const { data: orderRow } = await admin
          .from('orders')
          .update({
            payment_status: 'paid',
            order_status: 'confirmed',
          })
          .eq('id', existingPayment.order_id)
          .select('id, coupon_code, user_id')
          .single();

        // Decrement stock for ordered items
        const { data: items } = await admin
          .from('order_items')
          .select('product_id, variant_id, quantity')
          .eq('order_id', existingPayment.order_id);

        if (items) {
          for (const item of items) {
            if (item.product_id) {
              const { data: prod } = await admin
                .from('products')
                .select('stock_quantity')
                .eq('id', item.product_id)
                .maybeSingle();
              if (prod) {
                await admin
                  .from('products')
                  .update({ stock_quantity: Math.max(0, Number(prod.stock_quantity) - item.quantity) })
                  .eq('id', item.product_id);
              }
            }
            if (item.variant_id) {
              const { data: variant } = await admin
                .from('product_variants')
                .select('stock_quantity')
                .eq('id', item.variant_id)
                .maybeSingle();
              if (variant) {
                await admin
                  .from('product_variants')
                  .update({ stock_quantity: Math.max(0, Number(variant.stock_quantity) - item.quantity) })
                  .eq('id', item.variant_id);
              }
            }
          }
        }

        // Increment coupon used_count if applied
        if (orderRow?.coupon_code) {
          const { data: couponRow } = await admin
            .from('coupons')
            .select('id, used_count')
            .eq('code', orderRow.coupon_code)
            .maybeSingle();
          if (couponRow) {
            await admin
              .from('coupons')
              .update({ used_count: Number(couponRow.used_count || 0) + 1 })
              .eq('id', couponRow.id);
          }
        }

        // Clear persisted database cart if user was signed in
        if (orderRow?.user_id) {
          const { data: userCart } = await admin
            .from('carts')
            .select('id')
            .eq('user_id', orderRow.user_id)
            .maybeSingle();
          if (userCart) {
            await admin.from('cart_items').delete().eq('cart_id', userCart.id);
          }
        }
      }
    }

    return NextResponse.json({
      verified: true,
      orderNumber,
      paymentId: razorpayPaymentId,
    });
  } catch (err) {
    console.error('Verify Razorpay error:', err);
    return NextResponse.json({ error: 'Unable to verify payment.' }, { status: 500 });
  }
}
