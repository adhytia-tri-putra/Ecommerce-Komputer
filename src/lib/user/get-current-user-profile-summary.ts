import { createClient } from "@/lib/supabase/server";

export type UserProfileSummary = {
  userId: string | null;
  email: string | null;
  fullName: string | null;
  avatarUrl: string | null;
  birthDate: string | null;
  sellerName: string | null;
  sellerAvatarUrl: string | null;
  storeOpenTime: string | null;
  storeCloseTime: string | null;
  isAuthenticated: boolean;
};

export async function getCurrentUserProfileSummary(): Promise<UserProfileSummary> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      userId: null,
      email: null,
      fullName: null,
      avatarUrl: null,
      birthDate: null,
      sellerName: null,
      sellerAvatarUrl: null,
      storeOpenTime: null,
      storeCloseTime: null,
      isAuthenticated: false,
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  const { data: sellerProfile } = await supabase
    .from("seller_profiles")
    .select("store_name, avatar_url, store_open_time, store_close_time")
    .eq("user_id", user.id)
    .maybeSingle();

  return {
    userId: user.id,
    email: user.email ?? null,
    fullName: profile?.full_name ?? null,
    avatarUrl: profile?.avatar_url ?? null,
    birthDate:
      typeof user.user_metadata.birth_date === "string"
        ? user.user_metadata.birth_date
        : null,
    sellerName: sellerProfile?.store_name ?? null,
    sellerAvatarUrl: sellerProfile?.avatar_url ?? null,
    storeOpenTime: sellerProfile?.store_open_time ?? null,
    storeCloseTime: sellerProfile?.store_close_time ?? null,
    isAuthenticated: true,
  };
}
