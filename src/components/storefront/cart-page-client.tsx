"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, Trash2 } from "lucide-react";

import { AppNavbar } from "@/components/navbar/app-navbar";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/formatters";
import { useCartStore } from "@/lib/store/cart-store";
import { createClient } from "@/lib/supabase/client";
import type { UserProfileSummary } from "@/lib/user/get-current-user-profile-summary";

type CartPageClientProps = {
  initialUser: UserProfileSummary;
};

export function CartPageClient({ initialUser }: CartPageClientProps) {
  const router = useRouter();
  const [authed, setAuthed] = useState(initialUser.isAuthenticated);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const supabase = useMemo(() => createClient(), []);

  const items = useCartStore((state) => state.items);
  const removeItem = useCartStore((state) => state.removeItem);
  const setQuantity = useCartStore((state) => state.setQuantity);
  const clearCart = useCartStore((state) => state.clearCart);
  const totalItems = useCartStore((state) => state.totalItems());
  const totalPrice = useCartStore((state) => state.totalPrice());

  const signOut = async () => {
    await supabase.auth.signOut();
    setAuthed(false);
    router.refresh();
  };

  const handleCheckout = async () => {
    setIsCheckingOut(true);
    const { data } = await supabase.auth.getUser();
    const hasUser = Boolean(data.user) || authed;

    if (!hasUser) {
      setIsCheckingOut(false);
      router.push("/?auth=signIn");
      return;
    }

    setIsCheckingOut(false);
    router.push("/checkout");
  };

  return (
    <div className="min-h-screen bg-[#f3f4f5] pb-10 text-slate-900">
      <AppNavbar
        authed={authed}
        userName={initialUser.fullName}
        userEmail={initialUser.email}
        avatarUrl={initialUser.avatarUrl}
        totalItems={totalItems}
        onSignOut={signOut}
      />

      <main className="mx-auto grid w-full max-w-6xl gap-5 px-4 md:px-6 lg:grid-cols-[1fr_340px]">
        <section className="rounded-lg bg-white p-5 shadow-sm">
          <h1 className="text-xl font-bold">Keranjang</h1>
          <p className="mt-1 text-sm text-slate-500">{totalItems} barang siap checkout.</p>

          <div className="mt-4 space-y-3">
            {items.length === 0 ? (
              <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">Keranjang kosong. <Link href="/" className="font-semibold text-[#03ac0e]">Belanja sekarang</Link>.</p>
            ) : (
              items.map((item) => (
                <div key={item.productId} className="grid gap-3 rounded-lg border border-slate-200 bg-white p-3 sm:grid-cols-[84px_1fr]">
                  <div className="flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-slate-100 text-xs text-slate-400">
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.imageUrl} alt={item.name} className="size-full object-cover" />
                    ) : (
                      "Produk"
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-slate-900">{item.name}</p>
                    <p className="mt-1 text-base font-bold text-[#fa591d]">{formatCurrency(item.price)}</p>
                    {typeof item.stock === "number" && (
                      <p className="text-xs text-slate-500">Stok tersedia: {item.stock}</p>
                    )}
                    <div className="mt-3 flex items-center gap-2">
                      <Button
                        size="icon-sm"
                        variant="outline"
                        onClick={() => setQuantity(item.productId, item.quantity - 1)}
                        aria-label="Kurangi jumlah"
                      >
                        <Minus className="size-4" />
                      </Button>
                      <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                      <Button
                        size="icon-sm"
                        variant="outline"
                        onClick={() => setQuantity(item.productId, item.quantity + 1)}
                        disabled={typeof item.stock === "number" && item.quantity >= item.stock}
                        aria-label="Tambah jumlah"
                      >
                        <Plus className="size-4" />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        className="ml-auto text-slate-500 hover:text-red-600"
                        onClick={() => removeItem(item.productId)}
                        aria-label="Hapus produk"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <aside className="h-fit rounded-lg bg-white p-5 shadow-sm lg:sticky lg:top-20">
          <h2 className="text-lg font-bold">Ringkasan Belanja</h2>
          <div className="mt-4 space-y-2 border-b border-slate-100 pb-4 text-sm">
            <p className="flex justify-between">
              <span>Total Harga</span>
              <span>{formatCurrency(totalPrice)}</span>
            </p>
            <p className="flex justify-between text-slate-500">
              <span>Total Barang</span>
              <span>{totalItems}</span>
            </p>
          </div>
          <p className="mt-4 flex justify-between font-bold">
            <span>Total Tagihan</span>
            <span className="text-[#fa591d]">{formatCurrency(totalPrice)}</span>
          </p>
          <Button className="mt-4 h-11 w-full bg-[#03ac0e] hover:bg-[#02940c]" onClick={handleCheckout} disabled={items.length === 0 || isCheckingOut}>
            {isCheckingOut ? "Memproses..." : "Checkout"}
          </Button>
          <Button
            className="mt-2 w-full border-[#03ac0e] text-[#03ac0e] hover:bg-[#e5f8e7] hover:text-[#03ac0e]"
            variant="outline"
            onClick={clearCart}
            disabled={items.length === 0}
          >
            Kosongkan Keranjang
          </Button>
        </aside>
      </main>
    </div>
  );
}
