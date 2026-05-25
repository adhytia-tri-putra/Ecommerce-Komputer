"use client";

import { useMemo, useState } from "react";

type ProductImageGalleryProps = {
  name: string;
  category: string;
  imageUrls: string[];
};

export function ProductImageGallery({ name, category, imageUrls }: ProductImageGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selectedImage = useMemo(() => imageUrls[selectedIndex] ?? imageUrls[0] ?? null, [imageUrls, selectedIndex]);

  return (
    <div>
      <div className="flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-white text-slate-500 shadow-sm">
        {selectedImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={selectedImage} alt={name} className="size-full object-cover" />
        ) : (
          category
        )}
      </div>

      {imageUrls.length > 1 && (
        <div className="mt-3 grid grid-cols-5 gap-2">
          {imageUrls.map((imageUrl, index) => (
            <button
              key={`${imageUrl}-${index}`}
              className={`flex aspect-square items-center justify-center overflow-hidden rounded-lg border bg-white ${
                selectedIndex === index ? "border-[#03ac0e]" : "border-slate-200"
              }`}
              type="button"
              onClick={() => setSelectedIndex(index)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imageUrl} alt={`${name} ${index + 1}`} className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
