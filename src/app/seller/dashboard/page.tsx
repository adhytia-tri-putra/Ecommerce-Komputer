import { NavbarClient } from "@/components/navbar/navbar-client";
import { SellerDashboardClient } from "@/components/seller/seller-dashboard-client";
import { getCurrentUserProfileSummary } from "@/lib/user/get-current-user-profile-summary";

export default async function SellerDashboardPage() {
  const user = await getCurrentUserProfileSummary();

  return (
    <div className="min-h-screen bg-[#f3f4f5] pb-10 text-slate-900">
      <NavbarClient initialUser={user} searchable={false} />

      <main className="mx-auto max-w-7xl px-4 md:px-6">
        <section className="mb-5 rounded-lg bg-white p-5 shadow-sm">
          <h1 className="text-xl font-bold">Seller Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">Kelola produk toko: tambah, edit, dan hapus produk.</p>
        </section>

        <SellerDashboardClient
          isAuthenticated={user.isAuthenticated}
          displayName={user.sellerName}
          avatarUrl={user.sellerAvatarUrl}
          storeOpenTime={user.storeOpenTime}
          storeCloseTime={user.storeCloseTime}
          sellerId={user.userId}
        />
      </main>
    </div>
  );
}
