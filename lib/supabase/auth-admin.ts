import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

export async function verifyAdminUser(): Promise<{
  isAdmin: boolean;
  email: string | null;
  userId: string | null;
}> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return { isAdmin: false, email: null, userId: null };

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { isAdmin: false, email: null, userId: null };

  const adminEmails = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (user.email && adminEmails.includes(user.email.toLowerCase())) {
    return { isAdmin: true, email: user.email, userId: user.id };
  }

  const adminClient = createAdminSupabaseClient();
  if (adminClient) {
    const { data: profile } = await adminClient
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (profile?.role === 'admin') {
      return { isAdmin: true, email: user.email ?? null, userId: user.id };
    }
  }

  return { isAdmin: false, email: user.email ?? null, userId: user.id };
}
