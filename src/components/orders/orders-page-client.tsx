"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Clock3, XCircle } from "lucide-react";

import { formatCurrency, formatDateTimeId } from "@/lib/formatters";
import { createClient } from "@/lib/supabase/client";

type OrderProduct = { name: string | null; slug: string | null };

export type OrderRow = {
  id: string;
  status: string;
  payment_status: string | null;
  payment_provider: string | null;
  midtrans_redirect_url: string | null;
  total_amount: string | number;
  created_at: string;
  order_items:
    | {
        quantity: number;
        unit_price: string | number;
        products: OrderProduct | OrderProduct[] | null;
      }[]
    | null;
};

type OrdersPageClientProps = {
  initialOrders: OrderRow[];
  userId: string;
  paymentMessage?: "finish" | "pending" | "error" | null;
  paymentSyncStatus?: "unpaid" | "pending" | "paid" | "failed" | "unavailable" | null;
  paymentStatuses?: string[];
  title?: string;
  subtitle?: string;
  emptyMessage?: string;
};

function getProductName(product: OrderProduct | OrderProduct[] | null) {
  if (Array.isArray(product)) {
    return product[0]?.name ?? "Produk";
  }

  return product?.name ?? "Produk";
}

function getPaymentLabel(order: OrderRow) {
  if (order.payment_status === "paid") return "Pembayaran berhasil";
  if (order.payment_status === "failed") return "Pembayaran gagal";
  if (order.payment_status === "pending") return "Menunggu pembayaran";
  return "Belum dibayar";
}

function getPaymentClass(order: OrderRow) {
  if (order.payment_status === "paid") return "bg-[#e5f8e7] text-[#03ac0e]";
  if (order.payment_status === "failed") return "bg-red-50 text-red-700";
  if (order.payment_status === "pending") return "bg-amber-50 text-amber-700";
  return "bg-slate-100 text-slate-600";
}

function getPaymentIcon(order: OrderRow) {
  if (order.payment_status === "paid") return <CheckCircle2 className="size-4" />;
  if (order.payment_status === "failed") return <XCircle className="size-4" />;
  return <Clock3 className="size-4" />;
}

