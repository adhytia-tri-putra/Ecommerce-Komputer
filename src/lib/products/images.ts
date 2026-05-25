export type ProductImageRow = {
  path: string;
  is_primary?: boolean | null;
  sort_order?: number | null;
};

export function sortProductImages<T extends ProductImageRow>(images: T[] | null | undefined) {
  return [...(images ?? [])].sort((left, right) => {
    if (left.is_primary !== right.is_primary) {
      return Number(Boolean(right.is_primary)) - Number(Boolean(left.is_primary));
    }

    return (left.sort_order ?? 0) - (right.sort_order ?? 0);
  });
}

export function getProductImagePublicUrl(path: string) {
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!baseUrl) return null;

  return `${baseUrl.replace(/\/$/, "")}/storage/v1/object/public/product-images/${path}`;
}

export function getProductImagePublicUrls(images: ProductImageRow[] | null | undefined) {
  return sortProductImages(images)
    .map((image) => getProductImagePublicUrl(image.path))
    .filter((url): url is string => Boolean(url));
}
