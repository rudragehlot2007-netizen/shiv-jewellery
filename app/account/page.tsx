import { Suspense } from 'react';
import { getCatalogData } from '@/lib/data/catalog';
import { AccountClient } from '@/components/account/AccountClient';

export default async function AccountPage() {
  const { products } = await getCatalogData();

  return (
    <Suspense fallback={<div className="container section-pad"><p style={{ color: 'var(--text-muted)' }}>Loading your vault...</p></div>}>
      <AccountClient catalogProducts={products} />
    </Suspense>
  );
}
