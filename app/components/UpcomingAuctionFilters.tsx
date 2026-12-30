
"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AUCTION_MAKES,
  AUCTION_MAKE_LABELS,
  AUCTION_MODELS,
} from "../../utils/auctionMakes";
import { DAMAGE_GROUPS } from "./auctionFilterConstants";

export type AuctionFilters = {
  q?: string;
  make?: string;
  model?: string;
  yearFrom?: string;
  yearTo?: string;
  source?: string;
  saleType?: string;
  condition?: string;
  damage?: string;
  date?: string;
  dateFrom?: string;
  dateTo?: string;
  maxBid?: string;
  minPrice?: string;
  maxPrice?: string;
  minMileage?: string;
  maxMileage?: string;
  outcome?: string;
  buyNow?: string;
  sort?: string;
  page?: string;
};



const CONDITIONS = [
  "Run & Drive",
  "Starts",
  "Stationary",
  "No information",
];

const YEARS = Array.from(
  { length: 2027 - 1984 + 1 },
  (_, index) => 2027 - index
);

const fieldClass =
  "w-full min-w-0 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]";

const labelClass =
  "mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]";

export default function UpcomingAuctionFilters({
  filters,
  mode = "upcoming",
}: {
  filters: AuctionFilters;
  mode?: "upcoming" | "archive";
}) {
  const isArchive = mode === "archive";

  const [make, setMake] = useState(filters.make || "");
  const [model, setModel] = useState(filters.model || "");

  const models = make
    ? AUCTION_MODELS[make] || []
    : Array.from(new Set(Object.values(AUCTION_MODELS).flat())).sort();

  const baseUrl = isArchive
    ? "/auction-results"
    : "/upcoming-auctions";

  const [source, setSource] = useState(
    filters.source || ""
  );

  const [saleType, setSaleType] = useState(
    filters.source === "IAAI"
      ? ""
      : filters.saleType || ""
  );

  return (
    <form
      action={baseUrl}
      method="GET"
      className="mb-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6"
    >
      <h2 className="mb-5 text-lg font-bold">
        {isArchive
          ? "Search Auction Archive"
          : "Find Your Next Vehicle"}
      </h2>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

        <div className="sm:col-span-2 lg:col-span-4">
          <label htmlFor="auction-q" className={labelClass}>
            Search vehicles
          </label>
          <input
            id="auction-q"
            name="q"
            type="search"
            maxLength={100}
            defaultValue={filters.q || ""}
            placeholder="VIN, lot number or model (e.g. M340i)"
            className={fieldClass}
          />
        </div>

        <div>
          <label htmlFor="auction-make" className={labelClass}>
            Make
          </label>
          <select
            id="auction-make"
            name="make"
            value={make}
            onChange={e => {
              setMake(e.target.value);
              setModel("");
            }}
            className={fieldClass}
          >
            <option value="">All makes</option>
            {AUCTION_MAKES.map(item => (
              <option key={item} value={item}>
                {AUCTION_MAKE_LABELS[item]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="auction-model" className={labelClass}>
            Model
          </label>
          <select
            id="auction-model"
            name="model"
            value={model}
            onChange={e => setModel(e.target.value)}
            className={fieldClass}
          >
            <option value="">All models</option>
            {models.map(model => (
              <option key={model} value={model}>
                {model}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="auction-year-from" className={labelClass}>
            Year from
          </label>
          <select
            id="auction-year-from"
            name="yearFrom"
            defaultValue={filters.yearFrom || ""}
            className={fieldClass}
          >
            <option value="">Any year</option>
            {YEARS.map(year => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="auction-year-to" className={labelClass}>
            Year to
          </label>
          <select
            id="auction-year-to"
            name="yearTo"
            defaultValue={filters.yearTo || ""}
            className={fieldClass}
          >
            <option value="">Any year</option>
            {YEARS.map(year => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="auction-source" className={labelClass}>
            Auction source
          </label>
          <select
            id="auction-source"
            name="source"
            value={source}
            onChange={e => {
              const value = e.target.value;
              setSource(value);

              if (value !== "COPART") {
                setSaleType("");
              }
            }}
            className={fieldClass}
          >
            <option value="">Copart &amp; IAAI</option>
            <option value="COPART">Copart</option>
            <option value="IAAI">IAAI</option>
          </select>
        </div>

        <div>
          <label htmlFor="auction-sale-type" className={labelClass}>
            Sale type (Copart)
          </label>
          <select
            id="auction-sale-type"
            name="saleType"
            value={saleType}
            disabled={source === "IAAI"}
            onChange={e => {
              const value = e.target.value;
              setSaleType(value);

              if (value) {
                setSource("COPART");
              }
            }}
            className={`${fieldClass} disabled:cursor-not-allowed disabled:opacity-40`}
          >
            <option value="">All sale types</option>
            <option value="Pure Sale">Pure Sale</option>
            <option value="Minimum Bid">Minimum Bid</option>
            <option value="On Approval">On Approval</option>
          </select>
        </div>

        {!isArchive && (
          <div>
            <label htmlFor="auction-condition" className={labelClass}>
              Run condition
            </label>
            <select
              id="auction-condition"
              name="condition"
              defaultValue={filters.condition || ""}
              className={fieldClass}
            >
              <option value="">All conditions</option>
              {CONDITIONS.map(condition => (
                <option key={condition} value={condition}>
                  {condition}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label htmlFor="auction-damage" className={labelClass}>
            Primary damage
          </label>
          <select
            id="auction-damage"
            name="damage"
            defaultValue={filters.damage || ""}
            className={fieldClass}
          >
            <option value="">All damage types</option>
            {Object.keys(DAMAGE_GROUPS).sort().map(damage => (
              <option key={damage} value={damage}>
                {damage}
              </option>
            ))}
          </select>
        </div>

        {isArchive ? (
          <>
            <div>
              <label htmlFor="auction-outcome" className={labelClass}>
                Auction outcome
              </label>
              <select
                id="auction-outcome"
                name="outcome"
                defaultValue={filters.outcome || ""}
                className={fieldClass}
              >
                <option value="">All outcomes</option>
                <option value="Sold">Sold</option>
                <option value="Sold on Approval">Sold on Approval</option>
                <option value="Not Sold">Not Sold</option>
                <option value="buy-now">Sold via Buy Now</option>
              </select>
            </div>

            <div>
              <label htmlFor="auction-date-from" className={labelClass}>
                Auction date from
              </label>
              <input
                id="auction-date-from"
                name="dateFrom"
                type="date"
                defaultValue={filters.dateFrom || ""}
                className={fieldClass}
              />
            </div>

            <div>
              <label htmlFor="auction-date-to" className={labelClass}>
                Auction date to
              </label>
              <input
                id="auction-date-to"
                name="dateTo"
                type="date"
                defaultValue={filters.dateTo || ""}
                className={fieldClass}
              />
            </div>

            <div>
              <label htmlFor="auction-min-price" className={labelClass}>
                Minimum sale price ($)
              </label>
              <input
                id="auction-min-price"
                name="minPrice"
                type="number"
                min="0"
                max="10000000"
                step="1"
                defaultValue={filters.minPrice || ""}
                placeholder="Any price"
                className={fieldClass}
              />
            </div>

            <div>
              <label htmlFor="auction-max-price" className={labelClass}>
                Maximum sale price ($)
              </label>
              <input
                id="auction-max-price"
                name="maxPrice"
                type="number"
                min="0"
                max="10000000"
                step="1"
                defaultValue={filters.maxPrice || ""}
                placeholder="Any price"
                className={fieldClass}
              />
            </div>
          </>
        ) : (
          <>
            <div>
              <label htmlFor="auction-date" className={labelClass}>
                Auction date
              </label>
              <select
                id="auction-date"
                name="date"
                defaultValue={filters.date || ""}
                className={fieldClass}
              >
                <option value="">Any date</option>
                <option value="today">Today (UTC)</option>
                <option value="tomorrow">Tomorrow (UTC)</option>
                <option value="7days">Next 7 days</option>
                <option value="pending">Date pending</option>
              </select>
            </div>

            <div>
              <label htmlFor="auction-max-bid" className={labelClass}>
                Maximum current bid ($)
              </label>
              <input
                id="auction-max-bid"
                name="maxBid"
                type="number"
                min="0"
                step="1"
                max="10000000"
                defaultValue={filters.maxBid || ""}
                placeholder="Any price"
                className={fieldClass}
              />
            </div>
          </>
        )}

        {isArchive && (
          <>
            <div>
              <label htmlFor="auction-min-mileage" className={labelClass}>
                Minimum mileage (mi)
              </label>
              <input
                id="auction-min-mileage"
                name="minMileage"
                type="number"
                min="0"
                step="1"
                defaultValue={filters.minMileage || ""}
                placeholder="Any mileage"
                className={fieldClass}
              />
            </div>

            <div>
              <label htmlFor="auction-max-mileage" className={labelClass}>
                Maximum mileage (mi)
              </label>
              <input
                id="auction-max-mileage"
                name="maxMileage"
                type="number"
                min="0"
                step="1"
                defaultValue={filters.maxMileage || ""}
                placeholder="Any mileage"
                className={fieldClass}
              />
            </div>
          </>
        )}

        <div>
          <label htmlFor="auction-sort" className={labelClass}>
            Sort by
          </label>
          <select
            id="auction-sort"
            name="sort"
            defaultValue={
              filters.sort ||
              (isArchive ? "latest" : "soonest")
            }
            className={fieldClass}
          >
            {isArchive ? (
              <>
                <option value="latest">Latest auction results</option>
                <option value="oldest">Oldest auction results</option>
                <option value="price-low">Lowest sale price</option>
                <option value="price-high">Highest sale price</option>
              </>
            ) : (
              <>
                <option value="soonest">Soonest auction</option>
                <option value="bid-low">Lowest current bid</option>
                <option value="bid-high">Highest current bid</option>
                <option value="buy-now-low">Lowest Buy Now</option>
                <option value="recent">Recently added</option>
              </>
            )}

            <option value="year-new">Newest vehicles</option>
            <option value="year-old">Oldest vehicles</option>
            <option value="mileage-low">Lowest mileage</option>
          </select>
        </div>

        {!isArchive && (
          <div className="flex items-end sm:col-span-2">
            <label className="flex cursor-pointer items-center gap-2 py-3 text-sm">
              <input
                type="checkbox"
                name="buyNow"
                value="1"
                defaultChecked={filters.buyNow === "1"}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              Buy Now available only
            </label>
          </div>
        )}

      </div>

      <div className="mt-6 flex flex-col gap-3 border-t border-[var(--border)] pt-5 sm:flex-row sm:justify-end">

        <Link
          href={baseUrl}
          className="rounded-lg border border-[var(--border-hover)] px-6 py-3 text-center text-sm font-semibold hover:border-[var(--accent)]"
        >
          Reset Filters
        </Link>

        <button
          type="submit"
          className="rounded-lg bg-[var(--accent)] px-8 py-3 text-sm font-bold text-[var(--accent-foreground)] transition-opacity hover:opacity-90"
        >
          {isArchive
            ? "Search Archive"
            : "Search Auctions"}
        </button>

      </div>
    </form>
  );
}
