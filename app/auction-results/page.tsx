
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AUCTION_MAKES,
  isAuctionMake,
} from "../../utils/auctionMakes";
import { getSupabaseAdmin } from "../../lib/auth/supabase-admin";
import AuctionSaleType from "../components/AuctionSaleType";
import UpcomingAuctionFilters, {
  type AuctionFilters,
} from "../components/UpcomingAuctionFilters";

import { DAMAGE_GROUPS } from "../components/auctionFilterConstants";
export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<AuctionFilters>;
}): Promise<Metadata> {
  const params = await searchParams;

  const hasParameters = Object.keys(params).length > 0;

  return {
    title: "Vehicle Auction Results - Copart & IAAI",
    description:
      "Browse historical vehicle auction results from Copart and IAAI, including pending results, confirmed sale prices, recorded bids, mileage and vehicle damage.",
    alternates: {
      canonical: "/auction-results",
    },
    robots: {
      index:
        process.env.AUTOAUCTION_INDEXING_ENABLED === "true" &&
        !hasParameters,
      follow: true,
    },
  };

};

const PAGE_SIZE = 24;
const MAX_PAGES = 300;

function formatPrice(
  price: number | null,
  currency: string | null
) {
  if (price == null) return "Not available";

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(price);
}

function formatDate(
  auctionDate: string | null,
  saleDay: string | null
) {
  const value = saleDay
    ? `${saleDay}T00:00:00Z`
    : auctionDate;

  if (!value) return "Date unavailable";

  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function pageUrl(page: number, filters: AuctionFilters) {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(filters)) {
    if (
      key !== "page" &&
      typeof value === "string" &&
      value.trim()
    ) {
      params.set(key, value);
    }
  }

  if (page > 1) {
    params.set("page", String(page));
  }

  const query = params.toString();

  return query
    ? `/auction-results?${query}`
    : "/auction-results";
}

