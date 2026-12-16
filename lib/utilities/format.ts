export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getEffectivePrice(price: number, discountPrice?: number | null): number {
  if (discountPrice !== null && discountPrice !== undefined && discountPrice > 0 && discountPrice < price) {
    return discountPrice;
  }
  return price;
}

export function getDiscountPercent(price: number, discountPrice?: number | null): number | null {
  if (!discountPrice || discountPrice >= price) return null;
  return Math.round(((price - discountPrice) / price) * 100);
}

export function buildWhatsAppUrl(message?: string): string | null {
  const rawNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/[^0-9]/g, '');
  if (!rawNumber) return null;
  const text = encodeURIComponent(
    message ||
      'Namaste SHIV JEWELRY, I would like to enquire about your fine jewelry collection.'
  );
  return `https://wa.me/${rawNumber}?text=${text}`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}
