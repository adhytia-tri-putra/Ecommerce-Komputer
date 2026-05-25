"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, UserRound } from "lucide-react";

import { BuyerAccountSidebar } from "@/components/account/buyer-account-sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatLongDateId } from "@/lib/formatters";
import { createClient } from "@/lib/supabase/client";
import type { UserProfileSummary } from "@/lib/user/get-current-user-profile-summary";

type ProfilePageClientProps = {
  initialUser: UserProfileSummary;
};

export function ProfilePageClient({ initialUser }: ProfilePageClientProps) {
  const [fullName, setFullName] = useState(initialUser.fullName ?? "");
  const [birthDate, setBirthDate] = useState(initialUser.birthDate ?? "");
  const [avatarUrl, setAvatarUrl] = useState(initialUser.avatarUrl);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const supabase = useMemo(() => createClient(), []);
  const displayName = fullName.trim() || initialUser.email?.split("@")[0] || "Buyer";
  const avatarPreview = useMemo(
    () => (avatarFile ? URL.createObjectURL(avatarFile) : avatarUrl),
    [avatarFile, avatarUrl],
  );

  useEffect(() => {
    if (!avatarFile || !avatarPreview) return;

    return () => {
      URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarFile, avatarPreview]);

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!initialUser.userId) return;

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      let nextAvatarUrl = avatarUrl;

      if (avatarFile) {
        const ext = avatarFile.name.split(".").pop() ?? "jpg";
        const path = `${initialUser.userId}/avatar-${Date.now()}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(path, avatarFile, { upsert: true });

        if (uploadError) throw new Error(uploadError.message);

        const { data } = supabase.storage.from("avatars").getPublicUrl(path);
        nextAvatarUrl = data.publicUrl;
      }

      const { error: updateError } = await supabase.from("profiles").upsert(
        {
          id: initialUser.userId,
          full_name: fullName.trim() || null,
          avatar_url: nextAvatarUrl,
        },
        { onConflict: "id" },
      );

      if (updateError) throw new Error(updateError.message);

      const { error: authUpdateError } = await supabase.auth.updateUser({
        data: { birth_date: birthDate || null },
      });

      if (authUpdateError) throw new Error(authUpdateError.message);

      setAvatarUrl(nextAvatarUrl);
      setSuccess("Biodata berhasil diperbarui.");
      setAvatarFile(null);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Gagal memperbarui biodata.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
      <BuyerAccountSidebar user={{ ...initialUser, fullName, avatarUrl: avatarPreview ?? null }} />

      <section className="rounded-lg bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 pt-5">
          <div className="mb-4 flex items-center gap-2">
            <UserRound className="size-5 text-slate-500" />
            <h1 className="text-xl font-bold">{displayName}</h1>
          </div>
          <div className="flex gap-8 overflow-x-auto text-sm font-semibold">
            <button className="shrink-0 border-b-2 border-[#03ac0e] px-1 pb-3 text-[#03ac0e]">
              Biodata Diri
            </button>
          </div>
        </div>

        <form className="grid gap-8 p-5 md:grid-cols-[292px_1fr]" onSubmit={handleSave}>
          <div>
            <div className="rounded-lg border border-slate-200 p-4 shadow-sm">
              <div className="flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-slate-100 text-slate-400">
                {avatarPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarPreview} alt={displayName} className="size-full object-cover" />
                ) : (
                  <UserRound className="size-16" />
                )}
              </div>
              <label className="mt-4 flex h-10 cursor-pointer items-center justify-center rounded-lg border border-slate-300 text-sm font-semibold hover:border-[#03ac0e] hover:text-[#03ac0e]">
                Pilih Foto
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => setAvatarFile(event.target.files?.[0] ?? null)}
                />
              </label>
              <p className="mt-3 text-xs leading-5 text-slate-500">
                Besar file maksimum 10 MB. Ekstensi yang diperbolehkan: JPG, JPEG, PNG.
              </p>
            </div>
          </div>

          <div className="max-w-2xl">
            <div className="mb-6">
              <h2 className="font-bold text-slate-700">Ubah Biodata Diri</h2>
              <div className="mt-4 grid gap-4 text-sm md:grid-cols-[110px_1fr]">
                <label className="pt-2 text-slate-600">Nama</label>
                <Input value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Nama lengkap" />

                <label className="pt-2 text-slate-600">Tanggal Lahir</label>
                <div>
                  <Input type="date" value={birthDate} onChange={(event) => setBirthDate(event.target.value)} />
                  <p className="mt-1 text-xs text-slate-500">Saat ini: {formatLongDateId(birthDate || null)}</p>
                </div>
              </div>
            </div>

            <div className="mt-6 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
              <p className="font-semibold text-slate-800">Ringkasan Biodata</p>
              <p className="mt-2">Email: {initialUser.email ?? "-"}</p>
              <p className="flex items-center gap-2">
                <CalendarDays className="size-4 text-[#03ac0e]" />
                Tanggal lahir: {formatLongDateId(birthDate || null)}
              </p>
            </div>

            {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            {success && <p className="mt-4 rounded-lg bg-[#e5f8e7] p-3 text-sm text-[#087b12]">{success}</p>}

            <Button type="submit" className="mt-5 bg-[#03ac0e] px-8 hover:bg-[#02940c]" disabled={saving}>
              {saving ? "Menyimpan..." : "Simpan Biodata"}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
