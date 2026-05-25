import { redirect } from "next/navigation";

import { BuyerAccountSidebar } from "@/components/account/buyer-account-sidebar";
import { NavbarClient } from "@/components/navbar/navbar-client";
import { OrdersPageClient, type OrderRow } from "@/components/orders/orders-page-client";
import { sendOrderConfirmationEmail } from "@/lib/email";
import {
  createMidtransAuthHeader,
  getMidtransConfig,
  mapMidtransStatus,
  type MidtransNotificationPayload,
  type MidtransPaymentStatus,
} from "@/lib/midtrans";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserProfileSummary } from "@/lib/user/get-current-user-profile-summary";

type OrdersPageProps = {
  searchParams: Promise<{
    order_id?: string;
    payment?: "finish" | "pending" | "error";
    status_code?: string;
    transaction_status?: string;
  }>;
};

async function syncMidtransPaymentStatus(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  midtransOrderId?: string,
) {
  if (!midtransOrderId) return null;

  try {
    const { serverKey, statusUrl } = getMidtransConfig();
    const midtransResponse = await fetch(
      `${statusUrl}/${encodeURIComponent(midtransOrderId)}/status`,
      {
        cache: "no-store",
        headers: {
          Accept: "application/json",
          Authorization: createMidtransAuthHeader(serverKey),
        },
      },
    );

    if (!midtransResponse.ok) {
      return "unavailable" as const;
    }

    const payload = (await midtransResponse.json()) as MidtransNotificationPayload;
    const paymentStatus = mapMidtransStatus(payload);

    const { data: order } = await supabase
      .from("orders")
      .select("id")
      .eq("user_id", userId)
      .eq("midtrans_order_id", midtransOrderId)
      .maybeSingle();

    if (!order) {
      return "unavailable" as const;
    }

    if (paymentStatus === "paid") {
      const { error } = await supabase.rpc("fulfill_paid_order", {
        target_order_id: order.id,
        p_midtrans_transaction_id: payload.transaction_id ?? null,
        p_midtrans_payment_type: payload.payment_type ?? null,
      });

      if (error) return "unavailable" as const;

      // Send confirmation email
      const { data: userData } = await supabase.auth.getUser();
      const userEmail = userData.user?.email;
      const { data: orderData } = await supabase
        .from("orders")
        .select("total_amount")
        .eq("id", order.id)
        .single();

      if (userEmail && orderData) {
        await sendOrderConfirmationEmail(userEmail, order.id, orderData.total_amount);
      }
    }

    return paymentStatus;
  } catch {
    return "unavailable" as const;
  }
}

export default async function OrdersPage({ searchParams }: OrdersPageProps) {
  const user = await getCurrentUserProfileSummary();
  if (!user.userId) redirect("/");

  const params = await searchParams;
  const supabase = await createClient();
  let paymentSyncStatus: MidtransPaymentStatus | "unavailable" | null = null;

  if (params.payment === "finish") {
    paymentSyncStatus = await syncMidtransPaymentStatus(supabase, user.userId, params.order_id);
  }

  const { data: orders } = await supabase
    .from("orders")
    .select(
      "id, status, payment_status, payment_provider, midtrans_redirect_url, total_amount, created_at, order_items(quantity, unit_price, products(name, slug))",
    )
    .eq("user_id", user.userId)
    .eq("payment_status", "paid")
    .order("created_at", { ascending: false });

  return (
    <div className="min-h-screen bg-[#f3f4f5] pb-10 text-slate-900">
      <NavbarClient initialUser={user} searchable={false} />

      <main className="mx-auto grid max-w-7xl gap-6 px-4 md:px-6 lg:grid-cols-[240px_1fr]">
        <BuyerAccountSidebar user={user} />
        <div>
          <OrdersPageClient
            initialOrders={((orders ?? []) as unknown) as OrderRow[]}
            userId={user.userId}
            paymentMessage={params.payment ?? null}
            paymentSyncStatus={paymentSyncStatus}
            paymentStatuses={["paid"]}
            title="Daftar Transaksi"
            subtitle="List pesanan yang sudah dibayar."
            emptyMessage="Belum ada transaksi yang sudah dibayar."
          />
        </div>
      </main>
    </div>
  );
}
