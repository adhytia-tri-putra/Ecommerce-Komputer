import { createClient } from "@/lib/supabase/server";

import {
  mapStorefrontProduct,
  type StorefrontProductRow,
} from "./map-storefront-product";
import { type StorefrontProduct } from "./types";

type SellerProfileRow = {
  store_name: string | null;
  avatar_url: string | null;
};

export async function getStorefrontProducts(): Promise<StorefrontProduct[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("products")
    .select(
      "id, product_code, name, slug, description, price, stock, product_condition, seller_id, categories(name), product_images(path, is_primary, sort_order)",
    )
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error || !data || data.length === 0) {
    return [];
  }

  return (data as StorefrontProductRow[]).map(mapStorefrontProduct);
}

export async function getStorefrontProductBySlug(
  slug: string,
): Promise<StorefrontProduct | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("products")
    .select(
      "id, product_code, name, slug, description, price, stock, product_condition, seller_id, categories(name), product_images(path, is_primary, sort_order)",
    )
    .eq("is_active", true)
    .eq("slug", slug)
    .maybeSingle();

  if (error || !data) return null;

  const product = mapStorefrontProduct(data as StorefrontProductRow);

  if (!product.sellerId) return product;

  const { data: sellerProfile } = await supabase
    .from("seller_profiles")
    .select("store_name, avatar_url")
    .eq("user_id", product.sellerId)
    .maybeSingle();

  const seller = sellerProfile as SellerProfileRow | null;

  return {
    ...product,
    sellerName: seller?.store_name ?? "SetupLab Seller",
    sellerAvatarUrl: seller?.avatar_url ?? null,
  };
}
