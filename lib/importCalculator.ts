import {
  calculateAuctionFees,
  type AuctionFeeRules
} from "./importAuctionFees";

export type ImportPricing = {
  auctionRules: AuctionFeeRules;
  inlandUsd: number;
  oceanUsd: number;
  evSurchargeUsd: number;
  historyRemovalFeeUsd: number;
  historyRemovalThresholdUsd: number;
   customsRate: number;
  customsThresholdUsd: number;
  customsAddonUsd: number;
  customsPercentRate: number;
  customsFixedUsd: number;
  customsAgencyEur: number;
  commissionEur: number;
  usdPerEur: number;
};

const round = (n: number) => Math.round(n * 100) / 100;

export function calculateImportCost(
  bidUsd: number,
  pricing: ImportPricing,
  isElectric: boolean,
  includeHistoryRemoval = false
) {
  if (
    !Number.isFinite(pricing.usdPerEur) ||
    pricing.usdPerEur <= 0
  ) {
    throw new Error("Invalid exchange rate");
  }

  const auction = calculateAuctionFees(
    bidUsd,
    pricing.auctionRules
  );

  const inland = pricing.inlandUsd;

  const ocean = pricing.oceanUsd +
    (isElectric ? pricing.evSurchargeUsd : 0);

  const historyRemoval =
    includeHistoryRemoval &&
    bidUsd >= pricing.historyRemovalThresholdUsd
      ? pricing.historyRemovalFeeUsd
      : 0;

    const customs = round(
    bidUsd <= pricing.customsThresholdUsd
      ? (bidUsd + pricing.customsAddonUsd) * pricing.customsPercentRate
      : pricing.customsFixedUsd
  );
  const eur = (usd: number) =>
    round(usd / pricing.usdPerEur);

  const breakdown = {
    auctionLot: eur(auction.auctionLot),
    auctionFees: eur(auction.auctionFees),
    inlandTransportation: eur(inland),
    oceanTransportation: eur(ocean),
    historyRemoval: eur(historyRemoval),
    customsAndVat: eur(customs),
    customsAgency: round(pricing.customsAgencyEur),
    commission: round(pricing.commissionEur)
  };

  const totalEur = round(
    Object.values(breakdown).reduce(
      (sum, value) => sum + value, 0
    )
  );

  return {
    bidUsd,
    currency: "EUR",
    breakdown,
    totalEur
  };
}
