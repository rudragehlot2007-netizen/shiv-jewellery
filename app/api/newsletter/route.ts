import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email || '').trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please provide a valid email address.' }, { status: 400 });
    }

    const admin = createAdminSupabaseClient();
    if (admin) {
      const { error } = await admin
        .from('newsletter_subscribers')
        .upsert({ email, is_active: true }, { onConflict: 'email' });

      if (error && !error.message.includes('relation')) {
        return NextResponse.json({ error: 'Could not complete subscription.' }, { status: 500 });
      }
    }

    return NextResponse.json({
      ok: true,
      message: 'Welcome to the SHIV JEWELRY Private Circle.',
    });
  } catch {
    return NextResponse.json({ error: 'Unexpected server error.' }, { status: 500 });
  }
}
