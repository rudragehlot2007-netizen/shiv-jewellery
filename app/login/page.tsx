'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Lock, Mail } from 'lucide-react';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/account';

  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      const supabase = createClient();

      if (mode === 'login') {
        const { error: signInErr } = await supabase.auth.signInWithPassword({ email, password });
        if (signInErr) throw signInErr;
        router.push(nextPath);
        router.refresh();
      } else if (mode === 'register') {
        const { error: signUpErr } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName } },
        });
        if (signUpErr) throw signUpErr;
        setMessage('Account created. Please check your email to confirm your address.');
      } else {
        const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth/callback?next=/account`,
        });
        if (resetErr) throw resetErr;
        setMessage('Password recovery link sent to your email.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}` },
      });
    } catch {
      setError('Google login is not configured on this Supabase project yet.');
    }
  };

  return (
    <div className="luxury-card" style={{ maxWidth: 460, marginInline: 'auto', padding: '2.25rem' }}>
      <span className="eyebrow">SHIV JEWELRY Vault Access</span>
      <h1 className="section-title" style={{ fontSize: '2.1rem', marginTop: '0.4rem', marginBottom: '1.5rem' }}>
        {mode === 'login' ? 'Sign In' : mode === 'register' ? 'Create Account' : 'Recover Password'}
      </h1>

      <form onSubmit={handleAuth} style={{ display: 'grid', gap: '0.9rem' }}>
        {mode === 'register' && (
          <input
            required
            placeholder="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="input-luxury"
          />
        )}
        <input
          required
          type="email"
          placeholder="Email Address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="input-luxury"
        />
        {mode !== 'reset' && (
          <input
            required
            type="password"
            placeholder="Password"
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-luxury"
          />
        )}

        {error && <p style={{ color: 'var(--danger)', fontSize: '0.84rem' }}>{error}</p>}
        {message && <p style={{ color: 'var(--success)', fontSize: '0.84rem' }}>{message}</p>}

        <button type="submit" className="btn btn-gold" disabled={loading}>
          <Lock size={15} />
          {loading
            ? 'Please wait...'
            : mode === 'login'
              ? 'Enter Vault'
              : mode === 'register'
                ? 'Create Account'
                : 'Send Reset Link'}
        </button>
      </form>

      {mode === 'login' && (
        <button
          type="button"
          onClick={handleGoogleLogin}
          className="btn btn-outline"
          style={{ width: '100%', marginTop: '0.85rem' }}
        >
          <Mail size={15} /> Continue with Google
        </button>
      )}

      <div
        style={{
          marginTop: '1.5rem',
          paddingTop: '1rem',
          borderTop: '1px solid var(--gold-border)',
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '0.8rem',
          color: 'var(--text-muted)',
        }}
      >
        {mode !== 'login' ? (
          <button type="button" onClick={() => setMode('login')} style={{ color: 'var(--champagne)' }}>
            Back to Sign In
          </button>
        ) : (
          <button type="button" onClick={() => setMode('register')} style={{ color: 'var(--champagne)' }}>
            Create an Account
          </button>
        )}
        {mode !== 'reset' && (
          <button type="button" onClick={() => setMode('reset')}>
            Forgot Password?
          </button>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="container section-pad">
      <Suspense fallback={<p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</p>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
