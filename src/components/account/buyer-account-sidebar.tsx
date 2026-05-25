"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clock3, ReceiptText, UserRound } from "lucide-react";

import type { UserProfileSummary } from "@/lib/user/get-current-user-profile-summary";

type BuyerAccountSidebarProps = {
  user: UserProfileSummary;
};

const menuItems = [
  { href: "/profile", label: "Biodata Diri", icon: UserRound },
  { href: "/pending-payments", label: "Menunggu Pembayaran", icon: Clock3 },
  { href: "/orders", label: "Daftar Transaksi", icon: ReceiptText },
];

export function BuyerAccountSidebar({ user }: BuyerAccountSidebarProps) {
  const pathname = usePathname();
  const displayName = user.fullName?.trim() || user.email?.split("@")[0] || "Buyer";

  return (
    <aside className="h-fit rounded-lg bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-slate-100 p-4">
        <div className="flex size-12 items-center justify-center overflow-hidden rounded-full bg-[#e5f8e7] text-lg font-bold text-[#03ac0e]">
          {user.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.avatarUrl} alt={displayName} className="size-full object-cover" />
          ) : (
            displayName[0]?.toUpperCase()
          )}
        </div>
        <div className="min-w-0">
          <p className="truncate font-semibold">{displayName}</p>
          <p className="truncate text-xs text-slate-500">{user.email ?? "-"}</p>
        </div>
      </div>

      <nav className="p-3 text-sm">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`mt-2 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left first:mt-0 ${
                active
                  ? "bg-[#e5f8e7] font-semibold text-[#03ac0e]"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Icon className="size-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
