import { redirect } from "next/navigation";

import { NavbarClient } from "@/components/navbar/navbar-client";
import { CheckoutClient } from "@/components/orders/checkout-client";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserProfileSummary } from "@/lib/user/get-current-user-profile-summary";

export default async function CheckoutPage() {
  const [user, session] = await Promise.all([
    getCurrentUserProfileSummary(),
    (await createClient()).auth.getUser(),
  ]);

  if (!session.data.user || !user.userId) {
    redirect("/");
  }

  return (
    <div className="min-h-screen bg-[#f3f4f5] pb-10 text-slate-900">
      <NavbarClient initialUser={user} searchable={false} />
      <main className="mx-auto max-w-4xl px-4 md:px-6">
        <CheckoutClient userId={user.userId!} />
      </main>
    </div>
  );
}
