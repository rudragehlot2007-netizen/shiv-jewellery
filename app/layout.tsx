import type { Metadata } from 'next';
import { Cormorant_Garamond, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { StoreProvider } from '@/components/shopping/StoreProvider';
import { AnnouncementBar } from '@/components/layout/AnnouncementBar';
import { Header } from '@/components/navigation/Header';
import { Footer } from '@/components/layout/Footer';
import { WhatsAppFloat } from '@/components/ui/WhatsAppFloat';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-serif',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://shivjewelry.in';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'SHIV JEWELRY | Luxury Gold, Polki & Diamond Atelier India',
    template: '%s | SHIV JEWELRY',
  },
  description:
    'Discover SHIV JEWELRY — BIS 916 hallmarked gold, uncut polki bridal haars, and IGI-certified diamond jewelry crafted in India.',
  keywords: [
    'SHIV JEWELRY',
    'luxury Indian jewelry',
    'bridal polki necklace',
    '22K hallmarked gold',
    'diamond necklace India',
  ],
  openGraph: {
    title: 'SHIV JEWELRY — Timeless Indian Luxury Jewelry',
    description:
      'Bespoke 22K gold, uncut polki, and certified diamond creations sculpted for generations.',
    type: 'website',
    locale: 'en_IN',
    siteName: 'SHIV JEWELRY',
    images: [{ url: '/images/gallery-3.jpg', width: 1200, height: 1500, alt: 'SHIV JEWELRY Bridal Haar' }],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${cormorant.variable} ${jakarta.variable}`}>
      <body>
        <StoreProvider>
          <AnnouncementBar />
          <Header />
          <main style={{ flex: 1 }}>{children}</main>
          <Footer />
          <WhatsAppFloat />
        </StoreProvider>
      </body>
    </html>
  );
}