export default async function AuctionResultsPage({
  searchParams,
}: {
  searchParams: Promise<AuctionFilters>;
}) {
const rawParams = await searchParams;

const params: AuctionFilters = Object.fromEntries(
  Object.entries(rawParams).filter(
    ([, value]) => typeof value === "string"
  )
);

  const requestedPage = Number(params.page || "1");

  const currentPage =
    Number.isInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;

  if (currentPage > MAX_PAGES) notFound();

  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const admin = getSupabaseAdmin();

  
let query = admin
  .from("auction_archive")
  .select(
    `
    id,
    auction_date,
    reported_sale_day,
    auction_outcome,
    sale_type,
    recorded_bid,
    sale_price,
    currency,
    mileage,
    mileage_unit,
    primary_damage,
    image_urls,
    sold_buy_now,
    auction_source,
    lot_number,
    vin,
    year,
    make,
    model,
    normalized_model,
    trim,
    is_removed,
    is_active,
    awaiting_result
    `,
    { count: "exact" }
  )
  .in("make", [...AUCTION_MAKES]);

  if (params.make) {
    if (!isAuctionMake(params.make)) notFound();
    query = query.eq("make", params.make);
  }

// Search by VIN, lot number, model or trim.
const search = (params.q || "")
  .slice(0, 100)
  .replace(/[^a-zA-Z0-9 -]/g, "")
  .trim();

if (search) {
  const words = search.split(/\s+/).slice(0, 8);

  for (const word of words) {
    if (/^(19|20)\d{2}$/.test(word)) {
      query = query.eq("year", Number(word));
      continue;
    }

    const pattern = `%${word}%`;

    query = query.or([
      `vin.ilike.${pattern}`,
      `lot_number.ilike.${pattern}`,
      `make.ilike.${pattern}`,
      `model.ilike.${pattern}`,
      `normalized_model.ilike.${pattern}`,
      `trim.ilike.${pattern}`,
    ].join(","));
  }
}

// Model.
if (params.model) {
  query = query.eq(
    "normalized_model",
    params.model
  );
}

// Vehicle year range.
const yearFrom = Number(params.yearFrom);
const yearTo = Number(params.yearTo);

if (
  Number.isInteger(yearFrom) &&
  yearFrom >= 1900 &&
  yearFrom <= 2100
) {
  query = query.gte(
    "year",
    yearFrom
  );
}

if (
  Number.isInteger(yearTo) &&
  yearTo >= 1900 &&
  yearTo <= 2100
) {
  query = query.lte(
    "year",
    yearTo
  );
}

// Auction platform.
if (
  params.source === "COPART" ||
  params.source === "IAAI"
) {
  query = query.eq(
    "auction_source",
    params.source
  );
}

// Copart sale type.
if (
  params.saleType &&
  ["Pure Sale", "Minimum Bid", "On Approval"]
    .includes(params.saleType)
) {
  query = query
    .eq("auction_source", "COPART")
    .eq("sale_type", params.saleType);
}

// Historical damage.
if (
  params.damage &&
  Object.hasOwn(DAMAGE_GROUPS, params.damage)
) {
  query = query.in(
    "primary_damage",
    DAMAGE_GROUPS[params.damage]
  );
}

// Auction outcome.
switch (params.outcome) {
  case "Sold":
    query = query.eq("auction_outcome", "Sold");
    break;

  case "Sold on Approval":
    query = query.eq(
      "auction_outcome",
      "Sold on Approval"
    );
    break;

  case "Not Sold":
    query = query.ilike("auction_outcome", "not sold");
    break;

  case "buy-now":
    query = query
      .eq("auction_outcome", "Sold")
      .eq("sold_buy_now", true);
    break;
}

// Validate date filters.
function validDate(value: string | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

// Auction date range (UTC).
if (params.dateFrom && validDate(params.dateFrom)) {
  query = query.gte(
    "effective_auction_date",
    `${params.dateFrom}T00:00:00Z`
  );
}

if (params.dateTo && validDate(params.dateTo)) {
  const nextDay = new Date(
    `${params.dateTo}T00:00:00Z`
  );

  nextDay.setUTCDate(nextDay.getUTCDate() + 1);

  query = query.lt(
    "effective_auction_date",
    nextDay.toISOString()
  );
}

// Confirmed sale price range.
function validNumber(
  value: string | undefined,
  maximum: number
) {
  return (
    typeof value === "string" &&
    value.trim() !== "" &&
    Number.isFinite(Number(value)) &&
    Number(value) >= 0 &&
    Number(value) <= maximum
  );
}

if (validNumber(params.minPrice, 10000000)) {
  query = query
    .eq("currency", "USD")
    .gte("sale_price", Number(params.minPrice));
}

if (validNumber(params.maxPrice, 10000000)) {
  query = query
    .eq("currency", "USD")
    .lte("sale_price", Number(params.maxPrice));
}

// Historical mileage range.
if (validNumber(params.minMileage, 10000000)) {
  query = query
    .eq("mileage_unit", "mi")
    .gte("mileage", Number(params.minMileage));
}

if (validNumber(params.maxMileage, 10000000)) {
  query = query
    .eq("mileage_unit", "mi")
    .lte("mileage", Number(params.maxMileage));
}

// Sorting.
switch (params.sort) {
  case "oldest":
    query = query.order("effective_auction_date", {
      ascending: true,
      nullsFirst: false,
    });
    break;

  case "price-low":
    query = query
      .eq("currency", "USD")
      .order("sale_price", {
        ascending: true,
        nullsFirst: false,
      });
    break;

  case "price-high":
    query = query
      .eq("currency", "USD")
      .order("sale_price", {
        ascending: false,
        nullsFirst: false,
      });
    break;

  case "year-new":
    query = query.order("year", {
      ascending: false,
      nullsFirst: false,
    });
    break;

  case "year-old":
    query = query.order("year", {
      ascending: true,
      nullsFirst: false,
    });
    break;

  case "mileage-low":
    query = query
      .eq("mileage_unit", "mi")
      .order("mileage", {
        ascending: true,
        nullsFirst: false,
      });
    break;

  default:
    query = query.order("effective_auction_date", {
      ascending: false,
      nullsFirst: false,
    });
}

const { data: cycles, count, error } = await query
  .order("id", { ascending: false })
  .range(from, to);


  if (error) {
    if (error.code === "PGRST103" && currentPage > 1) notFound();
    console.error("Auction results lookup error:", error);
    throw new Error("Failed to load auction results");
  }

  const total = count ?? 0;

  const totalPages = Math.min(
    MAX_PAGES,
    Math.max(1, Math.ceil(total / PAGE_SIZE))
  );

  if (currentPage > totalPages) notFound();

  const paginationPages = Array.from(
    new Set([
      1,
      currentPage - 2,
      currentPage - 1,
      currentPage,
      currentPage + 1,
      currentPage + 2,
      totalPages,
    ])
  )
    .filter(page => page >= 1 && page <= totalPages)
    .sort((a, b) => a - b);

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--text-primary)]">

      <section className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-[1440px] px-6 py-10 lg:px-8">

          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[var(--accent)]">
            Auction Archive
          </p>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Vehicle Auction Results
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
            Explore past vehicle auctions from Copart and
            IAAI, including pending results, confirmed sale prices, recorded
            bids, auction photographs and reported damage.
          </p>

          <Link
            href="/upcoming-auctions"
            prefetch={false}
            className="mt-4 inline-block text-sm font-semibold text-[var(--accent)] hover:underline"
          >
            Browse Upcoming Auctions &rarr;
          </Link>

        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-6 py-8 lg:px-8">
