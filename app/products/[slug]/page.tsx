import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getProductBySlug } from '@/lib/data/catalog';
import { ProductDetailClient } from '@/components/products/ProductDetailClient';
import { ProductCard } from '@/components/products/ProductCard';
import { getEffectivePrice } from '@/lib/utilities/format';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { product } = await getProductBySlug(slug);
  if (!product) return { title: 'Piece Not Found' };

  return {
    title: product.name,
    description: product.short_description || product.description || `${product.name} by SHIV JEWELRY.`,
    openGraph: {
      title: `${product.name} | SHIV JEWELRY`,
      description: product.short_description || '',
      images: product.images?.[0]?.image_url ? [{ url: product.images[0].image_url }] : undefined,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { product, reviews, related } = await getProductBySlug(slug);

  if (!product) notFound();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: product.sku,
    description: product.short_description || product.description,
    brand: { '@type': 'Brand', name: 'SHIV JEWELRY' },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      price: getEffectivePrice(product.price_inr, product.discount_price_inr),
      availability: product.stock_quantity > 0 ? 'https://schema.org/InStock' : 'https://schema.org/PreOrder',
    },
  };

  return (
    <div className="container section-pad">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <ProductDetailClient product={product} initialReviews={reviews} />

      {related.length > 0 && (
        <section style={{ marginTop: '5rem', paddingTop: '3.5rem', borderTop: '1px solid var(--gold-border)' }}>
          <div className="section-header">
            <span className="eyebrow">Pair With</span>
            <h2 className="section-title" style={{ fontSize: '2.2rem' }}>
              Complementary Creations
            </h2>
          </div>
          <div className="grid-products">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
