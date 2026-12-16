export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  display_order: number;
  is_featured: boolean;
}

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  alt_text: string | null;
  display_order: number;
  is_primary: boolean;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  variant_name: string;
  metal_finish: string | null;
  size_label: string | null;
  price_delta_inr: number;
  stock_quantity: number;
  sku_suffix: string | null;
}

export interface Product {
  id: string;
  category_id: string | null;
  category?: Category | null;
  name: string;
  slug: string;
  sku: string;
  short_description: string | null;
  description: string | null;
  price_inr: number;
  discount_price_inr: number | null;
  metal_type: string | null;
  purity: string | null;
  weight_grams: number | null;
  gemstones: string | null;
  collection_tag: string | null;
  stock_quantity: number;
  is_featured: boolean;
  is_new_arrival: boolean;
  is_best_seller: boolean;
  is_bridal: boolean;
  is_active: boolean;
  rating_avg: number;
  review_count: number;
  is_demo?: boolean;
  images?: ProductImage[];
  variants?: ProductVariant[];
}

export interface CartItem {
  productId: string;
  variantId?: string | null;
  name: string;
  slug: string;
  sku: string;
  variantName?: string | null;
  unitPriceInr: number;
  quantity: number;
  imageUrl: string;
  maxStock: number;
}

export interface Coupon {
  id: string;
  code: string;
  description: string | null;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_order_inr: number;
  max_discount_inr: number | null;
  is_active: boolean;
}

export interface Review {
  id: string;
  product_id: string;
  reviewer_name: string;
  rating: number;
  title: string | null;
  comment: string;
  is_verified_purchase: boolean;
  created_at: string;
}

export interface ShippingAddress {
  fullName: string;
  email: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface OrderRecord {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: ShippingAddress;
  subtotal_inr: number;
  discount_inr: number;
  shipping_inr: number;
  total_inr: number;
  coupon_code: string | null;
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded';
  order_status: 'pending' | 'confirmed' | 'crafted' | 'shipped' | 'delivered' | 'cancelled';
  tracking_number: string | null;
  shipping_carrier: string | null;
  created_at: string;
  order_items?: Array<{
    id: string;
    product_name: string;
    variant_name: string | null;
    unit_price_inr: number;
    quantity: number;
    total_price_inr: number;
    image_url: string | null;
  }>;
}
