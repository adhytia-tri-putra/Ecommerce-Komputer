import { CartPageClient } from "@/components/storefront/cart-page-client";
import { getCurrentUserProfileSummary } from "@/lib/user/get-current-user-profile-summary";

export default async function CartPage() {
  const user = await getCurrentUserProfileSummary();

  return <CartPageClient initialUser={user} />;
}
