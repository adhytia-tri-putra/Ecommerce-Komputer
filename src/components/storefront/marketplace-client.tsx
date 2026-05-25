"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Monitor } from "lucide-react";

import { AppNavbar } from "@/components/navbar/app-navbar";
import { Button } from "@/components/ui/button";
import { WishlistButton } from "@/components/storefront/wishlist-button";
import { formatCurrency } from "@/lib/formatters";
import { getProductConditionLabel } from "@/lib/products/conditions";
import {
  mapStorefrontProduct,
  type StorefrontProductRow,
} from "@/lib/products/map-storefront-product";
import type { StorefrontProduct } from "@/lib/products/types";
import { useCartStore } from "@/lib/store/cart-store";
import { createClient } from "@/lib/supabase/client";
import type { UserProfileSummary } from "@/lib/user/get-current-user-profile-summary";

import { AuthModal, type AuthMode } from "./auth-modal";

type MarketplaceClientProps = {
  products: StorefrontProduct[];
  initialUser: UserProfileSummary;
};

export function MarketplaceClient({
  products,
  initialUser,
}: MarketplaceClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createClient(), []);

  const [authed, setAuthed] = useState(initialUser.isAuthenticated);
  const [search, setSearch] = useState("");
  const [authOpen, setAuthOpen] = useState(Boolean(searchParams.get("auth")));
  const [authMode, setAuthMode] = useState<AuthMode>(
    (searchParams.get("auth") as AuthMode) || "signIn",
  );
  const [productList, setProductList] = useState<StorefrontProduct[]>(products);
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [sortMode, setSortMode] = useState<"latest" | "highest" | "lowest">(
    "latest",
  );
  const [notice, setNotice] = useState<string | null>(null);

  const addItem = useCartStore((state) => state.addItem);
  const totalItems = useCartStore((state) => state.totalItems());

  const fetchProducts = useCallback(async () => {
    const { data, error } = await supabase
      .from("products")
      .select(
        "id, product_code, name, slug, description, price, stock, product_condition, seller_id, categories(name), product_images(path, is_primary, sort_order)",
      )
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) return;
    setProductList(
      ((data ?? []) as StorefrontProductRow[]).map(mapStorefrontProduct),
    );
  }, [supabase]);

  useEffect(() => {
    const channel = supabase
      .channel("buyer-products-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "products" },
        () => {
          void fetchProducts();
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "product_images" },
        () => {
          void fetchProducts();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [fetchProducts, supabase]);

  const filteredProducts = useMemo(() => {
    let nextProducts = productList;

    if (selectedCategory !== "Semua") {
      nextProducts = nextProducts.filter(
        (product) => product.category === selectedCategory,
      );
    }

    if (!search.trim()) {
      return [...nextProducts].sort((left, right) => {
        if (sortMode === "highest") return right.price - left.price;
        if (sortMode === "lowest") return left.price - right.price;
        return 0;
      });
    }

    const keyword = search.toLowerCase();
    nextProducts = nextProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(keyword) ||
        p.category.toLowerCase().includes(keyword),
    );

    return [...nextProducts].sort((left, right) => {
      if (sortMode === "highest") return right.price - left.price;
      if (sortMode === "lowest") return left.price - right.price;
      return 0;
    });
  }, [productList, search, selectedCategory, sortMode]);

  const categories = useMemo(
    () => [
      "Semua",
      ...Array.from(
        new Set(productList.map((product) => product.category)),
      ).slice(0, 7),
    ],
    [productList],
  );

  const startAuth = (mode: AuthMode) => {
    setAuthMode(mode);
    setAuthOpen(true);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setAuthed(false);
    router.refresh();
  };

  const handleAddToCart = (product: StorefrontProduct) => {
    if (product.sellerId && product.sellerId === initialUser.userId) {
      setNotice("Kamu tidak bisa membeli produk dari toko milik akun sendiri.");
      window.setTimeout(() => setNotice(null), 2200);
      return;
    }

    addItem({
      productId: product.id,
      name: product.name,
      price: product.price,
      imageUrl: product.imageUrl,
      stock: product.stock,
    });
    setNotice(`${product.name} masuk keranjang.`);
    window.setTimeout(() => setNotice(null), 1800);
  };

  return (
    <div className="min-h-screen bg-[#f3f4f5] pb-12 text-slate-900">
      <AppNavbar
        authed={authed}
        userName={initialUser.fullName}
        userEmail={initialUser.email}
        avatarUrl={initialUser.avatarUrl}
        search={search}
        totalItems={totalItems}
        onSearchChange={setSearch}
        onSignIn={() => startAuth("signIn")}
        onSignUp={() => startAuth("signUp")}
        onSignOut={signOut}
      />

      <div className="mx-auto max-w-7xl px-4 md:px-6">
        <div className="grid gap-5 lg:grid-cols-[1fr_260px]">
          <section id="produk">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">Rekomendasi Untukmu</h2>
                <p className="text-sm text-slate-500">
                  Produk aktif dari seller SetupLab.
                </p>
              </div>
              <select
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm"
                value={sortMode}
                onChange={(event) =>
                  setSortMode(event.target.value as typeof sortMode)
                }>
                <option value="latest">Terbaru</option>
                <option value="highest">Harga Tertinggi</option>
                <option value="lowest">Harga Terendah</option>
              </select>
              {notice && (
                <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                  {notice}
                </p>
              )}
            </div>

            {filteredProducts.length === 0 ? (
              <p className="rounded-2xl bg-white p-6 text-sm text-slate-500 shadow-sm">
                Belum ada produk aktif. Seller bisa tambah produk dari
                dashboard.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
                {filteredProducts.map((product) => (
                  <div
                    key={product.id}
                    className="overflow-hidden rounded-lg bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                    <div className="relative">
                      <Link
                        href={`/products/${product.slug}`}
                        className="flex aspect-square items-center justify-center bg-slate-100 text-sm text-slate-500">
                        {product.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="size-full object-cover"
                          />
                        ) : (
                          <span className="flex flex-col items-center gap-2 text-slate-400">
                            <Monitor className="size-8" />
                            {product.category}
                          </span>
                        )}
                      </Link>
                      <WishlistButton
                        productId={product.id}
                        compact
                        className="absolute right-2 top-2"
                      />
                    </div>
                    <div className="p-3">
                      <Link
                        href={`/products/${product.slug}`}
                        className="line-clamp-2 min-h-10 text-sm leading-5 text-slate-800 hover:text-[#03ac0e]">
                        {product.name}
                      </Link>
                      <p className="mt-2 text-base font-bold text-[#fa591d]">
                        {formatCurrency(product.price)}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {product.category} |{" "}
                        {getProductConditionLabel(product.productCondition)}
                      </p>
                      <p className="text-xs text-slate-500">
                        Stok {product.stock}
                      </p>
                      {product.sellerId === initialUser.userId && (
                        <p className="mt-1 text-xs font-semibold text-amber-600">
                          Produk toko kamu
                        </p>
                      )}
                      <Button
                        className="mt-3 h-8 w-full border-[#03ac0e] text-[#03ac0e] hover:bg-[#e5f8e7] hover:text-[#03ac0e]"
                        variant="outline"
                        onClick={() => handleAddToCart(product)}
                        disabled={
                          product.stock <= 0 ||
                          product.sellerId === initialUser.userId
                        }>
                        {product.sellerId === initialUser.userId
                          ? "Milik Kamu"
                          : product.stock > 0
                            ? "+ Keranjang"
                            : "Stok Habis"}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <aside className="h-fit rounded-lg bg-white p-4 shadow-sm lg:sticky lg:top-20">
            <h3 className="font-bold">Kategori</h3>
            <div className="mt-3 space-y-2">
              {categories.map((category) => (
                <button
                  key={category}
                  className={`block w-full rounded-lg px-3 py-2 text-left text-sm ${
                    selectedCategory === category
                      ? "bg-[#e5f8e7] font-semibold text-[#03ac0e]"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                  onClick={() => setSelectedCategory(category)}>
                  {category}
                </button>
              ))}
            </div>
          </aside>
        </div>
      </div>

      <AuthModal
        key={authMode}
        open={authOpen}
        initialMode={authMode}
        onClose={() => setAuthOpen(false)}
        onAuthed={() => setAuthed(true)}
      />
    </div>
  );
}
