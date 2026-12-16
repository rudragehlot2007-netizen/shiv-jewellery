import type { MetadataRoute } from 'next';
import { getCatalogData } from '@/lib/data/catalog';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://shivjewelry.in';
  const { products } = await getCatalogData();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: '2026-12-14', changeFrequency: 'weekly', priority: 1 },
    { url: `${baseUrl}/products`, lastModified: '2026-12-14', changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/collections`, lastModified: '2026-12-14', changeFrequency: 'weekly', priority: 0.85 },
    { url: `${baseUrl}/track`, lastModified: '2026-12-14', changeFrequency: 'monthly', priority: 0.5 },
  ];

  const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${baseUrl}/products/${p.slug}`,
    lastModified: '2026-12-14',
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  return [...staticRoutes, ...productRoutes];
}
