import { NavbarClient } from "@/components/navbar/navbar-client";
import { ProfilePageClient } from "@/components/profile-page-client";
import { getCurrentUserProfileSummary } from "@/lib/user/get-current-user-profile-summary";

export default async function ProfilePage() {
  const user = await getCurrentUserProfileSummary();

  return (
    <div className="min-h-screen bg-[#f3f4f5] pb-10 text-slate-900">
      <NavbarClient initialUser={user} searchable={false} />

      <main className="mx-auto max-w-7xl px-4 md:px-6">
        <ProfilePageClient initialUser={user} />
      </main>
    </div>
  );
}
