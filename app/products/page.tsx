import type { Metadata } from 'next';
import { getCatalogData } from '@/lib/data/catalog';
import { CatalogExplorer } from '@/components/products/CatalogExplorer';

export const metadata: Metadata = {
  title: 'Fine Jewelry Catalogue',
  description: 'Explore BIS 916 gold necklaces, bridal polki haars, diamond rings, chandbalis, and kadas at SHIV JEWELRY.',
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; tag?: string; filter?: string; focus?: string }>;
}) {
  const params = await searchParams;
  const { products, categories, usingDemoData } = await getCatalogData();

  return (
    <CatalogExplorer
      products={products}
      categories={categories}
      initialCategory={params.category || 'all'}
      initialTag={params.tag || 'all'}
      initialFilter={params.filter || 'all'}
      focusSearch={params.focus === 'search'}
      usingDemoData={usingDemoData}
    />
  );
}
