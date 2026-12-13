
import type { Metadata } from "next";
import Link from "next/link";
import { getSupabaseAdmin } from "../lib/auth/supabase-admin";
import AuctionSaleType from "./components/AuctionSaleType";
import AuctionCountdown from "./components/AuctionCountdown";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: {
  canonical: "/",
},
  title: "Upcoming Vehicle Auctions & Auction Archive",
  description:
    "Browse upcoming Copart and IAAI vehicle auctions, explore historical auction results and search vehicles by VIN, lot number or model.",
  robots: {
    index: process.env.AUTOAUCTION_INDEXING_ENABLED === "true",
    follow: true,
  },
};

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

type PreviewCard = {
  key: string;
  source: string;
  lotNumber: string;
  vin: string;
  title: string;
  image: string | null;
  date: string | null;
  mileage: number | null;
  mileageUnit: string | null;
  damage: string | null;
  price: number | null;
  currency: string | null;
  priceLabel: string;
  status: string;
  statusColor: string;
  saleType?: string | null;
};

function AuctionCard({
  card,
}: {
  card: PreviewCard;
}) {
  const lotUrl =
    `/lot/${card.source.toLowerCase()}/${card.lotNumber}`;

  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--border-hover)]">

      <Link
        href={lotUrl}
        prefetch={false}
        className="relative block aspect-[16/10] overflow-hidden bg-[var(--surface-elevated)]"
      >
        {card.image ? (
          <img
            src={card.image}
            alt={card.title}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-[var(--text-secondary)]">
            No photo available
          </div>
        )}

        <span className="absolute left-3 top-3 rounded-full bg-[#101216]/90 px-3 py-1 text-xs font-bold text-white">
          {card.source}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-4">
<p className="mb-2 text-xs text-[var(--text-secondary)]">
  {formatDate(card.date)}
</p>

{card.priceLabel === "Current bid" && card.date && (
  <div className="mb-3">
    <AuctionCountdown auctionDate={card.date} />
  </div>
)}

        <h3 className="mb-3 text-lg font-bold leading-tight">
          <Link
            href={lotUrl}
            prefetch={false}
            className="hover:text-[var(--accent)]"
          >
            {card.title}
          </Link>
        </h3>

        <div className="mb-4 flex flex-wrap gap-2">
          <span className={`rounded-md px-2.5 py-1 text-xs font-bold ${card.statusColor}`}>
            {card.status}
          </span>

          {card.saleType && (
            <AuctionSaleType value={card.saleType} />
          )}
        </div>

        <div className="space-y-2 border-t border-[var(--border)] pt-3 text-xs">

          <div className="flex justify-between gap-3">
            <span className="text-[var(--text-secondary)]">
              Lot
            </span>
            <strong>#{card.lotNumber}</strong>
          </div>

          <div className="flex justify-between gap-3">
            <span className="text-[var(--text-secondary)]">
              Mileage
            </span>
            <strong>
              {card.mileage == null
                ? "Not available"
                : `${card.mileage.toLocaleString("en-US")} ${card.mileageUnit || ""}`}
            </strong>
          </div>

          <div className="flex justify-between gap-3">
            <span className="text-[var(--text-secondary)]">
              Damage
            </span>
            <strong className="text-right">
              {card.damage || "Not available"}
            </strong>
          </div>

          <p className="break-all text-[var(--text-secondary)]">
            VIN:{" "}
            <span className="font-mono text-[var(--text-primary)]">
              {card.vin}
            </span>
          </p>

        </div>

        <div className="mt-auto pt-5">
          <p className="text-xs text-[var(--text-secondary)]">
            {card.priceLabel}
          </p>

          <p className="text-xl font-bold text-[var(--accent)]">
            {formatPrice(card.price, card.currency)}
          </p>
        </div>

        <Link
          href={lotUrl}
          prefetch={false}
          className="mt-4 rounded-lg border border-[var(--border-hover)] py-2.5 text-center text-sm font-semibold hover:border-[var(--accent)] hover:text-[var(--accent)]"
        >
          View Auction Details &rarr;
        </Link>

      </div>
    </article>
  );
}