<UpcomingAuctionFilters
  key={JSON.stringify(params)}
  filters={params}
  mode="archive"
/>
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">
              Latest Auction Results
            </h2>

            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {total.toLocaleString("en-US")}
              auction records
            </p>
          </div>

          <span className="text-sm text-[var(--text-secondary)]">
            Page {currentPage} of {totalPages}
          </span>
        </div>

        {!cycles?.length && (
          <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
            No auction records available.
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

          {(cycles || []).map(cycle => {
            const lot = cycle;

            const vehicleName = [
              lot.year,
              lot.make,
              lot.model,
              lot.trim,
            ].filter(Boolean).join(" ");

            const lotUrl =
              `/lot/${lot.auction_source.toLowerCase()}/${lot.lot_number}`;

            const isSold =
              cycle.auction_outcome === "Sold";

            const price = isSold
              ? cycle.sale_price
              : cycle.recorded_bid;

            const outcome =
              cycle.sold_buy_now && isSold
                ? "Sold via Buy Now"
                : cycle.auction_outcome || "Completed";

            const outcomeColor = cycle.awaiting_result
              ? "bg-blue-500/10 text-blue-400"
              : isSold
              ? "bg-green-500/10 text-green-400"
              : cycle.auction_outcome === "Sold on Approval"
                ? "bg-yellow-500/10 text-yellow-400"
                : "bg-red-500/10 text-red-400";

            return (
              <article
                key={cycle.id}
                className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--border-hover)]"
              >

                <Link
                  href={lotUrl}
                  prefetch={false}
                  className="relative block aspect-[16/10] overflow-hidden bg-[var(--surface-elevated)]"
                >
                  {cycle.image_urls?.length ? (
                    <img
                      src={cycle.image_urls[0]}
                      alt={vehicleName || `Lot ${lot.lot_number}`}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-[var(--text-secondary)]">
                      No photo available
                    </div>
                  )}

                  <span className="absolute left-3 top-3 rounded-full bg-[#101216]/90 px-3 py-1 text-xs font-bold text-white">
                    {lot.auction_source}
                  </span>
                </Link>

                <div className="flex flex-1 flex-col p-4">

                  <p className="mb-2 text-xs text-[var(--text-secondary)]">
                    {formatDate(
                      cycle.auction_date,
                      cycle.reported_sale_day
                    )}
                  </p>

                  <h2 className="mb-3 text-lg font-bold leading-tight">
                    <Link
                      href={lotUrl}
                      prefetch={false}
                      className="hover:text-[var(--accent)]"
                    >
                      {vehicleName || lot.vin}
                    </Link>
                  </h2>

                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <span className={`rounded-md px-2.5 py-1 text-xs font-bold ${outcomeColor}`}>
                      {outcome}
                    </span>

                    {lot.auction_source === "COPART" && (
                      <AuctionSaleType value={cycle.sale_type} />
                    )}

                    {lot.is_active && (
                      <span className="rounded-md bg-blue-500/10 px-2.5 py-1 text-xs font-bold text-blue-400">
                        Relisted
                      </span>
                    )}
                  </div>

                  <div className="space-y-2 border-t border-[var(--border)] pt-3 text-xs">

                    <div className="flex justify-between gap-3">
                      <span className="text-[var(--text-secondary)]">
                        Lot
                      </span>
                      <strong>#{lot.lot_number}</strong>
                    </div>

                    <div className="flex justify-between gap-3">
                      <span className="text-[var(--text-secondary)]">
                        Mileage
                      </span>
                      <strong>
                        {cycle.mileage == null
                          ? "Not available"
                          : `${cycle.mileage.toLocaleString("en-US")} ${cycle.mileage_unit || ""}`}
                      </strong>
                    </div>

                    <div className="flex justify-between gap-3">
                      <span className="text-[var(--text-secondary)]">
                        Damage
                      </span>
                      <strong className="min-w-0 break-words text-right">
                        {cycle.primary_damage || "Not available"}
                      </strong>
                    </div>

                    <div className="break-all text-[var(--text-secondary)]">
                      VIN:{" "}
                      <span className="font-mono text-[var(--text-primary)]">
                        {lot.vin}
                      </span>
                    </div>

                  </div>

                  <div className="mt-auto pt-4">
                    <p className="text-xs text-[var(--text-secondary)]">
                      {isSold
                        ? "Confirmed sale price"
                        : cycle.awaiting_result ? "Last recorded bid" : "Recorded bid"}
                    </p>

                    <p className="text-xl font-bold text-[var(--accent)]">
                      {formatPrice(price, cycle.currency)}
                    </p>
                  </div>

                  <Link
                    href={cycle.awaiting_result ? lotUrl : `${lotUrl}#sales-history`}
                    prefetch={false}
                    className="mt-4 rounded-lg border border-[var(--border-hover)] px-3 py-2.5 text-center text-sm font-semibold transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    View Auction Details &rarr;
                  </Link>

                </div>
              </article>
            );
          })}

        </div>

        {totalPages > 1 && (
          <nav
            aria-label="Auction results pagination"
            className="mt-10 flex flex-wrap items-center justify-center gap-2 text-sm"
          >

            {currentPage > 1 && (
              <Link
              href={pageUrl(currentPage - 1, params)}
                prefetch={false}
                className="rounded-lg border border-[var(--border)] px-4 py-2"
              >
                Previous
              </Link>
            )}

            {paginationPages.map(page => (
              <Link
                key={page}
                href={pageUrl(page, params)}
                prefetch={false}
                aria-current={
                  page === currentPage ? "page" : undefined
                }
                className={`rounded-lg border px-4 py-2 ${
                  page === currentPage
                    ? "border-[var(--accent)] font-bold text-[var(--accent)]"
                    : "border-[var(--border)]"
                }`}
              >
                {page}
              </Link>
            ))}

            {currentPage < totalPages && (
              <Link
               href={pageUrl(currentPage + 1, params)}
                prefetch={false}
                className="rounded-lg border border-[var(--border)] px-4 py-2"
              >
                Next
              </Link>
            )}

          </nav>
        )}

      </section>
    </main>
  );
}


