"use client";

import { useMemo, useState } from "react";
import { Minus, Plus, ShoppingCart } from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WishlistButton } from "@/components/storefront/wishlist-button";
import { formatCurrency } from "@/lib/formatters";
import { useCartStore } from "@/lib/store/cart-store";
import type { StorefrontProduct } from "@/lib/products/types";

type ProductDetailActionsProps = {
  product: StorefrontProduct;
  currentUserId: string | null;
};

export function ProductDetailActions({ product, currentUserId }: ProductDetailActionsProps) {
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");

  const subtotal = useMemo(() => product.price * quantity, [product.price, quantity]);
  const isOwnProduct = Boolean(currentUserId && product.sellerId === currentUserId);

  const addToCart = () => {
    if (isOwnProduct) return;

    addItem({
      productId: product.id,
      name: product.name,
      price: product.price,
      imageUrl: product.imageUrl,
      stock: product.stock,
      quantity,
    });
  };

  const buyNow = () => {
    addToCart();
    router.push("/cart");
  };

  const updateQuantity = (nextQuantity: number) => {
    setQuantity(Math.max(1, Math.min(nextQuantity, product.stock || 1)));
  };

  return (
    <aside className="h-fit rounded-lg border border-slate-200 bg-white p-4 shadow-sm lg:sticky lg:top-20">
      <h2 className="text-lg font-bold">Atur jumlah dan catatan</h2>

      <div className="mt-4 flex items-center gap-3">
        <div className="inline-flex h-9 items-center overflow-hidden rounded-lg border border-slate-300">
          <button
            type="button"
            className="flex size-9 items-center justify-center text-slate-500 disabled:opacity-40"
            disabled={quantity <= 1}
            onClick={() => updateQuantity(quantity - 1)}
            aria-label="Kurangi jumlah">
            <Minus className="size-4" />
          </button>
          <span className="w-10 text-center text-sm font-semibold">{quantity}</span>
          <button
            type="button"
            className="flex size-9 items-center justify-center text-[#03ac0e] disabled:opacity-40"
            disabled={quantity >= product.stock}
            onClick={() => updateQuantity(quantity + 1)}
            aria-label="Tambah jumlah">
            <Plus className="size-4" />
          </button>
        </div>
        <p className="text-sm text-slate-600">
          Stok Total: <span className="font-semibold text-[#fa591d]">Sisa {product.stock}</span>
        </p>
      </div>

      <Input
        className="mt-3"
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder="Tulis catatan untuk seller"
      />

      {isOwnProduct && (
        <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm font-medium text-amber-700">
          Ini produk dari toko milik akun kamu. Buyer tidak bisa membeli produk sendiri.
        </p>
      )}

      <div className="mt-4 flex items-center justify-between">
        <span className="text-sm text-slate-500">Total Jual</span>
        <span className="text-lg font-bold">{formatCurrency(subtotal)}</span>
      </div>

      <Button
        className="mt-4 h-10 w-full bg-[#03ac0e] hover:bg-[#02940c]"
        disabled={product.stock <= 0 || isOwnProduct}
        onClick={addToCart}>
        <ShoppingCart className="size-4" />
        + Keranjang
      </Button>
      <Button
        className="mt-2 h-10 w-full border-[#03ac0e] text-[#03ac0e] hover:bg-[#e5f8e7] hover:text-[#03ac0e]"
        variant="outline"
        disabled={product.stock <= 0 || isOwnProduct}
        onClick={buyNow}>
        Beli Langsung
      </Button>

      <div className="mt-3 flex justify-center">
        <WishlistButton productId={product.id} className="w-full" />
      </div>
    </aside>
  );
}
