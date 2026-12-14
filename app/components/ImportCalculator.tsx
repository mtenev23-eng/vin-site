"use client";

import { useState } from "react";
import {
  calculateImportCost,
  type ImportPricing
} from "../../lib/importCalculator";

type Props = {
  imageUrl?: string;
  auctionCurrency?: "USD" | "CAD";
  cadPerEur?: number | null;
  usesFallback?: boolean;
  titleRequiresReview?: boolean;
  pricing: ImportPricing | null;
  currentBid: number;
  isElectric: boolean;
  rateDate: string;
  vehicleName: string;
  vin: string;
  lotNumber: string;
  auctionSource: string;
};

const eur = (value: number) =>
  value.toLocaleString("en-IE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 2
  });

export default function ImportCalculator({
  imageUrl,
  auctionCurrency = "USD",
  cadPerEur,
  usesFallback = false,
  titleRequiresReview = false,
  pricing,
  currentBid,
  isElectric,
  rateDate,
  vehicleName,
  vin,
  lotNumber,
  auctionSource
}: Props) {
  const [bid, setBid] = useState(
    Math.max(100, currentBid || 100)
  );

  const [expanded, setExpanded] = useState(true);
  const [showContact, setShowContact] = useState(false);

  const isCad = auctionCurrency === "CAD";
  const validRate = !isCad || (cadPerEur != null && cadPerEur > 0);

  const bidUsd = isCad && pricing && cadPerEur && cadPerEur > 0
    ? bid * pricing.usdPerEur / cadPerEur
    : bid;

  const formattedBid = bid.toLocaleString("en-US", {
    style: "currency",
    currency: auctionCurrency,
    currencyDisplay: "code"
  });

  const result = pricing && validRate ? calculateImportCost(
    bidUsd,
    pricing,
    isElectric
  ) : null;

  const contactMessage = [
    "Hello, I am interested in importing this vehicle to Bulgaria.",
    "",
    vehicleName,
    `${auctionSource} - Lot #${lotNumber}`,
    `VIN: ${vin}`,
    `Proposed bid: ${formattedBid}`,
    `Estimated total: ${result ? eur(result.totalEur) : "To be confirmed"}`,
    "",
    "Please confirm availability and final import costs."
  ].join("\n");

  const costs = result ? [
    ["Auction Purchase Price", result.breakdown.auctionLot + result.breakdown.auctionFees],
    ["Transportation", result.breakdown.inlandTransportation + result.breakdown.oceanTransportation],
    ["Customs & VAT", result.breakdown.customsAndVat],
    ["Customs Agency", result.breakdown.customsAgency],
    ["Service Commission", result.breakdown.commission]
  ] as const : [];

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
      <h3 className="mb-1 text-lg font-bold">
        Import to Bulgaria
      </h3>

      <p className="mb-4 text-xs text-[var(--text-secondary)]">
        Calculate your estimated import cost
      </p>

      <label className="mb-2 block text-xs font-semibold uppercase">
        Expected winning bid ({auctionCurrency})
      </label>

      <div className="flex items-center overflow-hidden rounded-lg border border-[var(--border)]">
        <button
          type="button"
          className="px-4 py-3 text-xl font-bold"
          onClick={() => setBid(Math.max(100, bid - 100))}
        >
          -
        </button>

        <input
          type="number"
          min={100}
          max={1000000}
          step={100}
          value={bid}
          onChange={e => setBid(
            Math.min(1000000, Math.max(100, Number(e.target.value) || 100))
          )}
          className="min-w-0 flex-1 bg-transparent py-3 text-center text-lg font-bold outline-none"
        />

        <button
          type="button"
          className="px-4 py-3 text-xl font-bold"
          onClick={() => setBid(Math.min(1000000, bid + 100))}
        >
          +
        </button>
      </div>

      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="my-4 flex w-full justify-between text-sm font-semibold"
      >
        Detailed cost calculation
        <span>{expanded ? "-" : "+"}</span>
      </button>

      {expanded && (
        <dl className="space-y-3 border-t border-[var(--border)] pt-4 text-sm">
          {costs.map(([label, amount]) => (
            <div key={label} className="flex justify-between gap-3">
              <dt className="text-[var(--text-secondary)]">
                {label}
              </dt>
              <dd className="whitespace-nowrap font-semibold">
                {eur(amount)}
              </dd>
            </div>
          ))}
        </dl>
      )}

      <div className="mt-5 border-t border-[var(--border)] pt-4">
        <p className="text-xs font-semibold uppercase text-[var(--text-secondary)]">
          Estimated total in Bulgaria
        </p>

        <p className="mt-2 text-3xl font-bold text-[var(--accent)]">
          {result ? eur(result.totalEur) : "Subject to quotation"}
        </p>
      </div>

      <button
        type="button"
        onClick={() => setShowContact(true)}
        className="mt-5 w-full rounded-lg bg-[var(--accent)] px-4 py-3 font-bold text-black"
      >
        {pricing ? "Place Bid" : "Request Import Quote"}
      </button>

      <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
        Estimated costs only. Customs valuation is subject
        to confirmation. Repairs and registration excluded.
        {rateDate && ` Exchange rate: ${rateDate}.`}
        {isCad && " Canadian auction fees are approximated using the US fee schedule."}
      </p>

      {usesFallback && (
        <p className="mt-3 text-xs text-[var(--text-secondary)]">
          Some costs use estimated standard rates.
          Final charges may vary.
        </p>
      )}

      {titleRequiresReview && (
        <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-500">
          Title documentation requires verification before purchase.
          Export and registration eligibility are not guaranteed.
        </p>
      )}

      {showContact && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setShowContact(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Participate in auction"
            className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-xl font-bold">
                Participate in Auction
              </h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowContact(false)}
                className="text-2xl"
              >
                &times;
              </button>
            </div>

            <div className="mb-5 rounded-lg border border-[var(--border)] p-4 text-sm">
              {imageUrl && (
  <img
    src={imageUrl}
    alt={vehicleName}
    className="mb-4 h-40 w-full rounded-lg object-cover"
  />
)}
<p className="font-bold">{vehicleName}</p>
              <p className="mt-1 text-[var(--text-secondary)]">
                {auctionSource} - Lot #{lotNumber}
              </p>
              <p className="mt-1 break-all text-[var(--text-secondary)]">
                VIN: {vin}
              </p>
              <p className="mt-3">
                Proposed bid: {formattedBid}
              </p>
              <p className="mt-1 font-bold text-[var(--accent)]">
                Estimated total: {result ? eur(result.totalEur) : "Subject to quotation"}
              </p>
            </div>

            <p className="mb-5 text-sm">
              Contact our team to arrange the purchase and
              transportation of this vehicle to Bulgaria.
            </p>

            <a
              href={`https://wa.me/12244252565?text=${encodeURIComponent(contactMessage)}`}
              className="block rounded-lg bg-[#25D366] px-4 py-3 text-center font-bold text-white"
            >
              Message on WhatsApp
            </a>

            <a
              href={`https://t.me/AutoAuctionBase?text=${encodeURIComponent(contactMessage)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 block rounded-lg bg-[#229ED9] px-4 py-3 text-center font-bold text-white"
            >
              Message on Telegram
            </a>

            <p className="mt-4 text-xs text-[var(--text-secondary)]">
              This is a purchase inquiry, not an actual
              auction bid or binding purchase commitment.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}








