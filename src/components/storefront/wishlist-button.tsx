"use client";

import { useEffect, useMemo, useState } from "react";
import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type WishlistButtonProps = {
  productId: string;
  className?: string;
  compact?: boolean;
};

export function WishlistButton({ productId, className, compact = false }: WishlistButtonProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [wishlistId, setWishlistId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;

    const loadWishlist = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      const { data } = await supabase
        .from("wishlists")
        .select("id")
        .eq("user_id", user.id)
        .eq("product_id", productId)
        .maybeSingle();

      if (mounted) setWishlistId(data?.id ?? null);
    };

    void loadWishlist();

    return () => {
      mounted = false;
    };
  }, [productId, supabase]);

  const toggleWishlist = async () => {
    setLoading(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/?auth=signIn");
        return;
      }

      if (wishlistId) {
        const { error } = await supabase.from("wishlists").delete().eq("id", wishlistId);
        if (!error) setWishlistId(null);
        return;
      }

      const { data, error } = await supabase
        .from("wishlists")
        .insert({ user_id: user.id, product_id: productId })
        .select("id")
        .single();

      if (!error) setWishlistId(data.id);
    } finally {
      setLoading(false);
    }
  };

  if (compact) {
    return (
      <button
        type="button"
        aria-label="Wishlist"
        className={cn(
          "inline-flex size-8 items-center justify-center rounded-full bg-white text-slate-500 shadow-sm hover:text-[#03ac0e]",
          wishlistId && "text-[#03ac0e]",
          className,
        )}
        disabled={loading}
        aria-pressed={Boolean(wishlistId)}
        onClick={toggleWishlist}>
        <Heart className={cn("size-4", wishlistId && "fill-current")} />
      </button>
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      className={cn("border-slate-200", wishlistId && "border-[#03ac0e] text-[#03ac0e]", className)}
      disabled={loading}
      aria-pressed={Boolean(wishlistId)}
      onClick={toggleWishlist}>
      <Heart className={cn("size-4", wishlistId && "fill-current")} />
      Wishlist
    </Button>
  );
}
