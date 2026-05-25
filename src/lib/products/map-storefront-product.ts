import { type ProductCondition } from "./conditions";
import { getProductImagePublicUrl, getProductImagePublicUrls, sortProductImages, type ProductImageRow } from "./images";
import { type StorefrontProduct } from "./types";

type ProductCategoryRelation = { name: string | null } | { name: string | null }[] | null;

export type StorefrontProductRow = {
  id: string;
  product_code: string | null;
  name: string;
  slug: string;
  description: string | null;
  price: string | number;
  stock: number;
  product_condition: ProductCondition | null;
  seller_id: string | null;
  categories: ProductCategoryRelation;
  product_images: ProductImageRow[] | null;
};

function getCategoryName(categories: ProductCategoryRelation) {
  const category = Array.isArray(categories) ? categories[0] : categories;
  return category?.name ?? "Tanpa Kategori";
}

export function mapStorefrontProduct(row: StorefrontProductRow): StorefrontProduct {
  const sortedImages = sortProductImages(row.product_images);
  const primaryImage = sortedImages[0];

  return {
    id: row.id,
    productCode: row.product_code,
    name: row.name,
    slug: row.slug,
    description: row.description,
    price: Number(row.price),
    stock: row.stock,
    productCondition: row.product_condition ?? "new",
    category: getCategoryName(row.categories),
    imageUrl: primaryImage ? getProductImagePublicUrl(primaryImage.path) : null,
    imageUrls: getProductImagePublicUrls(sortedImages),
    sellerId: row.seller_id,
    sellerName: null,
    sellerAvatarUrl: null,
  };
}