export function OrdersPageClient({
  initialOrders,
  userId,
  paymentMessage,
  paymentSyncStatus,
  paymentStatuses,
  title = "Daftar Transaksi",
  subtitle = "Pantau status pesanan dan pembayaran kamu.",
  emptyMessage = "Belum ada pesanan.",
}: OrdersPageClientProps) {
  const supabase = useMemo(() => createClient(), []);
  const [orders, setOrders] = useState(initialOrders);
  const [loading, setLoading] = useState(false);
  const [cancelingOrderId, setCancelingOrderId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from("orders")
      .select(
        "id, status, payment_status, payment_provider, midtrans_redirect_url, total_amount, created_at, order_items(quantity, unit_price, products(name, slug))",
      )
      .eq("user_id", userId);

    if (paymentStatuses?.length) {
      query = query.in("payment_status", paymentStatuses);
    }

    const { data } = await query.order("created_at", { ascending: false });

    setOrders(((data ?? []) as unknown) as OrderRow[]);
    setLoading(false);
  }, [paymentStatuses, supabase, userId]);

  useEffect(() => {
    const channel = supabase
      .channel(`buyer-orders-${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders", filter: `user_id=eq.${userId}` },
        () => {
          void loadOrders();
        },
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "order_items" }, () => {
        void loadOrders();
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadOrders, supabase, userId]);

  const topMessage = useMemo(() => {
    if (paymentMessage === "finish") {
      if (paymentSyncStatus === "paid") {
        return "Pembayaran berhasil diverifikasi. Status order sudah diperbarui.";
      }

      if (paymentSyncStatus === "failed") {
        return "Pembayaran belum berhasil. Coba bayar ulang dari order yang masih pending.";
      }

      if (paymentSyncStatus === "pending") {
        return "Pembayaran masih pending. Status akan berubah otomatis setelah pembayaran selesai.";
      }

      return "Pembayaran sedang diverifikasi. Status akan berubah otomatis setelah webhook Midtrans diterima.";
    }

    if (paymentMessage === "pending") {
      return "Pembayaran masih pending. Kamu bisa melanjutkan dari tombol bayar pada order.";
    }

    if (paymentMessage === "error") {
      return "Pembayaran belum berhasil. Coba bayar ulang dari order yang masih pending.";
    }

    return null;
  }, [paymentMessage, paymentSyncStatus]);

  const handleCancelOrder = async (orderId: string) => {
    const confirmed = window.confirm("Batalkan pembayaran untuk order ini?");
    if (!confirmed) return;

    setCancelingOrderId(orderId);
    setActionMessage(null);

    try {
      const response = await fetch("/api/orders/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      const result = (await response.json()) as { message?: string };

      if (!response.ok) {
        throw new Error(result.message ?? "Gagal membatalkan pembayaran.");
      }

      setActionMessage(result.message ?? "Pembayaran berhasil dibatalkan.");
      await loadOrders();
    } catch (error) {
      setActionMessage(error instanceof Error ? error.message : "Gagal membatalkan pembayaran.");
    } finally {
      setCancelingOrderId(null);
    }
  };

  return (
    <section className="rounded-lg bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">{title}</h1>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        </div>
        {loading && <p className="text-sm text-slate-500">Memuat status terbaru...</p>}
      </div>

      {topMessage && (
        <p className="mt-4 rounded-lg bg-[#e5f8e7] p-3 text-sm text-[#087b12]">{topMessage}</p>
      )}

      {actionMessage && (
        <p className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{actionMessage}</p>
      )}

      <div className="mt-4 space-y-3">
        {orders.map((order) => (
          <div key={order.id} className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <p className="font-semibold">Belanja #{order.id.slice(0, 8)}</p>
                <p className="text-sm text-slate-500">{formatDateTimeId(order.created_at)}</p>
              </div>
              <div className="flex flex-col items-start gap-2 sm:items-end">
                <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${getPaymentClass(order)}`}>
                  {getPaymentIcon(order)}
                  {getPaymentLabel(order)}
                </span>
                <span className="text-xs capitalize text-slate-500">Order: {order.status}</span>
              </div>
            </div>

            <div className="mt-3 space-y-2 text-sm text-slate-600">
              {(order.order_items ?? []).map((item, idx) => (
                <div key={`${order.id}-${idx}`} className="flex justify-between gap-3">
                  <p>{getProductName(item.products)}</p>
                  <p className="shrink-0 text-slate-500">{item.quantity} x {formatCurrency(item.unit_price)}</p>
                </div>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
              <p className="text-sm text-slate-500">Total Belanja</p>
              <p className="font-bold text-[#fa591d]">{formatCurrency(order.total_amount)}</p>
            </div>

            {order.payment_status === "pending" && (
              <div className="mt-3 flex flex-wrap gap-2">
                {order.midtrans_redirect_url && (
                  <a
                    className="inline-flex h-9 items-center justify-center rounded-lg bg-[#03ac0e] px-4 text-sm font-semibold text-white hover:bg-[#02940c]"
                    href={order.midtrans_redirect_url}
                  >
                    Lanjutkan Pembayaran
                  </a>
                )}
                <button
                  className="inline-flex h-9 items-center justify-center rounded-lg border border-red-200 px-4 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={cancelingOrderId === order.id}
                  type="button"
                  onClick={() => void handleCancelOrder(order.id)}
                >
                  {cancelingOrderId === order.id ? "Membatalkan..." : "Batalkan Pembayaran"}
                </button>
              </div>
            )}
          </div>
        ))}

        {orders.length === 0 && (
          <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">{emptyMessage}</p>
        )}
      </div>
    </section>
  );
}
