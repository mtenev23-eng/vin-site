export const SALE_TYPE_GROUPS: Record<string, string[]> = {
  "Pure Sale": [
    "Pure Sale",
    "PURE_SALE"
  ],
  "Minimum Bid": [
    "Minimum Bid",
    "MINIMUM_BID",
    "On Minimum Bid"
  ],
  "On Approval": [
    "On Approval",
    "ON_APPROVAL"
  ]
};

export function normalizeSaleType(
  value: string | null | undefined
) {
  if (!value) return null;

  const normalized = value.trim().toUpperCase();

  for (const [label, variants] of Object.entries(
    SALE_TYPE_GROUPS
  )) {
    if (
      variants.some(
        variant => variant.toUpperCase() === normalized
      )
    ) {
      return label;
    }
  }

  return null;
}

export default function AuctionSaleType({
  value
}: {
  value: string | null | undefined;
}) {
  const saleType = normalizeSaleType(value);

  if (!saleType) return null;

  const color =
    saleType === "Pure Sale"
      ? "border-green-500/30 bg-green-500/10 text-green-700"
      : saleType === "Minimum Bid"
        ? "border-yellow-500/30 bg-yellow-500/10 text-yellow-700"
        : "border-blue-500/30 bg-blue-500/10 text-blue-700";

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-bold ${color}`}
    >
      {saleType}
    </span>
  );
}
