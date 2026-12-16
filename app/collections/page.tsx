import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getCatalogData } from '@/lib/data/catalog';

export const metadata: Metadata = {
  title: 'Luxury Collections',
  description: 'Curated Bridal, Floral, Heritage, Traditional, and Modern jewelry suites by SHIV JEWELRY.',
};

const CURATED_SUITES = [
  {
    title: 'The Bridal Trousseau',
    tag: 'Bridal',
    image: '/images/gallery-3.jpg',
    desc: 'Monumental polki and VVS diamond collars sculpted for the modern Indian bride.',
  },
  {
    title: 'Pushpa Floral Atelier',
    tag: 'Floral',
    image: '/images/gallery-2.jpg',
    desc: 'Articulated marquise diamond vines inspired by night-blooming jasmine.',
  },
  {
    title: 'Royal Heritage & Kundan',
    tag: 'Heritage',
    image: '/images/bangle-kundan.jpg',
    desc: '22K hallmarked gold, Bikaneri kundan, and Jaipur meenakari craftsmanship.',
  },
  {
    title: 'Contemporary Solitaires',
    tag: 'Modern',
    image: '/images/ring-solitaire.jpg',
    desc: 'Clean architectural silhouettes set with IGI-certified emerald and pear diamonds.',
  },
];

export default async function CollectionsPage() {
  const { categories } = await getCatalogData();

  return (
    <div className="container section-pad">
      <div className="section-header centered">
        <span className="eyebrow">SHIV JEWELRY Suites</span>
        <h1 className="section-title">Curated Luxury Collections</h1>
        <p className="section-subtitle">
          Each collection embodies a distinct chapter of Indian goldsmithing and contemporary diamond artistry.
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: '1.75rem',
          marginBottom: '4.5rem',
        }}
      >
        {CURATED_SUITES.map((suite) => (
          <Link
            key={suite.tag}
            href={`/products?tag=${suite.tag}`}
            className="luxury-card"
            style={{ display: 'flex', flexDirection: 'column' }}
          >
            <div className="product-media" style={{ aspectRatio: '4 / 4.4' }}>
              <img src={suite.image} alt={suite.title} />
            </div>
            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.6rem', flex: 1 }}>
              <span className="eyebrow">{suite.tag}</span>
              <h2 className="font-serif" style={{ fontSize: '1.65rem' }}>
                {suite.title}
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', flex: 1 }}>{suite.desc}</p>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--champagne)', fontSize: '0.78rem', letterSpacing: '0.16em', textTransform: 'uppercase', marginTop: '0.4rem' }}>
                Explore Suite <ArrowRight size={14} />
              </span>
            </div>
          </Link>
        ))}
      </div>

      <div className="section-header">
        <span className="eyebrow">By Category</span>
        <h2 className="section-title" style={{ fontSize: '2.2rem' }}>Browse by Form</h2>
      </div>
      <div className="grid-categories">
        {categories.map((cat) => (
          <Link key={cat.id} href={`/products?category=${cat.slug}`} className="luxury-card" style={{ padding: '1.25rem' }}>
            <h3 className="font-serif" style={{ fontSize: '1.35rem', color: 'var(--champagne)' }}>{cat.name}</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.84rem', marginTop: '0.4rem' }}>
              {cat.description}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
