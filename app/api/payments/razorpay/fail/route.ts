import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const razorpayOrderId = String(body.razorpay_order_id || '');
    const reason = body.reason ? String(body.reason) : 'Payment failed or cancelled';

    if (!razorpayOrderId) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const admin = createAdminSupabaseClient();
    if (admin) {
      const { data: payment } = await admin
        .from('payments')
        .select('id, order_id, status')
        .eq('razorpay_order_id', razorpayOrderId)
        .maybeSingle();

      if (payment && payment.status !== 'captured') {
        await admin
          .from('payments')
          .update({
            status: 'failed',
            raw_payload: { reason, failed_at: new Date().toISOString() },
          })
          .eq('id', payment.id);

        await admin
          .from('orders')
          .update({ payment_status: 'failed' })
          .eq('id', payment.order_id);
      }
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
