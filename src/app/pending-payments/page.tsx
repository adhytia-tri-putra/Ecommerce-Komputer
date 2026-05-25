import { redirect } from "next/navigation";

import { BuyerAccountSidebar } from "@/components/account/buyer-account-sidebar";
import { NavbarClient } from "@/components/navbar/navbar-client";
import { OrdersPageClient, type OrderRow } from "@/components/orders/orders-page-client";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserProfileSummary } from "@/lib/user/get-current-user-profile-summary";

export default async function PendingPaymentsPage() {
  const user = await getCurrentUserProfileSummary();
  if (!user.userId) redirect("/");

  const supabase = await createClient();
  const { data: orders } = await supabase
    .from("orders")
    .select(
      "id, status, payment_status, payment_provider, midtrans_redirect_url, total_amount, created_at, order_items(quantity, unit_price, products(name, slug))",
    )
    .eq("user_id", user.userId)
    .in("payment_status", ["pending", "unpaid"])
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
            paymentStatuses={["pending", "unpaid"]}
            title="Menunggu Pembayaran"
            subtitle="Pesanan yang sudah dibuat tapi belum dibayar."
            emptyMessage="Tidak ada pesanan yang menunggu pembayaran."
          />
        </div>
      </main>
    </div>
  );
}
