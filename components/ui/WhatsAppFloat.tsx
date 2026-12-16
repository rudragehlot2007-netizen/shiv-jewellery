'use client';

import { MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl } from '@/lib/utilities/format';

export function WhatsAppFloat({ message }: { message?: string }) {
  const url = buildWhatsAppUrl(message);
  if (!url) return null;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="whatsapp-float"
      aria-label="Chat with SHIV JEWELRY on WhatsApp"
    >
      <MessageCircle size={20} color="var(--gold)" />
      <span style={{ fontSize: '0.76rem', letterSpacing: '0.12em', textTransform: 'uppercase', fontWeight: 600 }}>
        Concierge
      </span>
    </a>
  );
}
