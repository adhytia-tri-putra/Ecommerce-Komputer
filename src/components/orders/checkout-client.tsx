"use client";

import { useState } from "react";
import { CheckCircle2, CreditCard, PackageCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/formatters";
import { useCartStore } from "@/lib/store/cart-store";

type CheckoutClientProps = {
  userId: string;
};

function parseCheckoutResponse(text: string) {
  if (!text) return {};

  try {
    return JSON.parse(text) as { message?: string; redirectUrl?: string };
  } catch {
    return { message: "Server checkout mengembalikan response tidak valid." };
  }
}

export function CheckoutClient({ userId }: CheckoutClientProps) {
  const items = useCartStore((state) => state.items);
  const clearCart = useCartStore((state) => state.clearCart);
  const total = useCartStore((state) => state.totalPrice());

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handlePlaceOrder = async () => {
    if (items.length === 0) {
      setError("Keranjang masih kosong.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch("/api/checkout/create-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
        }),
      });

      const responseText = await response.text();
      const result = parseCheckoutResponse(responseText);

      if (!response.ok || !result.redirectUrl) {
        throw new Error(result.message ?? "Gagal membuat pembayaran.");
      }

      clearCart();
      setSuccess("Order dibuat. Mengarahkan ke Midtrans sandbox...");
      window.location.href = result.redirectUrl;
    } catch (placeOrderError) {
      setError(
        placeOrderError instanceof Error
          ? placeOrderError.message
          : "Gagal membuat pembayaran.",
      );
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-lg bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Checkout</h1>
          <p className="mt-1 text-sm text-slate-500">Konfirmasi pesanan dan pilih pembayaran sandbox.</p>
        </div>
        <span className="rounded-full bg-[#e5f8e7] px-3 py-1 text-xs font-medium text-[#03ac0e]">
          Buyer #{userId.slice(0, 8)}
        </span>
      </div>

      <div className="mt-4 grid gap-2 text-sm text-slate-600 sm:grid-cols-3">
        <p className="flex items-center gap-2 rounded-lg bg-slate-50 p-3"><PackageCheck className="size-4 text-[#03ac0e]" /> Review pesanan</p>
        <p className="flex items-center gap-2 rounded-lg bg-slate-50 p-3"><CreditCard className="size-4 text-[#03ac0e]" /> Midtrans Sandbox</p>
        <p className="flex items-center gap-2 rounded-lg bg-slate-50 p-3"><CheckCircle2 className="size-4 text-[#03ac0e]" /> Status otomatis</p>
      </div>

      <div className="mt-4 space-y-2 rounded-lg border border-slate-200 p-3">
        <h2 className="mb-2 font-semibold">Produk yang Dibeli</h2>
        {items.map((item) => (
          <div key={item.productId} className="rounded-lg bg-slate-50 p-3 text-sm">
            <div className="flex justify-between gap-3">
              <div>
                <p className="font-medium">{item.name}</p>
                <p className="text-slate-500">{item.quantity} x {formatCurrency(item.price)}</p>
              </div>
              <p className="font-semibold">{formatCurrency(item.price * item.quantity)}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-lg bg-slate-50 p-4">
        <p className="flex justify-between text-sm">
          <span>Total Pembayaran</span>
          <span className="font-bold text-[#fa591d]">{formatCurrency(total)}</span>
        </p>
      </div>

      {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {success && <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{success}</p>}

      <Button className="mt-4 h-11 w-full bg-[#03ac0e] hover:bg-[#02940c]" onClick={handlePlaceOrder} disabled={submitting || items.length === 0}>
        {submitting ? "Membuat transaksi Midtrans..." : "Bayar dengan Midtrans Sandbox"}
      </Button>
    </section>
  );
}
