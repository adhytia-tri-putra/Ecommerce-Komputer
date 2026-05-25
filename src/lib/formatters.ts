const currencyFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const longDateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

export function formatCurrency(value: number | string) {
  return currencyFormatter.format(Number(value));
}

export function formatDateTimeId(value: string | number | Date) {
  return new Date(value).toLocaleString("id-ID");
}

export function formatLongDateId(value: string | null) {
  if (!value) return "-";

  return longDateFormatter.format(new Date(value));
}
