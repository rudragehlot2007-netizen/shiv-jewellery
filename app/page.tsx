import Link from 'next/link';
import { ArrowRight, Award, Gem, ShieldCheck, Sparkles, Star } from 'lucide-react';
import { getCatalogData } from '@/lib/data/catalog';
import { DEMO_REVIEWS } from '@/lib/data/demo-catalog';
import { ProductCard } from '@/components/products/ProductCard';
import { JewelryScrollCanvas } from '@/components/animations/JewelryScrollCanvas';
import { HeroScrollExperience } from '@/components/animations/HeroScrollExperience';
import { HomeGsapChoreography } from '@/components/animations/HomeGsapChoreography';
import { NewsletterSection } from '@/components/layout/NewsletterSection';

export default async function HomePage() {
  const { products, categories, usingDemoData } = await getCatalogData();

  const signatureProducts = products.filter((p) => p.is_featured).slice(0, 4);
  const newArrivals = products.filter((p) => p.is_new_arrival).slice(0, 4);
  const bestSellers = products.filter((p) => p.is_best_seller).slice(0, 4);
  const bridalProducts = products.filter((p) => p.is_bridal).slice(0, 4);

  return (
    <HomeGsapChoreography>
      {/* 3. Full-Screen Cinematic 240-Frame Bridal Hero Experience */}
      <HeroScrollExperience />

      {usingDemoData && (
        <div
          style={{
            background: '#120f0a',
            borderBottom: '1px solid var(--gold-border)',
            padding: '0.6rem 1rem',
            textAlign: 'center',
            fontSize: '0.78rem',
            color: 'var(--text-muted)',
          }}
        >
          Displaying curated demonstration inventory. Run <code style={{ color: 'var(--champagne)' }}>database/schema.sql</code> and <code style={{ color: 'var(--champagne)' }}>database/seed.sql</code> in Supabase to connect live inventory.
        </div>
      )}

      {/* 4. Featured Jewelry Categories */}
      <section id="collections-start" className="section-pad">
        <div className="container">
          <div className="section-header centered" data-reveal>
            <span className="eyebrow">Curated Categories</span>
            <h2 className="section-title">The SHIV JEWELRY Collections</h2>
            <p className="section-subtitle">
              From royal bridal haars to architectural solitaire rings, explore each discipline of our atelier.
            </p>
          </div>

          <div className="grid-categories" data-stagger-grid>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/products?category=${cat.slug}`}
                className="luxury-card"
                data-animate="card"
                style={{ display: 'flex', flexDirection: 'column' }}
              >
                <div className="product-media" style={{ aspectRatio: '1 / 1.1' }}>
                  <img src={cat.image_url || '/images/gallery-1.jpg'} alt={cat.name} loading="lazy" />
                </div>
                <div style={{ padding: '1rem 1.15rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="font-serif" style={{ fontSize: '1.25rem', color: 'var(--champagne)' }}>
                    {cat.name}
                  </span>
                  <ArrowRight size={15} color="var(--gold)" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Brand Introduction & Story */}
      <section
        className="section-pad"
        style={{ background: 'var(--bg-charcoal)', borderBlock: '1px solid var(--gold-border)' }}
      >
        <div
          className="container"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '3.5rem',
            alignItems: 'center',
          }}
        >
          <div style={{ borderRadius: '14px', overflow: 'hidden', border: '1px solid var(--gold-border-strong)' }} data-reveal data-parallax-y="-12">
            <img src="/images/necklace-heritage.jpg" alt="SHIV JEWELRY Craftsmanship" style={{ width: '100%', height: 'auto' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }} data-reveal>
            <span className="eyebrow">The Maison &amp; Heritage</span>
            <h2 className="section-title">Born of Indian Royalty, Refined for Today.</h2>
            <p style={{ color: 'var(--text-muted)' }}>
              At SHIV JEWELRY, every jewel begins as a hand-painted gouache study before our fourth-generation goldsmiths forge 22K gold and hand-set uncut polki and VVS diamonds.
            </p>
            <p style={{ color: 'var(--text-muted)' }}>
              We bridge ceremonial grandeur with effortless weight distribution—creating heirlooms meant to be worn, celebrated, and passed forward.
            </p>
            <div>
              <Link href="/collections" className="btn btn-outline">
                Discover Our Heritage
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Signature Jewelry Products */}
      <section className="section-pad">
        <div className="container">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              flexWrap: 'wrap',
              gap: '1rem',
              marginBottom: '2.5rem',
            }}
            data-reveal
          >
            <div>
              <span className="eyebrow">Signature Creations</span>
              <h2 className="section-title" style={{ marginTop: '0.5rem' }}>
                Iconic Atelier Pieces
              </h2>
            </div>
            <Link href="/products" className="btn btn-outline btn-sm">
              View All Pieces <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid-products" data-stagger-grid>
            {signatureProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 7. Scroll-Controlled 3D Jewelry Animation 1: Floral Necklace (240 frames) */}
      <JewelryScrollCanvas
        sequence="floral"
        eyebrow="Interactive Atelier Study • I"
        title="Pushpa Floral Necklace: Deconstructed"
        description="Scroll to witness 240 frames of precision engineering—every marquise diamond petal and pear-cut drop unclasps in mid-air before reassembling into seamless 18K champagne gold harmony."
        ctaHref="/products/pushpa-marquise-floral-diamond-necklace"
        ctaLabel="Acquire Floral Edition"
      />

      {/* 8. New Arrivals */}
      <section className="section-pad">
        <div className="container">
          <div className="section-header" data-reveal>
            <span className="eyebrow">Just Unveiled</span>
            <h2 className="section-title">New Arrivals</h2>
          </div>
          <div className="grid-products" data-stagger-grid>
            {newArrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 9. Best-Selling Products */}
      <section className="section-pad" style={{ background: 'var(--bg-charcoal)', borderTop: '1px solid var(--gold-border)' }}>
        <div className="container">
          <div className="section-header" data-reveal>
            <span className="eyebrow">Collector Favorites</span>
            <h2 className="section-title">Most Coveted Creations</h2>
          </div>
          <div className="grid-products" data-stagger-grid>
            {bestSellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 10. Craftsmanship & Quality */}

      <section className="section-pad" style={{ borderBottom: '1px solid var(--gold-border)' }}>
        <div className="container">
          <div className="section-header centered" data-reveal>
            <span className="eyebrow">The SHIV Standard</span>
            <h2 className="section-title">Uncompromising Provenance</h2>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '1.5rem',
            }}
            data-stagger-grid
          >
            {[
              {
                icon: ShieldCheck,
                title: 'BIS 916 Hallmarked',
                desc: 'Every 22K and 18K gold creation carries official BIS hallmarking and HUID traceability.',
              },
              {
                icon: Gem,
                title: 'IGI & GIA Diamonds',
                desc: 'Conflict-free VVS-EF diamonds accompanied by independent gemological dossiers.',
              },
              {
                icon: Award,
                title: 'Master Karigar Craft',
                desc: 'Hand-forged in small numbered editions by fourth-generation Indian artisans.',
              },
              {
                icon: Sparkles,
                title: 'Lifetime Atelier Care',
                desc: 'Complimentary annual ultrasonic polishing, prong inspection, and insured transit.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="luxury-card" data-animate="card" style={{ padding: '1.75rem' }}>
                  <Icon size={24} color="var(--gold)" style={{ marginBottom: '1rem' }} />
                  <h3 className="font-serif" style={{ fontSize: '1.35rem', marginBottom: '0.5rem' }}>
                    {item.title}
                  </h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 11. Bridal Jewelry Showcase */}
      <section className="section-pad">
        <div className="container">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              flexWrap: 'wrap',
              gap: '1rem',
              marginBottom: '2.5rem',
            }}
            data-reveal
          >
            <div>
              <span className="eyebrow">Trousseau &amp; Muhurat</span>
              <h2 className="section-title" style={{ marginTop: '0.5rem' }}>
                The Bridal Vault
              </h2>
            </div>
            <Link href="/products?tag=Bridal" className="btn btn-gold btn-sm">
              Explore Bridal Suite
            </Link>
          </div>
          <div className="grid-products" data-stagger-grid>
            {bridalProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 12. Customer Testimonials */}
      <section className="section-pad" style={{ background: 'var(--bg-charcoal)', borderTop: '1px solid var(--gold-border)' }}>
        <div className="container">
          <div className="section-header centered" data-reveal>
            <span className="eyebrow">Patron Reflections</span>
            <h2 className="section-title">Cherished Across Celebrations</h2>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '1.5rem',
            }}
            data-stagger-grid
          >
            {DEMO_REVIEWS.map((review) => (
              <div key={review.id} className="luxury-card" data-animate="card" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div style={{ display: 'flex', gap: '0.25rem' }}>
                  {Array.from({ length: review.rating }).map((_, idx) => (
                    <Star key={idx} size={14} fill="var(--gold)" color="var(--gold)" />
                  ))}
                </div>
                <h3 className="font-serif" style={{ fontSize: '1.3rem' }}>{review.title}</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', flex: 1 }}>
                  &ldquo;{review.comment}&rdquo;
                </p>
                <div style={{ fontSize: '0.78rem', color: 'var(--champagne)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                  {review.reviewer_name} • Verified Patron
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 13. Newsletter Subscription */}
      <NewsletterSection />
    </HomeGsapChoreography>
  );
}
