export type FeeBracket = {
  rates: Record<string, number>;
  default_rate?: number;
  default_amount?: number;
};

export type AuctionFeeRules = {
  buyer_fee: FeeBracket;
  virtual_fee: FeeBracket;
  gate_fee?: number;
  broker_fee?: number;
  environmental_fee?: number;
  postal_fee?: number;
  documentation_fee?: number;
  service_fee?: number;
  title_handling_fee?: number;
  premium_imagery_fee?: number;
  transaction_rate?: number;
  transaction_minimum?: number;
};

const round = (value: number) =>
  Math.round(value * 100) / 100;

export function calculateBracketFee(
  bid: number,
  bracket: FeeBracket
): number {
  const brackets = Object.entries(bracket.rates)
    .map(([limit, fee]) => ({
      limit: Number(limit),
      fee
    }))
    .sort((a, b) => a.limit - b.limit);

  const match = brackets.find(
    entry => bid < entry.limit
  );

  if (match) return match.fee;

  if (bracket.default_amount != null) {
    return bracket.default_amount;
  }

  if (bracket.default_rate != null) {
    return round(bid * bracket.default_rate);
  }

  throw new Error("Missing auction fee bracket");
}

export function calculateAuctionFees(
  bid: number,
  rules: AuctionFeeRules
) {
  if (!Number.isFinite(bid) || bid <= 0) {
    throw new Error("Invalid auction bid");
  }

  const buyerFee = calculateBracketFee(
    bid, rules.buyer_fee
  );

  const virtualFee = calculateBracketFee(
    bid, rules.virtual_fee
  );

  const transactionFee = round(Math.max(
    rules.transaction_minimum ?? 0,
    bid * (rules.transaction_rate ?? 0)
  ));

  const fixedFees =
    (rules.gate_fee ?? 0) +
    (rules.broker_fee ?? 0) +
    (rules.environmental_fee ?? 0) +
    (rules.postal_fee ?? 0) +
    (rules.documentation_fee ?? 0) +
    (rules.service_fee ?? 0) +
    (rules.title_handling_fee ?? 0) +
    (rules.premium_imagery_fee ?? 0);

  const auctionFees = round(
    buyerFee +
    virtualFee +
    transactionFee +
    fixedFees
  );

  return {
    auctionLot: round(bid),
    auctionFees,
    purchaseTotal: round(bid + auctionFees)
  };
}
