
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AUCTION_MAKES,
  isAuctionMake,
} from "../../utils/auctionMakes";
import { getSupabaseAdmin } from "../../lib/auth/supabase-admin";
import AuctionCountdown from "../components/AuctionCountdown";
import AuctionSaleType, {
  SALE_TYPE_GROUPS
} from "../components/AuctionSaleType";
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
    title: "Upcoming Copart & IAAI Vehicle Auctions",
    description:
      "Browse upcoming vehicle auctions from Copart and IAAI, including vehicle photos, current bids, Buy Now prices and reported damage.",
    alternates: {
      canonical: "/upcoming-auctions",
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

function formatPrice(price: number | null) {
  return price == null
    ? "—"
    : `$${price.toLocaleString("en-US")}`;
}

function formatDate(date: string | null) {
  if (!date) return "Date pending";

  return new Date(date).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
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
    ? `/upcoming-auctions?${query}`
    : "/upcoming-auctions";
}

export default async function UpcomingAuctionsPage({
  searchParams,
}: {
  searchParams: Promise<AuctionFilters>;
}) {
  const params = await searchParams;
  const requestedPage = Number(params.page || "1");

  const currentPage =
    Number.isInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;

  if (currentPage > MAX_PAGES) notFound();

  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const supabase = getSupabaseAdmin();

  
  let query = supabase
    .from("upcoming_auctions")
    .select(
      `
      id,
      auction_source,
      lot_number,
      vin,
      year,
      make,
      model,
      trim,
      mileage,
      mileage_unit,
      primary_damage,
      run_condition,
      auction_date,
      auction_status,
      auction_location,
      current_bid,
      buy_now_price,
      thumbnail_url,
sale_status:raw_data->details->>sale_status
      `,
      { count: "exact" }
    )
    .eq("is_active", true)
    .eq("is_removed", false)
    .or(`auction_date.gt.${new Date().toISOString()},auction_date.is.null`)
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

  // Model category.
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
    query = query.gte("year", yearFrom);
  }

  if (
    Number.isInteger(yearTo) &&
    yearTo >= 1900 &&
    yearTo <= 2100
  ) {
    query = query.lte("year", yearTo);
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
  Object.hasOwn(SALE_TYPE_GROUPS, params.saleType)
) {
  query = query
    .eq("auction_source", "COPART")
    .in(
      "raw_data->details->>sale_status",
      SALE_TYPE_GROUPS[params.saleType]
    );
}
  // Running condition.
  if (
    params.condition &&
    [
      "Run & Drive",
      "Starts",
      "Stationary",
      "No information",
    ].includes(params.condition)
  ) {
    query = query.eq(
      "run_condition",
      params.condition
    );
  }

  // Grouped damage descriptions.
  if (
    params.damage &&
    Object.hasOwn(DAMAGE_GROUPS, params.damage)
  ) {
    query = query.in(
      "primary_damage",
      DAMAGE_GROUPS[params.damage]
    );
  }

  // Auction date filters use UTC.
  const now = new Date();

  const today = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate()
    )
  );

  const tomorrow = new Date(
    today.getTime() + 86400000
  );

  const dayAfterTomorrow = new Date(
    today.getTime() + 2 * 86400000
  );

  const sevenDays = new Date(
    now.getTime() + 7 * 86400000
  );

  switch (params.date) {
    case "today":
      query = query
        .gte("auction_date", today.toISOString())
        .lt("auction_date", tomorrow.toISOString());
      break;

    case "tomorrow":
      query = query
        .gte("auction_date", tomorrow.toISOString())
        .lt(
          "auction_date",
          dayAfterTomorrow.toISOString()
        );
      break;

    case "7days":
      query = query
        .gte("auction_date", now.toISOString())
        .lt("auction_date", sevenDays.toISOString());
      break;

    case "pending":
      query = query.is("auction_date", null);
      break;
  }

  // Maximum current bid.
  const maxBid = Number(params.maxBid);

  if (
    params.maxBid?.trim() &&
    Number.isFinite(maxBid) &&
    maxBid >= 0 &&
    maxBid <= 10000000
  ) {
    query = query.lte("current_bid", maxBid);
  }

  // Buy Now availability.
  if (params.buyNow === "1") {
    query = query.gt("buy_now_price", 0);
  }

  // Sorting.
  switch (params.sort) {
    case "bid-low":
      query = query.order("current_bid", {
        ascending: true,
        nullsFirst: false,
      });
      break;

    case "bid-high":
      query = query.order("current_bid", {
        ascending: false,
        nullsFirst: false,
      });
      break;

    case "buy-now-low":
      query = query.order("buy_now_price", {
        ascending: true,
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
      query = query.order("mileage", {
        ascending: true,
        nullsFirst: false,
      });
      break;

    case "recent":
      query = query.order("first_seen_at", {
        ascending: false,
      });
      break;

    default:
      query = query.order("auction_date", {
        ascending: true,
        nullsFirst: false,
      });
  }

  const { data: lots, count, error } = await query
    .order("id", { ascending: true })
    .range(from, to);


  if (error) {
    if (error.code === "PGRST103" && currentPage > 1) notFound();
    console.error("Upcoming auctions query error:", error);

    return (
      <main className="mx-auto max-w-[1440px] px-6 py-10">
        <h1 className="text-3xl font-bold">
          Upcoming Auctions
        </h1>
        <p className="mt-4">
          Auction listings are temporarily unavailable.
        </p>
      </main>
    );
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
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((a, b) => a - b);

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--text-primary)]">
      <section className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-[1440px] px-6 py-10 lg:px-8">
          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[var(--accent)]">
            Auction Inventory
          </p>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Upcoming Vehicle Auctions
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
            Browse vehicles listed for auction at Copart
            and IAAI. Explore current bids, Buy Now prices,
            vehicle photos and reported damage.
          </p>

          <p className="mt-3 text-xs text-[var(--text-secondary)]">
            Preview inventory. Auction information and
            prices may have changed since the last update.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-6 py-8 lg:px-8">
     <UpcomingAuctionFilters
  key={JSON.stringify(params)}
  filters={params}
/>
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">
              Available Vehicles
            </h2>

            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {total.toLocaleString("en-US")} auction listings
            </p>
          </div>

          <span className="text-sm text-[var(--text-secondary)]">
            Page {currentPage} of {totalPages}
          </span>
        </div>

        {!lots?.length && (
          <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
            No auction listings available.
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {(lots || []).map((lot) => {
            const vehicleName = [
              lot.year,
              lot.make,
              lot.model,
              lot.trim,
            ]
              .filter(Boolean)
              .join(" ");
const lotUrl =
  `/lot/${lot.auction_source.toLowerCase()}/${lot.lot_number}`;
            return (
              <article
                key={lot.id}
                className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--border-hover)]"
              >
                <Link
  href={lotUrl}
  prefetch={false}
  className="relative block aspect-[16/10] overflow-hidden bg-[var(--surface-elevated)]"
>
                  {lot.thumbnail_url ? (
                    <img
                      src={lot.thumbnail_url}
                      alt={vehicleName}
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
                    {formatDate(lot.auction_date)}
                  </p>
<AuctionCountdown
  auctionDate={lot.auction_date}
  auctionStatus={lot.auction_status}
  compact
/>
                 <h2 className="mb-4 text-lg font-bold leading-tight">
  <Link
    href={lotUrl}
    prefetch={false}
    className="hover:text-[var(--accent)]"
  >
    {vehicleName}
  </Link>
</h2>
{lot.auction_source === "COPART" && (
  <div className="mb-3">
    <AuctionSaleType value={lot.sale_status} />
  </div>
)}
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
                        {lot.mileage == null
                          ? "Not available"
                          : `${lot.mileage.toLocaleString("en-US")} ${lot.mileage_unit || ""}`}
                      </strong>
                    </div>

                    <div className="flex justify-between gap-3">
                      <span className="text-[var(--text-secondary)]">
                        Damage
                      </span>
                      <strong className="min-w-0 break-words text-right">
                        {lot.primary_damage || "Not available"}
                      </strong>
                    </div>

                    <div className="flex justify-between gap-3">
                      <span className="text-[var(--text-secondary)]">
                        Condition
                      </span>
                      <strong className="text-right">
                        {lot.run_condition || "Not available"}
                      </strong>
                    </div>

                    <div className="flex justify-between gap-3">
                      <span className="text-[var(--text-secondary)]">
                        Location
                      </span>
                      <strong className="text-right">
                        {lot.auction_location || "Not available"}
                      </strong>
                    </div>

                    <div className="break-all text-[var(--text-secondary)]">
                      VIN:{" "}
                      <span className="font-mono text-[var(--text-primary)]">
                        {lot.vin}
                      </span>
                    </div>
                  </div>

                  <div className="mt-auto grid grid-cols-2 gap-3 pt-5">
                    <div>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Current bid
                      </p>
                      <p className="text-lg font-bold text-[var(--accent)]">
                        {formatPrice(lot.current_bid)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Buy Now
                      </p>
                      <p className="text-lg font-bold">
                                               {formatPrice(lot.buy_now_price)}
                      </p>
                    </div>
                  </div>

                  <Link
                    href={lotUrl}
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

        <nav
          aria-label="Upcoming auctions pagination"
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

          {paginationPages.map((page) => (
            <Link
              key={page}
              href={pageUrl(page, params)}
              prefetch={false}
              aria-current={page === currentPage ? "page" : undefined}
              className={`rounded-lg border px-4 py-2 ${
                page === currentPage
                  ? "border-[var(--accent)] text-[var(--accent)] font-bold"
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
      </section>
    </main>
  );
}


