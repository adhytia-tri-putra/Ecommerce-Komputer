import type { ProductCondition } from "./conditions";

export type StorefrontProduct = {
  id: string;
  productCode: string | null;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  stock: number;
  productCondition: ProductCondition;
  category: string;
  imageUrl: string | null;
  imageUrls: string[];
  sellerId: string | null;
  sellerName: string | null;
  sellerAvatarUrl: string | null;
};
