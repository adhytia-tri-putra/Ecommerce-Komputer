"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Heart, Menu, Search, ShoppingCart, Store } from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type AppNavbarProps = {
  authed: boolean;
  userName?: string | null;
  userEmail?: string | null;
  avatarUrl?: string | null;
  totalItems: number;
  search?: string;
  onSearchChange?: (value: string) => void;
  onSignIn?: () => void;
  onSignUp?: () => void;
  onSignOut?: () => void;
};

export function AppNavbar({
  authed,
  userName,
  userEmail,
  avatarUrl,
  totalItems,
  search = "",
  onSearchChange,
  onSignIn,
  onSignUp,
  onSignOut,
}: AppNavbarProps) {
  const router = useRouter();
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement | null>(null);

  const handleSignIn = () => {
    if (onSignIn) return onSignIn();
    router.push("/?auth=signIn");
  };

  const handleSignUp = () => {
    if (onSignUp) return onSignUp();
    router.push("/?auth=signUp");
  };

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!profileRef.current) return;
      if (!profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 mb-5 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-7xl flex-wrap items-center gap-3 px-4 md:flex-nowrap md:px-6">
        <Link
          href="/"
          className="shrink-0 text-2xl font-extrabold leading-none tracking-tight text-[#03ac0e] md:text-[28px]">
          SetupLab
        </Link>

        <div className="order-3 w-full md:order-2 md:mx-auto md:w-auto">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Cari komponen PC, GPU, motherboard..."
              className="h-10 w-full rounded-lg border-slate-300 bg-white pl-9 pr-4 text-sm shadow-none focus-visible:border-[#03ac0e] focus-visible:ring-[#03ac0e]/15 md:w-[560px]"
              value={search}
              onChange={(event) => onSearchChange?.(event.target.value)}
            />
          </div>
        </div>

        <div className="order-2 ml-auto flex shrink-0 items-center gap-2 md:order-3">
          <Link
            href="/wishlist"
            aria-label="Favorites"
            className="inline-flex size-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600">
            <Heart className="size-4" />
          </Link>

          <Link
            href="/cart"
            className="relative inline-flex size-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-[#03ac0e] hover:text-[#03ac0e]">
            <ShoppingCart className="size-4" />
            {totalItems > 0 && (
              <span className="absolute -right-2 -top-2 min-w-5 rounded-full bg-[#ef144a] px-1.5 text-center text-[11px] font-semibold leading-5 text-white">
                {totalItems}
              </span>
            )}
          </Link>

          {authed ? (
            <div ref={profileRef} className="relative">
              <button
                className={cn(
                  "inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2 pr-3 text-sm",
                  profileOpen && "border-slate-300 bg-white",
                )}
                onClick={() => setProfileOpen((prev) => !prev)}>
                <div className="flex size-6 items-center justify-center overflow-hidden rounded-full bg-[#e5f8e7] text-xs font-semibold text-[#03ac0e]">
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarUrl}
                      alt={userName ?? "User"}
                      className="size-full object-cover"
                    />
                  ) : (
                    (userName?.[0] ?? userEmail?.[0] ?? "U").toUpperCase()
                  )}
                </div>
                <span className="max-w-24 truncate">
                  {userName ?? "My Account"}
                </span>
              </button>

              {profileOpen ? (
                <div className="absolute right-0 z-50 mt-2 w-64 rounded-lg border border-slate-200 bg-white p-3 shadow-lg">
                  <div className="mb-3 rounded-lg bg-slate-50 p-2">
                    <p className="truncate text-sm font-semibold">
                      {userName ?? "User"}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {userEmail ?? "-"}
                    </p>
                  </div>

                  <div className="flex flex-col gap-1 text-sm">
                    <Link
                      href="/profile"
                      className="rounded-md px-2 py-1.5 hover:bg-slate-100">
                      Profile Saya
                    </Link>
                    <Link
                      href="/orders"
                      className="rounded-md px-2 py-1.5 hover:bg-slate-100">
                      Pesanan Saya
                    </Link>
                    <Link
                      href="/seller/dashboard"
                      className="rounded-md px-2 py-1.5 hover:bg-slate-100"
                      onClick={() => setProfileOpen(false)}>
                      <span className="inline-flex items-center gap-2">
                        <Store className="size-4" />
                        Seller Dashboard
                      </span>
                    </Link>
                    <button
                      className="rounded-md px-2 py-1.5 text-left text-red-600 hover:bg-red-50"
                      onClick={() => {
                        setProfileOpen(false);
                        onSignOut?.();
                      }}>
                      Logout
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={handleSignIn}>
                Sign In
              </Button>
              <Button
                size="sm"
                className="bg-[#03ac0e] text-white hover:bg-[#02940c]"
                onClick={handleSignUp}>
                Join
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
