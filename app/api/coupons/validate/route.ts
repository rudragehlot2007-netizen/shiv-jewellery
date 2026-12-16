import { NextResponse } from 'next/server';
import { validateCouponCode } from '@/lib/data/catalog';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const code = String(body.code || '');
    const subtotalInr = Number(body.subtotalInr || 0);

    if (!code || subtotalInr <= 0) {
      return NextResponse.json({ valid: false, message: 'Invalid request.' }, { status: 400 });
    }

    const result = await validateCouponCode(code, subtotalInr);
    return NextResponse.json(result, { status: result.valid ? 200 : 400 });
  } catch {
    return NextResponse.json({ valid: false, message: 'Unable to validate coupon.' }, { status: 500 });
  }
}
