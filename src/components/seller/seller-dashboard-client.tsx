"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Clock3, GripVertical, ImagePlus, Store, Trash2, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCurrency, formatDateTimeId } from "@/lib/formatters";
import { getProductConditionLabel, productConditionOptions, type ProductCondition } from "@/lib/products/conditions";
import { sortProductImages } from "@/lib/products/images";
import { createClient } from "@/lib/supabase/client";

type Category = {
  id: string;
  name: string;
};

type ProductRow = {
  id: string;
  product_code: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  stock: number;
  product_condition: ProductCondition | null;
  category_id: string | null;
  is_active: boolean;
  created_at: string;
  product_images: { path: string; is_primary: boolean; sort_order: number | null }[] | null;
};

type SellerOrderRow = {
  id: string;
  status: string;
  payment_status: string | null;
  total_amount: number;
  created_at: string;
  order_items: {
    quantity: number;
    unit_price: number;
    products: { name: string | null } | { name: string | null }[] | null;
  }[] | null;
};

type SellerDashboardClientProps = {
  isAuthenticated: boolean;
  displayName: string | null;
  avatarUrl: string | null;
  storeOpenTime: string | null;
  storeCloseTime: string | null;
  sellerId: string | null;
};

type DashboardSection = "profile" | "create" | "list" | "orders";

type ProductForm = {
  id?: string;
  product_code: string;
  name: string;
  description: string;
  price: string;
  stock: string;
  product_condition: ProductCondition;
  category_id: string;
  is_active: boolean;
};

type ProductImageDraft = {
  id: string;
  file?: File;
  path?: string;
  url: string;
};

const initialForm: ProductForm = {
  product_code: "",
  name: "",
  description: "",
  price: "",
  stock: "",
  product_condition: "new",
  category_id: "",
  is_active: true,
};

function toSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function createProductCode() {
  return `PCV-${crypto.randomUUID().replaceAll("-", "").slice(0, 8).toUpperCase()}`;
}

function getOrderProductName(product: { name: string | null } | { name: string | null }[] | null) {
  if (Array.isArray(product)) {
    return product[0]?.name ?? "Produk";
  }

  return product?.name ?? "Produk";
}

function isPaidOrder(order: SellerOrderRow) {
  return order.payment_status === "paid";
}

function getSellerOrderStatus(order: SellerOrderRow) {
  return isPaidOrder(order) ? "success" : order.status;
}

function getSellerPaymentLabel(order: SellerOrderRow) {
  if (order.payment_status === "paid") return "Berhasil";
  if (order.payment_status === "failed") return "Gagal";
  if (order.payment_status === "pending") return "Menunggu pembayaran";
  return "Belum dibayar";
}

function revokeProductImageUrls(images: ProductImageDraft[]) {
  images.forEach((image) => {
    if (image.file) URL.revokeObjectURL(image.url);
  });
}

