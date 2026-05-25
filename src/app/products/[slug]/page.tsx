import Link from "next/link";
import { notFound } from "next/navigation";
import { Star, Store } from "lucide-react";

import { NavbarClient } from "@/components/navbar/navbar-client";
import { ProductDetailActions } from "@/components/products/product-detail-actions";
import { ProductImageGallery } from "@/components/products/product-image-gallery";
import { formatCurrency } from "@/lib/formatters";
import { getProductConditionLabel } from "@/lib/products/conditions";
import { getStorefrontProductBySlug } from "@/lib/products/get-storefront-products";
import { getCurrentUserProfileSummary } from "@/lib/user/get-current-user-profile-summary";

type ProductDetailPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { slug } = await params;
  const product = await getStorefrontProductBySlug(slug);
  const user = await getCurrentUserProfileSummary();

  if (!product) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-[#f3f4f5] pb-10 text-slate-900">
      <NavbarClient initialUser={user} searchable={false} />

      <main className="px-4 md:px-6">
        <div className="mx-auto w-full max-w-7xl">
          <div className="mb-4 text-sm">
            <Link href="/" className="font-medium text-[#03ac0e]">
              Home
            </Link>
            <span className="mx-2 text-slate-400">/</span>
            <span className="text-slate-600">{product.category}</span>
          </div>

          <div className="grid gap-6 lg:grid-cols-[380px_1fr_300px]">
            <ProductImageGallery
              name={product.name}
              category={product.category}
              imageUrls={
                product.imageUrls.length > 0
                  ? product.imageUrls
                  : product.imageUrl
                    ? [product.imageUrl]
                    : []
              }
            />

            <section className="rounded-lg bg-white p-5 shadow-sm">
              <h1 className="text-xl font-bold leading-tight md:text-2xl">
                {product.name}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-500">
                <span>Terjual 3</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Star className="size-4 fill-yellow-400 text-yellow-400" />
                  5.0
                </span>
                <span>•</span>
                <span>{product.category}</span>
                <span>|</span>
                <span>
                  Kondisi {getProductConditionLabel(product.productCondition)}
                </span>
              </div>
              <p className="mt-4 text-3xl font-bold text-[#fa591d]">
                {formatCurrency(product.price)}
              </p>

              <div className="mt-6 border-t border-slate-100 pt-5">
                <h2 className="font-bold">Deskripsi Produk</h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-700">
                  {product.description ??
                    "Produk original dengan garansi resmi."}
                </p>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-5">
                <h2 className="font-bold">Profile Seller</h2>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex size-12 items-center justify-center overflow-hidden rounded-full bg-[#e5f8e7] text-[#03ac0e]">
                      {product.sellerAvatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.sellerAvatarUrl}
                          alt={product.sellerName ?? "Seller"}
                          className="size-full object-cover"
                        />
                      ) : (
                        <Store className="size-5" />
                      )}
                    </div>
                    <div>
                      <p className="font-bold">
                        {product.sellerName ?? "SetupLab Seller"}
                      </p>
                      <p className="text-xs text-slate-500">
                        Online • 4.9 rating toko
                      </p>
                    </div>
                  </div>
                  <button className="h-8 rounded-lg border border-[#03ac0e] px-4 text-sm font-semibold text-[#03ac0e]">
                    Follow
                  </button>
                </div>
              </div>
            </section>

            <div>
              <ProductDetailActions
                product={product}
                currentUserId={user.userId}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
