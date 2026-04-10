export function formatPrice(amount: number): string {
  return new Intl.NumberFormat("fr-CM", {
    style:    "currency",
    currency: "XAF",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function calculateMonthly(price: number, months: number, rate: number): number {
  const total = price * (1 + rate / 100);
  return Math.round(total / months);
}
