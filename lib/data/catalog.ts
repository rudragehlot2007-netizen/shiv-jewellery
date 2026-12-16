import { createServerSupabaseClient } from '@/lib/supabase/server';
import { DEMO_CATEGORIES, DEMO_COUPONS, DEMO_PRODUCTS, DEMO_REVIEWS } from './demo-catalog';
import { Category, Coupon, Product, ProductImage, Review } from '@/types';

export interface CatalogResult {
  products: Product[];
  categories: Category[];
  usingDemoData: boolean;
}

function sortImages(images?: ProductImage[]): ProductImage[] | undefined {
  if (!images || images.length === 0) return images;
  return [...images].sort(
    (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.display_order - b.display_order
  );
}

export async function getCatalogData(): Promise<CatalogResult> {
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return {
        products: DEMO_PRODUCTS,
        categories: DEMO_CATEGORIES,
        usingDemoData: true,
      };
    }

    const [{ data: categoriesData, error: catError }, { data: productsData, error: prodError }] =
      await Promise.all([
        supabase.from('categories').select('*').order('display_order', { ascending: true }),
        supabase
          .from('products')
          .select('*, category:categories(*), images:product_images(*), variants:product_variants(*)')
          .eq('is_active', true)
          .order('created_at', { ascending: false }),
      ]);

    if (catError || prodError || !productsData || productsData.length === 0) {
      return {
        products: DEMO_PRODUCTS,
        categories: categoriesData && categoriesData.length > 0 ? categoriesData : DEMO_CATEGORIES,
        usingDemoData: true,
      };
    }

    const normalizedProducts: Product[] = productsData.map((p: Product) => ({
      ...p,
      price_inr: Number(p.price_inr),
      discount_price_inr: p.discount_price_inr ? Number(p.discount_price_inr) : null,
      weight_grams: p.weight_grams ? Number(p.weight_grams) : null,
      rating_avg: Number(p.rating_avg || 5),
      images: sortImages(p.images),
      variants: p.variants?.map((v) => ({
        ...v,
        price_delta_inr: Number(v.price_delta_inr || 0),
        stock_quantity: Number(v.stock_quantity || 0),
      })),
      is_demo: false,
    }));

    return {
      products: normalizedProducts,
      categories: categoriesData && categoriesData.length > 0 ? categoriesData : DEMO_CATEGORIES,
      usingDemoData: false,
    };
  } catch {
    return {
      products: DEMO_PRODUCTS,
      categories: DEMO_CATEGORIES,
      usingDemoData: true,
    };
  }
}

export async function getProductBySlug(slug: string): Promise<{
  product: Product | null;
  reviews: Review[];
  related: Product[];
  usingDemoData: boolean;
}> {
  const { products, usingDemoData } = await getCatalogData();
  const product = products.find((p) => p.slug === slug) ?? null;

  if (!product) {
    return { product: null, reviews: [], related: [], usingDemoData };
  }

  let reviews: Review[] = DEMO_REVIEWS.filter((r) => r.product_id === product.id);
  if (!usingDemoData) {
    try {
      const supabase = await createServerSupabaseClient();
      if (supabase) {
        const { data } = await supabase
          .from('reviews')
          .select('*')
          .eq('product_id', product.id)
          .eq('is_approved', true)
          .order('created_at', { ascending: false });
        if (data) {
          reviews = data as Review[];
        }
      }
    } catch {
      // Keep fallback reviews if table unavailable
    }
  }

  const related = products
    .filter((p) => p.id !== product.id && (p.category_id === product.category_id || p.collection_tag === product.collection_tag))
    .slice(0, 4);

  return { product, reviews, related, usingDemoData };
}

export async function validateCouponCode(code: string, subtotalInr: number): Promise<{
  valid: boolean;
  coupon?: Coupon;
  discountInr: number;
  message: string;
}> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) {
    return { valid: false, discountInr: 0, message: 'Enter a privilege code.' };
  }

  let coupon: (Coupon & { expires_at?: string | null; usage_limit?: number | null; used_count?: number }) | undefined;
  try {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from('coupons')
        .select('*')
        .eq('code', normalized)
        .eq('is_active', true)
        .maybeSingle();
      if (data) {
        coupon = {
          ...data,
          discount_value: Number(data.discount_value),
          min_order_inr: Number(data.min_order_inr || 0),
          max_discount_inr: data.max_discount_inr ? Number(data.max_discount_inr) : null,
          usage_limit: data.usage_limit ? Number(data.usage_limit) : null,
          used_count: Number(data.used_count || 0),
        };
      }
    }
  } catch {
    // Fallback to demo coupons
  }

  if (!coupon) {
    coupon = DEMO_COUPONS.find((c) => c.code === normalized && c.is_active);
  }

  if (!coupon) {
    return { valid: false, discountInr: 0, message: 'Invalid or expired privilege code.' };
  }

  if (coupon.expires_at && new Date(coupon.expires_at).getTime() < Date.now()) {
    return { valid: false, discountInr: 0, message: 'This privilege code has expired.' };
  }

  if (coupon.usage_limit !== null && coupon.usage_limit !== undefined && (coupon.used_count || 0) >= coupon.usage_limit) {
    return { valid: false, discountInr: 0, message: 'This privilege code has reached its redemption limit.' };
  }

  if (subtotalInr < coupon.min_order_inr) {
    return {
      valid: false,
      discountInr: 0,
      message: `Minimum order of ₹${coupon.min_order_inr.toLocaleString('en-IN')} required.`,
    };
  }

  let discountInr =
    coupon.discount_type === 'percentage'
      ? Math.round((subtotalInr * coupon.discount_value) / 100)
      : coupon.discount_value;

  if (coupon.max_discount_inr && discountInr > coupon.max_discount_inr) {
    discountInr = coupon.max_discount_inr;
  }

  return {
    valid: true,
    coupon,
    discountInr,
    message: `Applied ${coupon.code}: saved ₹${discountInr.toLocaleString('en-IN')}.`,
  };
}
