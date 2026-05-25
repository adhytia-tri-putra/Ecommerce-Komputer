"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { useCartStore } from "@/lib/store/cart-store";
import { createClient } from "@/lib/supabase/client";
import type { UserProfileSummary } from "@/lib/user/get-current-user-profile-summary";

import { AppNavbar } from "./app-navbar";

type NavbarClientProps = {
  initialUser: UserProfileSummary;
  searchable?: boolean;
};

export function NavbarClient({ initialUser, searchable = true }: NavbarClientProps) {
  const router = useRouter();
  const [authed, setAuthed] = useState(initialUser.isAuthenticated);
  const [userName, setUserName] = useState<string | null>(initialUser.fullName);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialUser.avatarUrl);
  const [userEmail] = useState<string | null>(initialUser.email);
  const [search, setSearch] = useState("");

  const totalItems = useCartStore((state) => state.totalItems());
  const supabase = useMemo(() => createClient(), []);

  const signOut = async () => {
    await supabase.auth.signOut();
    setAuthed(false);
    router.refresh();
  };

  useEffect(() => {
    if (!initialUser.userId) return;

    const channel = supabase
      .channel(`profile:${initialUser.userId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "profiles",
          filter: `id=eq.${initialUser.userId}`,
        },
        (payload) => {
          const next = payload.new as { full_name?: string | null; avatar_url?: string | null };
          setUserName(next.full_name ?? null);
          setAvatarUrl(next.avatar_url ?? null);
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [initialUser.userId, supabase]);

  return (
    <AppNavbar
      authed={authed}
      userName={userName}
      userEmail={userEmail}
      avatarUrl={avatarUrl}
      totalItems={totalItems}
      search={searchable ? search : ""}
      onSearchChange={searchable ? setSearch : undefined}
      onSignOut={signOut}
    />
  );
}