export default async function HomePage() {
  const admin = getSupabaseAdmin();

  const [upcomingResult, archiveResult] =
    await Promise.all([

      admin
        .from("upcoming_auctions")
        .select(`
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
          auction_date,
          auction_status,
          current_bid,
          currency,
          thumbnail_url,
          sale_status:raw_data->details->>sale_status
        `)
        .eq("make", "BMW")
        .eq("is_active", true)
        .eq("is_removed", false)
        .gte("auction_date", new Date().toISOString())
        .order("auction_date", {
          ascending: true,
          nullsFirst: false,
        })
        .order("id", { ascending: true })
        .limit(8),

      admin
        .from("auction_cycles")
        .select(`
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
          upcoming_auctions!inner (
            auction_source,
            lot_number,
            vin,
            year,
            make,
            model,
            trim,
            is_removed
          )
        `)
        .eq("result_confirmed", true)
        .eq("auction_status", "finished")
        .eq("upcoming_auctions.make", "BMW")
        .eq("upcoming_auctions.is_removed", false)
        .order("auction_date", {
          ascending: false,
          nullsFirst: false,
        })
        .order("id", { ascending: false })
        .limit(8),

    ]);

  if (upcomingResult.error) {
    console.error(
      "Homepage upcoming auctions:",
      upcomingResult.error
    );
  }

  if (archiveResult.error) {
    console.error(
      "Homepage auction archive:",
      archiveResult.error
    );
  }

  const upcomingCards: PreviewCard[] =
    (upcomingResult.data || []).map(lot => ({
      key: `upcoming-${lot.id}`,
      source: lot.auction_source,
      lotNumber: lot.lot_number,
      vin: lot.vin,
      title: [
        lot.year,
        lot.make,
        lot.model,
        lot.trim,
      ].filter(Boolean).join(" "),
      image: lot.thumbnail_url,
      date: lot.auction_date,
      mileage: lot.mileage,
      mileageUnit: lot.mileage_unit,
      damage: lot.primary_damage,
      price: lot.current_bid,
      currency: lot.currency,
      priceLabel: "Current bid",
      status: lot.auction_status === "live"
        ? "Live Auction"
        : "Upcoming",
      statusColor: "bg-blue-500/10 text-blue-400",
      saleType: lot.auction_source === "COPART"
        ? lot.sale_status
        : null,
    }));

  const archiveCards: PreviewCard[] = [];

  for (const cycle of archiveResult.data || []) {
    const lot = Array.isArray(cycle.upcoming_auctions)
      ? cycle.upcoming_auctions[0]
      : cycle.upcoming_auctions;

    if (!lot) continue;

    const isSold = cycle.auction_outcome === "Sold";

    archiveCards.push({
      key: `archive-${cycle.id}`,
      source: lot.auction_source,
      lotNumber: lot.lot_number,
      vin: lot.vin,
      title: [
        lot.year,
        lot.make,
        lot.model,
        lot.trim,
      ].filter(Boolean).join(" "),
      image: cycle.image_urls?.[0] || null,
      date: cycle.reported_sale_day || cycle.auction_date,
      mileage: cycle.mileage,
      mileageUnit: cycle.mileage_unit,
      damage: cycle.primary_damage,
      price: isSold
        ? cycle.sale_price
        : cycle.recorded_bid,
      currency: cycle.currency,
      priceLabel: isSold
        ? "Confirmed sale price"
        : "Recorded bid",
      status: isSold && cycle.sold_buy_now
        ? "Sold via Buy Now"
        : cycle.auction_outcome || "Completed",
      statusColor: isSold
        ? "bg-green-500/10 text-green-400"
        : "bg-yellow-500/10 text-yellow-400",
      saleType: lot.auction_source === "COPART"
        ? cycle.sale_type
        : null,
    });
  }

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--text-primary)]">

      {/* HERO AND UNIVERSAL SEARCH */}

      <section
        id="search"
        className="scroll-mt-24 border-b border-[var(--border)] bg-[radial-gradient(ellipse_at_top_right,#29251c_0%,#101216_65%)]"
      >
        <div className="mx-auto max-w-[1440px] px-5 py-14 sm:px-8 sm:py-20">

          <p className="mb-4 text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
            Copart &amp; IAAI Vehicle Auctions
          </p>

          <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight sm:text-6xl">
            Your next car starts here.
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
            Discover upcoming vehicle auctions, explore historical
            sale prices and research a vehicle before you buy.
          </p>

          <form
            action="/search"
            method="GET"
            className="mt-8 flex max-w-3xl flex-col gap-2 rounded-xl border border-[var(--border-hover)] bg-[var(--surface)] p-2 focus-within:border-[var(--accent)] sm:flex-row"
          >
            <input
              name="q"
              type="search"
              aria-label="Search vehicles"
              required
              maxLength={100}
              placeholder="Enter VIN, lot number, make or model"
              className="min-w-0 flex-1 rounded-lg bg-transparent px-4 py-4 text-base outline-none placeholder:text-[var(--text-secondary)]"
            />

            <button
              type="submit"
              className="rounded-lg bg-[var(--accent)] px-8 py-4 font-bold text-black hover:opacity-90"
            >
              Search Vehicles
            </button>
          </form>

          <p className="mt-4 text-sm text-[var(--text-secondary)]">
            Try: BMW M340i, BMW X5 or a 17-character VIN
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">

            <Link
              href="/upcoming-auctions"
              className="rounded-lg bg-[var(--accent)] px-8 py-3.5 text-center font-bold text-black hover:opacity-90"
            >
              Upcoming Auctions &rarr;
            </Link>

            <Link
              href="/auction-results"
              className="rounded-lg border border-[var(--accent)] px-8 py-3.5 text-center font-bold text-[var(--accent)] hover:bg-[var(--surface)]"
            >
              Auction Archive &rarr;
            </Link>

          </div>
        </div>
      </section>

      {/* UPCOMING AUCTIONS */}

      <section className="mx-auto max-w-[1440px] px-5 py-10 sm:px-8">

        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">

          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[var(--accent)]">
              Auction Inventory
            </p>

            <h2 className="text-2xl font-bold sm:text-3xl">
              Upcoming Auctions
            </h2>

            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Explore vehicles scheduled for upcoming Copart and IAAI auctions.
            </p>
          </div>

          <Link
            href="/upcoming-auctions"
            className="text-sm font-semibold text-[var(--accent)] hover:underline"
          >
            View all upcoming auctions &rarr;
          </Link>

        </div>

        {upcomingCards.length === 0 && (
          <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-[var(--text-secondary)]">
            {upcomingResult.error
              ? "Upcoming auctions are temporarily unavailable."
              : "No scheduled auctions available."}
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {upcomingCards.map(card => (
            <AuctionCard key={card.key} card={card} />
          ))}
        </div>

      </section>

      {/* RECENT AUCTION RESULTS */}

      <section className="border-y border-[var(--border)]">

        <div className="mx-auto max-w-[1440px] px-5 py-10 sm:px-8">

          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">

            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[var(--accent)]">
                Auction Archive
              </p>

              <h2 className="text-2xl font-bold sm:text-3xl">
                Recent Auction Results
              </h2>

              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                Explore completed auctions, confirmed sale prices
                and recorded bids.
              </p>
            </div>

            <Link
              href="/auction-results"
              className="text-sm font-semibold text-[var(--accent)] hover:underline"
            >
              View auction archive &rarr;
            </Link>

          </div>

          {archiveCards.length === 0 && (
            <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-[var(--text-secondary)]">
              {archiveResult.error
                ? "Auction results are temporarily unavailable."
                : "No completed auction records available."}
            </p>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {archiveCards.map(card => (
              <AuctionCard key={card.key} card={card} />
            ))}
          </div>

        </div>
      </section>

      {/* INFORMATION */}

      <section className="mx-auto max-w-[1440px] px-5 py-12 sm:px-8">

        <h2 className="text-2xl font-bold">
          Research a vehicle before you buy
        </h2>

        <p className="mt-3 max-w-3xl leading-relaxed text-[var(--text-secondary)]">
          Search upcoming and historical vehicle auction records
          by VIN, lot number or model. Explore auction photos,
          reported damage, mileage and available sale information
          from Copart and IAAI.
        </p>

        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)]">
          Inventory coverage currently focuses on BMW vehicles.
          Auction information and prices may change, and recorded
          prices may exclude auction fees, taxes and transportation.
        </p>

        <Link
          href="/faq"
          className="mt-6 inline-block font-semibold text-[var(--accent)] hover:underline"
        >
          Frequently Asked Questions &rarr;
        </Link>

      </section>
    </main>
  );
}