export function SellerDashboardClient({
  isAuthenticated,
  displayName,
  avatarUrl,
  storeOpenTime,
  storeCloseTime,
  sellerId,
}: SellerDashboardClientProps) {
  const [loading, setLoading] = useState(isAuthenticated);
  const [saving, setSaving] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [orders, setOrders] = useState<SellerOrderRow[]>([]);
  const [form, setForm] = useState<ProductForm>(initialForm);
  const [productImages, setProductImages] = useState<ProductImageDraft[]>([]);
  const [draggingImageId, setDraggingImageId] = useState<string | null>(null);
  const [dragOverImageId, setDragOverImageId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<DashboardSection>("profile");
  const [sellerName, setSellerName] = useState(displayName ?? "");
  const [sellerAvatarUrl, setSellerAvatarUrl] = useState<string | null>(avatarUrl);
  const [sellerAvatarFile, setSellerAvatarFile] = useState<File | null>(null);
  const [storeOpenTimeValue, setStoreOpenTimeValue] = useState((storeOpenTime ?? "").slice(0, 5));
  const [storeCloseTimeValue, setStoreCloseTimeValue] = useState((storeCloseTime ?? "").slice(0, 5));
  const [cancelingOrderId, setCancelingOrderId] = useState<string | null>(null);

  const categoryMap = useMemo(() => {
    return new Map(categories.map((category) => [category.id, category.name]));
  }, [categories]);

  const supabase = useMemo(() => createClient(), []);

  const currentSlug = useMemo(() => toSlug(form.name), [form.name]);
  const sellerAvatarPreview = sellerAvatarFile ? URL.createObjectURL(sellerAvatarFile) : sellerAvatarUrl;

  const getPublicImageUrl = (path: string) => {
    const { data } = supabase.storage.from("product-images").getPublicUrl(path);
    return data.publicUrl;
  };

  const loadData = useCallback(async () => {
    if (!sellerId) return;

    setLoading(true);
    setError(null);
    setCategoryError(null);

    const [
      { data: categoriesData, error: categoriesError },
      { data: productsData, error: productsError },
      { data: ordersData, error: ordersError },
    ] = await Promise.all([
      supabase.from("categories").select("id, name").order("name", { ascending: true }),
      supabase
        .from("products")
        .select("id, product_code, name, slug, description, price, stock, product_condition, category_id, is_active, created_at, product_images(path, is_primary, sort_order)")
        .eq("seller_id", sellerId)
        .order("created_at", { ascending: false }),
      supabase
        .from("orders")
        .select("id, status, payment_status, total_amount, created_at, order_items!inner(quantity, unit_price, products!inner(name))")
        .eq("order_items.products.seller_id", sellerId)
        .order("created_at", { ascending: false }),
    ]);

    if (productsError || ordersError) {
      setError(productsError?.message ?? ordersError?.message ?? "Gagal memuat data dashboard.");
      setLoading(false);
      return;
    }

    if (categoriesError) {
      setCategoryError(`Kategori gagal dimuat: ${categoriesError.message}`);
      setCategories([]);
    } else {
      setCategories((categoriesData ?? []) as Category[]);
    }

    setProducts((productsData ?? []) as ProductRow[]);
    setOrders((ordersData ?? []) as SellerOrderRow[]);
    setLoading(false);
  }, [sellerId, supabase]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);

    const channel = supabase
      .channel("seller-dashboard-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => {
        void loadData();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "product_images" }, () => {
        void loadData();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        void loadData();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "order_items" }, () => {
        void loadData();
      })
      .subscribe();

    return () => {
      window.clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [isAuthenticated, loadData, supabase]);

  const resetForm = () => {
    setForm(initialForm);
    setProductImages((current) => {
      revokeProductImageUrls(current);
      return [];
    });
    setDraggingImageId(null);
    setDragOverImageId(null);
  };

  const handleSellerProfileSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!sellerId) {
      setProfileError("Session seller tidak ditemukan. Silakan login ulang.");
      return;
    }

    setProfileSaving(true);
    setProfileError(null);
    setProfileSuccess(null);

    try {
      let nextAvatarUrl = sellerAvatarUrl;

      if (sellerAvatarFile) {
        const ext = sellerAvatarFile.name.split(".").pop() ?? "jpg";
        const path = `${sellerId}/seller-avatar-${Date.now()}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(path, sellerAvatarFile, { upsert: true });

        if (uploadError) throw new Error(uploadError.message);

        const { data } = supabase.storage.from("avatars").getPublicUrl(path);
        nextAvatarUrl = data.publicUrl;
      }

      const { error: updateError } = await supabase.from("seller_profiles").upsert(
        {
          user_id: sellerId,
          store_name: sellerName.trim() || null,
          avatar_url: nextAvatarUrl,
          store_open_time: storeOpenTimeValue || null,
          store_close_time: storeCloseTimeValue || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );

      if (updateError) throw new Error(updateError.message);

      setSellerAvatarUrl(nextAvatarUrl);
      setSellerAvatarFile(null);
      setProfileSuccess("Profil toko berhasil diperbarui.");
    } catch (submitError) {
      setProfileError(submitError instanceof Error ? submitError.message : "Gagal menyimpan profil toko.");
    } finally {
      setProfileSaving(false);
    }
  };

  const handleEdit = (product: ProductRow) => {
    setError(null);
    setSuccess(null);
    setForm({
      id: product.id,
      product_code: product.product_code,
      name: product.name,
      description: product.description ?? "",
      price: String(product.price),
      stock: String(product.stock),
      product_condition: product.product_condition ?? "new",
      category_id: product.category_id ?? "",
      is_active: product.is_active,
    });
    setProductImages((current) => {
      revokeProductImageUrls(current);
      return sortProductImages(product.product_images).map((image) => ({
        id: `existing-${image.path}`,
        path: image.path,
        url: getPublicImageUrl(image.path),
      }));
    });
    setDraggingImageId(null);
    setDragOverImageId(null);
    setActiveSection("create");
  };

  const handleDelete = async (id: string) => {
    setError(null);
    setSuccess(null);

    const confirmed = window.confirm("Hapus produk ini?");
    if (!confirmed) return;

    const { data: imageRows } = await supabase.from("product_images").select("path").eq("product_id", id);
    if (imageRows && imageRows.length > 0) {
      await supabase.storage.from("product-images").remove(imageRows.map((row) => row.path));
      await supabase.from("product_images").delete().eq("product_id", id);
    }

    const { error: deleteError } = await supabase.from("products").delete().eq("id", id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    setSuccess("Produk berhasil dihapus.");
    await loadData();
  };

  const syncProductImages = async (productId: string) => {
    const { data: existingRows, error: existingError } = await supabase
      .from("product_images")
      .select("path")
      .eq("product_id", productId);

    if (existingError) throw new Error(existingError.message);

    const imageRows: { product_id: string; path: string; is_primary: boolean; sort_order: number }[] = [];

    for (const [index, image] of productImages.entries()) {
      let path = image.path;

      if (image.file) {
        const file = image.file;
        const ext = file.name.split(".").pop() ?? "jpg";
        path = `seller/${productId}-${Date.now()}-${index}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("product-images")
          .upload(path, file, { upsert: true });

        if (uploadError) throw new Error(uploadError.message);
      }

      if (!path) {
        throw new Error("Gagal membaca path gambar produk.");
      }

      imageRows.push({ product_id: productId, path, is_primary: index === 0, sort_order: index });
    }

    const { error: deleteError } = await supabase.from("product_images").delete().eq("product_id", productId);
    if (deleteError) throw new Error(deleteError.message);

    if (imageRows.length > 0) {
      const { error: imageInsertError } = await supabase.from("product_images").insert(imageRows);
      if (imageInsertError) throw new Error(imageInsertError.message);
    }

    const keptPaths = new Set(imageRows.map((image) => image.path));
    const removedPaths = (existingRows ?? [])
      .map((image) => image.path)
      .filter((path) => !keptPaths.has(path));

    if (removedPaths.length > 0) {
      await supabase.storage.from("product-images").remove(removedPaths);
    }
  };

  const handleProductImagesChange = (files: FileList | null) => {
    const selectedFiles = Array.from(files ?? []);

    if (selectedFiles.length === 0) return;

    setProductImages((current) => {
      const nextImages = selectedFiles.map((file) => ({
        id: crypto.randomUUID(),
        file,
        url: URL.createObjectURL(file),
      }));

      return [...current, ...nextImages];
    });
  };

  const reorderProductImages = (sourceImageId: string, targetImageId: string) => {
    setProductImages((current) => {
      const sourceIndex = current.findIndex((image) => image.id === sourceImageId);
      const targetIndex = current.findIndex((image) => image.id === targetImageId);

      if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) {
        return current;
      }

      const next = [...current];
      const [image] = next.splice(sourceIndex, 1);
      next.splice(targetIndex, 0, image);
      return next;
    });
  };

  const handleProductImageDragStart = (event: React.DragEvent<HTMLDivElement>, imageId: string) => {
    setDraggingImageId(imageId);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", imageId);
  };

  const handleProductImageDragOver = (event: React.DragEvent<HTMLDivElement>, imageId: string) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setDragOverImageId(imageId);
  };

  const handleProductImageDrop = (event: React.DragEvent<HTMLDivElement>, targetImageId: string) => {
    event.preventDefault();

    const sourceImageId = event.dataTransfer.getData("text/plain") || draggingImageId;
    if (sourceImageId) {
      reorderProductImages(sourceImageId, targetImageId);
    }

    setDraggingImageId(null);
    setDragOverImageId(null);
  };

  const handleProductImageDragEnd = () => {
    setDraggingImageId(null);
    setDragOverImageId(null);
  };

  const moveProductImage = (imageId: string, direction: -1 | 1) => {
    setProductImages((current) => {
      const index = current.findIndex((image) => image.id === imageId);
      const nextIndex = index + direction;

      if (index < 0 || nextIndex < 0 || nextIndex >= current.length) {
        return current;
      }

      const next = [...current];
      const [image] = next.splice(index, 1);
      next.splice(nextIndex, 0, image);
      return next;
    });
  };

  const removeProductImage = (imageId: string) => {
    setProductImages((current) => {
      const removed = current.find((image) => image.id === imageId);
      if (removed?.file) URL.revokeObjectURL(removed.url);
      return current.filter((image) => image.id !== imageId);
    });
    setDraggingImageId((current) => (current === imageId ? null : current));
    setDragOverImageId((current) => (current === imageId ? null : current));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError(null);
    setSuccess(null);
    setSaving(true);

    if (!sellerId) {
      setError("Session seller tidak ditemukan. Silakan login ulang.");
      setSaving(false);
      return;
    }

    const payload = {
      name: form.name.trim(),
      product_code: form.id ? form.product_code : createProductCode(),
      slug: currentSlug,
      description: form.description.trim() || null,
      price: Number(form.price),
      stock: Number(form.stock),
      product_condition: form.product_condition,
      category_id: form.category_id || null,
      is_active: form.is_active,
    };

    if (!payload.name || !payload.slug || Number.isNaN(payload.price) || Number.isNaN(payload.stock)) {
      setError("Nama, price, dan stock wajib diisi dengan format benar.");
      setSaving(false);
      return;
    }

    try {
      let productId = form.id;

      if (form.id) {
        const { error: updateError } = await supabase
          .from("products")
          .update(payload)
          .eq("id", form.id);
        if (updateError) throw new Error(updateError.message);
      } else {
        const { data: inserted, error: insertError } = await supabase
          .from("products")
          .insert({ ...payload, seller_id: sellerId })
          .select("id")
          .single();
        if (insertError) throw new Error(insertError.message);
        productId = inserted.id;
      }

      if (productId && (form.id || productImages.length > 0)) {
        await syncProductImages(productId);
      }

      setSuccess(form.id ? "Produk berhasil diupdate." : "Produk berhasil ditambahkan.");
      resetForm();
      await loadData();
      setActiveSection("list");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Gagal menyimpan produk.");
    } finally {
      setSaving(false);
    }
  };

  const handleOrderStatus = async (orderId: string, status: string) => {
    const currentOrder = orders.find((order) => order.id === orderId);

    if (currentOrder?.payment_status === "paid") {
      setError("Order yang sudah dibayar tidak bisa dicancel atau diubah dari dashboard seller.");
      return;
    }

    if (status === "cancelled") {
      await handleCancelOrder(orderId);
      return;
    }

    const { error: updateError } = await supabase.from("orders").update({ status }).eq("id", orderId);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setSuccess("Status pesanan berhasil diperbarui.");
    await loadData();
  };

  const handleCancelOrder = async (orderId: string) => {
    const currentOrder = orders.find((order) => order.id === orderId);

    if (currentOrder?.payment_status === "paid") {
      setError("Order yang sudah dibayar tidak bisa dicancel.");
      return;
    }

    const confirmed = window.confirm("Batalkan pesanan ini?");
    if (!confirmed) return;

    setCancelingOrderId(orderId);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch("/api/orders/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      const result = (await response.json()) as { message?: string };

      if (!response.ok) {
        throw new Error(result.message ?? "Gagal membatalkan pesanan.");
      }

      setSuccess(result.message ?? "Pesanan berhasil dibatalkan.");
      await loadData();
    } catch (cancelError) {
      setError(cancelError instanceof Error ? cancelError.message : "Gagal membatalkan pesanan.");
    } finally {
      setCancelingOrderId(null);
    }
  };

  if (!isAuthenticated) {
    return <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-700">Silakan login dulu untuk akses dashboard seller.</p>;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
      <aside className="rounded-2xl bg-white p-4 shadow-sm">
        <p className="text-sm text-slate-500">Seller</p>
        <div className="mt-2 flex items-center gap-3">
          <div className="flex size-12 items-center justify-center overflow-hidden rounded-full bg-[#e5f8e7] text-[#03ac0e]">
            {sellerAvatarPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={sellerAvatarPreview} alt={sellerName || "Seller"} className="size-full object-cover" />
            ) : (
              <Store className="size-5" />
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold">{sellerName || "Regular Shop"}</p>
            <p className="truncate text-xs text-slate-500">
              {storeOpenTimeValue && storeCloseTimeValue
                ? `${storeOpenTimeValue} - ${storeCloseTimeValue}`
                : "Jam toko belum diatur"}
            </p>
          </div>
        </div>
        <div className="mt-4 space-y-2 text-sm">
          <button className={`block w-full rounded-lg px-3 py-2 text-left ${activeSection === "profile" ? "bg-emerald-50 font-medium text-emerald-700" : "text-slate-600"}`} onClick={() => setActiveSection("profile")}>Profil Toko</button>
          <button className={`block w-full rounded-lg px-3 py-2 text-left ${activeSection === "create" ? "bg-emerald-50 font-medium text-emerald-700" : "text-slate-600"}`} onClick={() => setActiveSection("create")}>Tambah Produk</button>
          <button className={`block w-full rounded-lg px-3 py-2 text-left ${activeSection === "list" ? "bg-emerald-50 font-medium text-emerald-700" : "text-slate-600"}`} onClick={() => setActiveSection("list")}>Daftar Produk</button>
          <button className={`block w-full rounded-lg px-3 py-2 text-left ${activeSection === "orders" ? "bg-emerald-50 font-medium text-emerald-700" : "text-slate-600"}`} onClick={() => setActiveSection("orders")}>Pesanan Masuk</button>
        </div>
      </aside>

      <div className="space-y-6">
        {activeSection === "profile" && (
          <section className="rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold">Profil Toko</h2>
            <p className="mt-1 text-sm text-slate-500">Atur avatar, nama toko, jam buka, dan jam tutup toko.</p>

            <form className="mt-5 grid gap-6 md:grid-cols-[260px_1fr]" onSubmit={handleSellerProfileSubmit}>
              <div>
                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-slate-100 text-slate-400">
                    {sellerAvatarPreview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={sellerAvatarPreview} alt={sellerName || "Seller"} className="size-full object-cover" />
                    ) : (
                      <UserRound className="size-16" />
                    )}
                  </div>
                  <label className="mt-4 flex h-10 cursor-pointer items-center justify-center rounded-lg border border-slate-300 text-sm font-semibold hover:border-[#03ac0e] hover:text-[#03ac0e]">
                    Pilih Avatar
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(event) => setSellerAvatarFile(event.target.files?.[0] ?? null)}
                    />
                  </label>
                </div>
              </div>

              <div className="max-w-xl space-y-4">
                <div>
                  <label className="text-sm font-medium text-slate-700">Nama Toko / Seller</label>
                  <Input
                    className="mt-2"
                    value={sellerName}
                    onChange={(event) => setSellerName(event.target.value)}
                    placeholder="Nama toko"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                      <Clock3 className="size-4 text-[#03ac0e]" />
                      Jam Buka
                    </label>
                    <Input
                      className="mt-2"
                      type="time"
                      value={storeOpenTimeValue}
                      onChange={(event) => setStoreOpenTimeValue(event.target.value)}
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                      <Clock3 className="size-4 text-[#03ac0e]" />
                      Jam Tutup
                    </label>
                    <Input
                      className="mt-2"
                      type="time"
                      value={storeCloseTimeValue}
                      onChange={(event) => setStoreCloseTimeValue(event.target.value)}
                    />
                  </div>
                </div>

                {profileError && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{profileError}</p>}
                {profileSuccess && <p className="rounded-lg bg-[#e5f8e7] p-3 text-sm text-[#087b12]">{profileSuccess}</p>}

                <Button type="submit" className="bg-[#03ac0e] px-8 hover:bg-[#02940c]" disabled={profileSaving}>
                  {profileSaving ? "Menyimpan..." : "Simpan Profil Toko"}
                </Button>
              </div>
            </form>
          </section>
        )}

        {activeSection === "create" && (
          <section className="rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold">{form.id ? "Edit Produk" : "Tambah Produk"}</h2>
            <p className="mt-1 text-sm text-slate-500">Isi data produk, atur gambar utama, lalu simpan ke katalog.</p>

            <form className="mt-4 grid gap-3 md:grid-cols-2" onSubmit={handleSubmit}>
              <Input placeholder="Nama produk" value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} />
              <Input placeholder="Harga" type="number" value={form.price} onChange={(event) => setForm((prev) => ({ ...prev, price: event.target.value }))} />
              <textarea
                className="w-full resize-none rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none transition focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:col-span-2"
                placeholder="Deskripsi"
                rows={Math.min(4, Math.max(1, form.description.split("\n").length))}
                style={{ maxHeight: "120px", overflowY: "auto" }}
                value={form.description}
                onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
              />
              <Input placeholder="Stock" type="number" value={form.stock} onChange={(event) => setForm((prev) => ({ ...prev, stock: event.target.value }))} />
              <select
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
                value={form.product_condition}
                onChange={(event) => setForm((prev) => ({ ...prev, product_condition: event.target.value as ProductCondition }))}
              >
                {productConditionOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    Kondisi: {option.label}
                  </option>
                ))}
              </select>

              <select
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm md:col-span-2"
                value={form.category_id}
                onChange={(event) => setForm((prev) => ({ ...prev, category_id: event.target.value }))}
              >
                <option value="">Tanpa Kategori</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </select>
              {categoryError && <p className="text-xs text-red-600 md:col-span-2">{categoryError}</p>}

              <div className="md:col-span-2">
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-slate-700">Gambar Produk</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {productImages.length > 0
                          ? `${productImages.length} gambar dipilih. Foto pertama menjadi utama.`
                          : "Pilih satu atau beberapa gambar produk."}
                      </p>
                    </div>
                    <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm hover:border-[#03ac0e] hover:text-[#03ac0e]">
                      <ImagePlus className="size-4" />
                      Pilih Gambar
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(event) => {
                          handleProductImagesChange(event.target.files);
                          event.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                </div>

                {productImages.length > 0 && (
                  <div className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {productImages.map((image, index) => (
                      <div
                        key={image.id}
                        draggable
                        className={`cursor-grab rounded-lg border bg-white p-2 transition active:cursor-grabbing ${
                          draggingImageId === image.id ? "opacity-60" : ""
                        } ${
                          dragOverImageId === image.id && draggingImageId !== image.id
                            ? "border-[#03ac0e] ring-2 ring-[#03ac0e]/20"
                            : "border-slate-200"
                        }`}
                        onDragEnd={handleProductImageDragEnd}
                        onDragLeave={() => setDragOverImageId((current) => (current === image.id ? null : current))}
                        onDragOver={(event) => handleProductImageDragOver(event, image.id)}
                        onDragStart={(event) => handleProductImageDragStart(event, image.id)}
                        onDrop={(event) => handleProductImageDrop(event, image.id)}
                      >
                        <div className="flex aspect-square items-center justify-center overflow-hidden rounded-md bg-slate-100">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={image.url} alt={`Preview ${index + 1}`} className="size-full object-cover" />
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className="flex min-w-0 items-center gap-1 truncate text-xs text-slate-500">
                            <GripVertical className="size-3.5 shrink-0" />
                            <span className="truncate">{index === 0 ? "Utama" : `Gambar ${index + 1}`}</span>
                          </span>
                          <div className="flex gap-1">
                            <button
                              aria-label="Naikkan urutan gambar"
                              className="inline-flex size-7 items-center justify-center rounded-md border border-slate-200 hover:border-[#03ac0e] hover:text-[#03ac0e] disabled:opacity-40"
                              disabled={index === 0}
                              type="button"
                              onClick={() => moveProductImage(image.id, -1)}
                            >
                              <ArrowUp className="size-4" />
                            </button>
                            <button
                              aria-label="Turunkan urutan gambar"
                              className="inline-flex size-7 items-center justify-center rounded-md border border-slate-200 hover:border-[#03ac0e] hover:text-[#03ac0e] disabled:opacity-40"
                              disabled={index === productImages.length - 1}
                              type="button"
                              onClick={() => moveProductImage(image.id, 1)}
                            >
                              <ArrowDown className="size-4" />
                            </button>
                            <button
                              aria-label="Hapus gambar"
                              className="inline-flex size-7 items-center justify-center rounded-md border border-red-100 text-red-600 hover:bg-red-50"
                              type="button"
                              onClick={() => removeProductImage(image.id)}
                            >
                              <Trash2 className="size-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700 md:col-span-2">
                <input type="checkbox" checked={form.is_active} onChange={(event) => setForm((prev) => ({ ...prev, is_active: event.target.checked }))} />
                Produk aktif
              </label>

              {error && <p className="text-sm text-red-600 md:col-span-2">{error}</p>}
              {success && <p className="text-sm text-emerald-700 md:col-span-2">{success}</p>}

              <div className="flex gap-2 md:col-span-2">
                <Button type="submit" disabled={saving}>{saving ? "Menyimpan..." : form.id ? "Update" : "Tambah"}</Button>
                <Button type="button" variant="outline" onClick={resetForm}>Reset</Button>
              </div>
            </form>
          </section>
        )}

        {activeSection === "list" && (
          <section className="rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold">Daftar Produk</h2>
            <p className="mt-1 text-sm text-slate-500">Total {products.length} produk (realtime).</p>

            {loading ? (
              <p className="mt-4 text-sm text-slate-500">Memuat data...</p>
            ) : (
              <div className="mt-4 space-y-3">
                {products.map((product) => {
                  const sortedImages = sortProductImages(product.product_images);
                  const primaryImage = sortedImages[0];
                  const imageUrl = primaryImage ? getPublicImageUrl(primaryImage.path) : null;

                  return (
                    <div key={product.id} className="rounded-xl border p-3">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex gap-3">
                          <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-lg bg-slate-100 text-xs text-slate-500">
                            {imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={imageUrl} alt={product.name} className="h-full w-full object-cover" />
                            ) : (
                              "No Image"
                            )}
                          </div>
                          <div>
                            <p className="font-medium">{product.name}</p>
                            <p className="mt-1 text-sm text-slate-600">{product.description || "Tanpa deskripsi"}</p>
                            <p className="mt-1 text-sm text-slate-700">
                              {formatCurrency(product.price)} | Stok {product.stock} | {getProductConditionLabel(product.product_condition)} | {product.is_active ? "Aktif" : "Nonaktif"}
                            </p>
                            <p className="text-xs text-slate-500">Kategori: {product.category_id ? categoryMap.get(product.category_id) ?? "-" : "Tanpa Kategori"}</p>
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" onClick={() => handleEdit(product)}>Edit</Button>
                          <Button size="sm" variant="destructive" onClick={() => void handleDelete(product.id)}>Hapus</Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {activeSection === "orders" && (
          <section className="rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold">Pesanan Masuk</h2>
            <p className="mt-1 text-sm text-slate-500">Pantau dan update status pesanan buyer.</p>

            <div className="mt-4 space-y-3">
              {orders.map((order) => (
                <div key={order.id} className="rounded-xl border p-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-medium">Order #{order.id.slice(0, 8)}</p>
                      <p className="text-xs text-slate-500">{formatDateTimeId(order.created_at)}</p>
                      <p className="text-sm font-semibold">{formatCurrency(order.total_amount)}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        Payment: <span className={isPaidOrder(order) ? "font-semibold text-[#03ac0e]" : "capitalize"}>{getSellerPaymentLabel(order)}</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <select
                        className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm disabled:bg-slate-50 disabled:text-slate-500"
                        value={getSellerOrderStatus(order)}
                        disabled={isPaidOrder(order)}
                        onChange={(event) => void handleOrderStatus(order.id, event.target.value)}
                      >
                        <option value="pending">pending</option>
                        <option value="waiting_payment">waiting_payment</option>
                        <option value="success">success</option>
                        <option value="processing">processing</option>
                        <option value="shipped">shipped</option>
                        <option value="completed">completed</option>
                        <option value="cancelled">cancelled</option>
                      </select>
                      {!isPaidOrder(order) && order.status !== "cancelled" && order.status !== "completed" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                          disabled={cancelingOrderId === order.id}
                          onClick={() => void handleCancelOrder(order.id)}
                        >
                          {cancelingOrderId === order.id ? "Membatalkan..." : "Batalkan Pesanan"}
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="mt-2 space-y-1 text-sm text-slate-600">
                    {(order.order_items ?? []).map((item, idx) => (
                      <p key={`${order.id}-${idx}`}>
                        {getOrderProductName(item.products)} | {item.quantity} x {formatCurrency(item.unit_price)}
                      </p>
                    ))}
                  </div>
                </div>
              ))}

              {orders.length === 0 && (
                <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-500">Belum ada pesanan masuk.</p>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
