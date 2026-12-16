'use client';

import { useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';

export function NewsletterSection() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus('loading');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Subscription failed');
      setStatus('success');
      setMessage(data.message || 'Welcome to the SHIV JEWELRY Private Circle.');
      setEmail('');
    } catch (err) {
      setStatus('error');
      setMessage(err instanceof Error ? err.message : 'Unable to subscribe right now.');
    }
  };

  return (
    <section
      className="section-pad"
      style={{
        background: 'radial-gradient(circle at 50% 0%, rgba(212, 175, 55, 0.12), transparent 65%), #0b0a09',
        borderTop: '1px solid var(--gold-border)',
      }}
    >
      <div className="container" style={{ maxWidth: 740, textAlign: 'center' }} data-reveal>
        <span className="eyebrow">Private Salon Invitations</span>
        <h2 className="section-title" style={{ marginTop: '0.75rem' }}>
          Enter the SHIV JEWELRY Vault
        </h2>
        <p style={{ color: 'var(--text-muted)', marginTop: '0.85rem', marginBottom: '2rem' }}>
          Receive early access to numbered bridal suites, bespoke trunk shows across Mumbai, Delhi &amp; Udaipur, and private collector previews.
        </p>

        <form
          onSubmit={handleSubmit}
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.75rem',
            justifyContent: 'center',
          }}
        >
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email address"
            className="input-luxury"
            style={{ maxWidth: 380 }}
            aria-label="Email address for newsletter"
          />
          <button type="submit" className="btn btn-gold" disabled={status === 'loading'}>
            {status === 'loading' ? 'Joining...' : 'Join Private Circle'}
            <ArrowRight size={15} />
          </button>
        </form>

        {message && (
          <p
            style={{
              marginTop: '1rem',
              fontSize: '0.85rem',
              color: status === 'success' ? 'var(--success)' : 'var(--danger)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            {status === 'success' && <CheckCircle2 size={15} />}
            {message}
          </p>
        )}
      </div>
    </section>
  );
}
