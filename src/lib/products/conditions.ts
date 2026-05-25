export type ProductCondition = "new" | "used";

export const productConditionOptions: { value: ProductCondition; label: string }[] = [
  { value: "new", label: "Baru" },
  { value: "used", label: "Bekas" },
];

export function getProductConditionLabel(condition: ProductCondition | string | null | undefined) {
  return productConditionOptions.find((option) => option.value === condition)?.label ?? "Baru";
}
