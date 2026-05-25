import Link from "next/link";
import { Monitor } from "lucide-react";

import { NavbarClient } from "@/components/navbar/navbar-client";
import { WishlistButton } from "@/components/storefront/wishlist-button";
import { formatCurrency } from "@/lib/formatters";
import { getProductConditionLabel, type ProductCondition } from "@/lib/products/conditions";
import { getProductImagePublicUrl, sortProductImages } from "@/lib/products/images";
import { getCurrentUserProfileSummary } from "@/lib/user/get-current-user-profile-summary";
import { createClient } from "@/lib/supabase/server";

type WishlistRow = {
  id: string;
  products:
    | {
        id: string;
        name: string;
        slug: string;
        price: string | number;
        stock: number;
        product_condition: ProductCondition | null;
        categories: { name: string | null } | { name: string | null }[] | null;
        product_images: { path: string; is_primary: boolean; sort_order: number | null }[] | null;
      }
    | {
        id: string;
        name: string;
        slug: string;
        price: string | number;
        stock: number;
        product_condition: ProductCondition | null;
        categories: { name: string | null } | { name: string | null }[] | null;
        product_images: { path: string; is_primary: boolean; sort_order: number | null }[] | null;
      }[]
    | null;
};

function getProduct(row: WishlistRow) {
  return Array.isArray(row.products) ? row.products[0] : row.products;
}

function getCategory(product: NonNullable<ReturnType<typeof getProduct>>) {
  const category = Array.isArray(product.categories) ? product.categories[0] : product.categories;
  return category?.name ?? "Tanpa Kategori";
}

export default async function WishlistPage() {
  const user = await getCurrentUserProfileSummary();
  const supabase = await createClient();

  const { data } = user.userId
    ? await supabase
        .from("wishlists")
        .select("id, products(id, name, slug, price, stock, product_condition, categories(name), product_images(path, is_primary, sort_order))")
        .eq("user_id", user.userId)
        .order("created_at", { ascending: false })
    : { data: [] };

  const rows = ((data ?? []) as WishlistRow[])
    .map(getProduct)
    .filter((product): product is NonNullable<ReturnType<typeof getProduct>> => Boolean(product));

  return (
    <div className="min-h-screen bg-[#f3f4f5] pb-10 text-slate-900">
      <NavbarClient initialUser={user} searchable={false} />

      <main className="mx-auto max-w-7xl px-4 md:px-6">
        <section className="rounded-lg bg-white p-5 shadow-sm">
          <h1 className="text-xl font-bold">Wishlist</h1>
          <p className="mt-1 text-sm text-slate-500">Produk yang kamu simpan untuk dibeli nanti.</p>

          {!user.userId ? (
            <p className="mt-4 rounded-lg bg-amber-50 p-4 text-sm text-amber-700">
              Silakan login untuk melihat wishlist.
            </p>
          ) : rows.length === 0 ? (
            <p className="mt-4 rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
              Wishlist masih kosong. <Link href="/" className="font-semibold text-[#03ac0e]">Belanja sekarang</Link>.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
              {rows.map((product) => {
                const primaryImage = sortProductImages(product.product_images)[0];
                const imageUrl = primaryImage ? getProductImagePublicUrl(primaryImage.path) : null;

                return (
                  <div key={product.id} className="overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
                    <Link href={`/products/${product.slug}`} className="flex aspect-square items-center justify-center bg-slate-100 text-sm text-slate-500">
                      {imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={imageUrl} alt={product.name} className="size-full object-cover" />
                      ) : (
                        <Monitor className="size-8 text-slate-400" />
                      )}
                    </Link>
                    <div className="p-3">
                      <Link href={`/products/${product.slug}`} className="line-clamp-2 min-h-10 text-sm leading-5 hover:text-[#03ac0e]">
                        {product.name}
                      </Link>
                      <p className="mt-2 text-base font-bold text-[#fa591d]">{formatCurrency(product.price)}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {getCategory(product)} | {getProductConditionLabel(product.product_condition)}
                      </p>
                      <WishlistButton productId={product.id} className="mt-3 w-full" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
