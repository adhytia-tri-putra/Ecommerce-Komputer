import { MarketplaceClient } from "@/components/storefront/marketplace-client";
import { getStorefrontProducts } from "@/lib/products/get-storefront-products";
import { getCurrentUserProfileSummary } from "@/lib/user/get-current-user-profile-summary";

export default async function Home() {
  const [user, products] = await Promise.all([
    getCurrentUserProfileSummary(),
    getStorefrontProducts(),
  ]);

  return (
    <main>
      <MarketplaceClient products={products} initialUser={user} />
    </main>
  );
}
