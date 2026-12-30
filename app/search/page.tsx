import { AUCTION_MAKES } from "../../utils/auctionMakes";

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSupabaseAdmin } from "../../lib/auth/supabase-admin";
import AuctionSaleType from "../components/AuctionSaleType";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Vehicle Search",
  description:
    "Search upcoming and completed vehicle auctions by VIN, lot number or model.",
  robots: {
    index: false,
    follow: true,
  },
};

const PAGE_SIZE = 24;
const MAX_PAGES = 300;

function formatPrice(
  value: number | null,
  currency: string | null
) {
  if (value == null) return "Not available";

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: string | null) {
  if (!value) return "Date pending";

  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function pageUrl(search: string, page: number) {
  const params = new URLSearchParams({
    q: search,
  });

  if (page > 1) {
    params.set("page", String(page));
  }

  return `/search?${params.toString()}`;
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;

  const originalSearch =
    typeof params.q === "string"
      ? params.q.slice(0, 100).trim()
      : "";

  const search = originalSearch
    .replace(/[^a-zA-Z0-9 -]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  const requestedPage = Number(params.page || "1");

  const currentPage =
    Number.isInteger(requestedPage) &&
    requestedPage > 0
      ? Math.min(requestedPage, MAX_PAGES)
      : 1;

  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const isVin = /^[A-HJ-NPR-Z0-9]{17}$/i.test(search);
  const isLotNumber = /^[0-9]+$/.test(search);

  const admin = getSupabaseAdmin();

  let query = admin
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
      normalized_model,
      trim,
      mileage,
      mileage_unit,
      primary_damage,
      run_condition,
      auction_date,
      auction_status,
      auction_outcome,
      current_bid,
      buy_now_price,
      sale_price,
      currency,
      result_confirmed,
      sold_buy_now,
      is_active,
      is_removed,
      thumbnail_url,
      sale_status:raw_data->details->>sale_status
      `,
      { count: "exact" }
    )
    .in("make", [...AUCTION_MAKES])
    .or("and(is_active.eq.true,is_removed.eq.false),and(auction_status.eq.finished,result_confirmed.eq.true)");

  if (isVin) {
    query = query.eq(
      "vin",
      search.toUpperCase()
    );

  } else if (isLotNumber) {
    query = query.eq(
      "lot_number",
      search
    );

 } else if (search) {
  const words = search.split(" ").slice(0, 8);

  for (const word of words) {
    if (/^(19|20)\d{2}$/.test(word)) {
      query = query.eq("year", Number(word));
      continue;
    }

    const pattern = `%${word}%`;

    query = query.or([
  `make.ilike.${pattern}`,
  `model.ilike.${pattern}`,
  `normalized_model.ilike.${pattern}`,
  `trim.ilike.${pattern}`,
].join(","));
  }
}

  const result = search
    ? await query
        .order("is_active", { ascending: false })
        .order("auction_date", {
          ascending: false,
          nullsFirst: false,
        })
        .order("id", { ascending: false })
        .range(from, to)
    : { data: [], count: 0, error: null };

  const { data: lots, count, error } = result;

  if (error) {
    console.error("Vehicle search error:", error);
    throw new Error("Unable to search auction records");
  }

  const total = count ?? 0;

  const totalPages = Math.min(
    MAX_PAGES,
    Math.max(1, Math.ceil(total / PAGE_SIZE))
  );

  if (
    (isVin || isLotNumber) &&
    total === 1 &&
    lots?.length === 1
  ) {
    const lot = lots[0];

    redirect(
      `/lot/${lot.auction_source.toLowerCase()}/${lot.lot_number}`
    );
  }

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--text-primary)]">

      <section className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-[1440px] px-5 py-10 lg:px-8">

          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[var(--accent)]">
            Upcoming &amp; Historical Auctions
          </p>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Search Vehicles
          </h1>

          <form
            action="/search"
            method="GET"
            className="mt-6 flex max-w-3xl flex-col gap-2 rounded-xl border border-[var(--border-hover)] bg-[var(--background)] p-2 sm:flex-row"
          >
            <input
              name="q"
              type="search"
              aria-label="Search vehicles"
              defaultValue={originalSearch}
              maxLength={100}
              required
              placeholder="VIN, lot number, make or model"
              className="min-w-0 flex-1 rounded-lg bg-transparent px-4 py-3 outline-none"
            />

            <button
              type="submit"
              className="rounded-lg bg-[var(--accent)] px-8 py-3 font-bold text-[var(--accent-foreground)]"
            >
              Search Vehicles
            </button>
          </form>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/upcoming-auctions"
              className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-semibold hover:border-[var(--accent)]"
            >
              Upcoming Auctions
            </Link>

            <Link
              href="/auction-results"
              className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-semibold hover:border-[var(--accent)]"
            >
              Auction Archive
            </Link>
          </div>

        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-5 py-8 lg:px-8">

        {search ? (
          <div className="mb-6">
            <h2 className="text-xl font-bold">
              Results for &quot;{originalSearch}&quot;
            </h2>

            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              {total.toLocaleString("en-US")} matching auction lots
            </p>
          </div>
        ) : (
          <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-[var(--text-secondary)]">
            Enter a VIN, lot number or vehicle model to begin.
          </p>
        )}

        {search && !lots?.length && (
          <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
            No matching auction lots found.
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

          {(lots || []).map(lot => {
            const vehicleName = [
              lot.year,
              lot.make,
              lot.model,
              lot.trim,
            ].filter(Boolean).join(" ");

            const lotUrl =
              `/lot/${lot.auction_source.toLowerCase()}/${lot.lot_number}`;

            const isSold =
              lot.auction_status === "finished" &&
              lot.result_confirmed &&
              lot.auction_outcome === "Sold";

            const price = isSold
              ? lot.sale_price
              : lot.current_bid;

            const status = (lot.is_active && !lot.is_removed)
              ? lot.auction_status === "live"
                ? "Live Auction"
                : "Upcoming"
              : isSold && lot.sold_buy_now
                ? "Sold via Buy Now"
                : lot.auction_outcome || "Completed";

            const statusColor = (lot.is_active && !lot.is_removed)
              ? "bg-blue-500/10 text-blue-700"
              : isSold
                ? "bg-green-500/10 text-green-700"
                : "bg-yellow-500/10 text-yellow-700";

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
                      alt={vehicleName || lot.vin}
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

                  <h2 className="mb-3 text-lg font-bold">
                    <Link
                      href={lotUrl}
                      prefetch={false}
                      className="hover:text-[var(--accent)]"
                    >
                      {vehicleName || lot.vin}
                    </Link>
                  </h2>

                  <div className="mb-4 flex flex-wrap gap-2">
                    <span className={`rounded-md px-2.5 py-1 text-xs font-bold ${statusColor}`}>
                      {status}
                    </span>

                    {(lot.is_active && !lot.is_removed) &&
                      lot.auction_source === "COPART" && (
                        <AuctionSaleType
                          value={lot.sale_status}
                        />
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
                        {lot.mileage == null
                          ? "Not available"
                          : `${lot.mileage.toLocaleString("en-US")} ${lot.mileage_unit || ""}`}
                      </strong>
                    </div>

                    <div className="flex justify-between gap-3">
                      <span className="text-[var(--text-secondary)]">
                        Damage
                      </span>
                      <strong className="text-right">
                        {lot.primary_damage || "Not available"}
                      </strong>
                    </div>

                    <div className="break-all text-[var(--text-secondary)]">
                      VIN:{" "}
                      <span className="font-mono text-[var(--text-primary)]">
                        {lot.vin}
                      </span>
                    </div>

                  </div>

                  <div className="mt-auto pt-5">
                    <p className="text-xs text-[var(--text-secondary)]">
                      {isSold
                        ? "Confirmed sale price"
                        : (lot.is_active && !lot.is_removed)
                          ? "Current bid"
                          : "Recorded bid"}
                    </p>

                    <p className="text-xl font-bold text-[var(--accent)]">
                      {formatPrice(price, lot.currency)}
                    </p>
                  </div>

                  <Link
                    href={lotUrl}
                    prefetch={false}
                    className="mt-4 rounded-lg border border-[var(--border-hover)] px-3 py-2.5 text-center text-sm font-semibold hover:border-[var(--accent)] hover:text-[var(--accent)]"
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
            aria-label="Search results pagination"
            className="mt-10 flex flex-wrap items-center justify-center gap-3 text-sm"
          >
            {currentPage > 1 && (
              <Link
                href={pageUrl(originalSearch, currentPage - 1)}
                prefetch={false}
                className="rounded-lg border border-[var(--border)] px-4 py-2"
              >
                Previous
              </Link>
            )}

            <span className="text-[var(--text-secondary)]">
              Page {currentPage} of {totalPages}
            </span>

            {currentPage < totalPages && (
              <Link
                href={pageUrl(originalSearch, currentPage + 1)}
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
