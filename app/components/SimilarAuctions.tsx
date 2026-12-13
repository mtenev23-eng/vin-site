import Link from "next/link";
import { getSupabaseAdmin } from "../../lib/auth/supabase-admin";
import AuctionCountdown from "./AuctionCountdown";

type SimilarAuctionsProps = {
  vin: string;
  make: string;
  model: string | null;
  normalizedModel: string | null;
  trim: string | null;
  year: number | null;
};

type SimilarCard = {
  vin: string;
  source: string;
  lotNumber: string;
  year: number | null;
  make: string;
  model: string | null;
  trim: string | null;
  image: string | null;
  mileage: number | null;
  mileageUnit: string | null;
  damage: string | null;
  price: number | null;
  currency: string | null;
  date: string | null;
  status: string | null;
};

function normalize(value: string | null) {
  return (value || "").trim().toUpperCase();
}

function rankMatches(
  cards: SimilarCard[],
  target: SimilarAuctionsProps
) {
  function score(card: SimilarCard) {
    let points = 0;

    if (
      target.model &&
      normalize(card.model) === normalize(target.model)
    ) {
      points += 1000;
    }

    if (
      target.trim &&
      normalize(card.trim) === normalize(target.trim)
    ) {
      points += 500;
    }

    if (card.year != null && target.year != null) {
      const difference = Math.abs(card.year - target.year);

      points += Math.max(0, 300 - difference * 50);
    }

    return points;
  }

  const sorted = [...cards].sort(
    (a, b) => score(b) - score(a)
  );

  const seen = new Set<string>();

  return sorted.filter(card => {
    if (seen.has(card.vin)) return false;

    seen.add(card.vin);
    return true;
  }).slice(0, 4);
}

function SimilarAuctionCard({
  card,
  upcoming,
}: {
  card: SimilarCard;
  upcoming: boolean;
}) {
  const title = [
    card.year,
    card.make,
    card.model,
    card.trim,
  ].filter(Boolean).join(" ");

  const href =
    `/lot/${card.source.toLowerCase()}/${card.lotNumber}`;

  const price = card.price == null
    ? "Not available"
    : new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: card.currency || "USD",
        maximumFractionDigits: 0,
      }).format(card.price);

  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-hover)]">

      <Link
        href={href}
        prefetch={false}
        className="relative block aspect-[16/10] overflow-hidden bg-[var(--background)]"
      >
        {card.image ? (
          <img
            src={card.image}
            alt={title}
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

        <h3 className="mb-3 text-base font-bold">
          <Link
            href={href}
            prefetch={false}
            className="hover:text-[var(--accent)]"
          >
            {title}
          </Link>
        </h3>

        {upcoming ? (
          <div className="mb-3">
            <AuctionCountdown
              auctionDate={card.date}
              auctionStatus={card.status}
            />
          </div>
        ) : (
          <div className="mb-3">
            <span className="rounded-md bg-green-500/10 px-2.5 py-1 text-xs font-bold text-green-400">
              Sold
            </span>
          </div>
        )}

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

          {!upcoming && card.date && (
            <div className="flex justify-between gap-3">
              <span className="text-[var(--text-secondary)]">
                Sale date
              </span>
              <strong>{card.date.slice(0, 10)}</strong>
            </div>
          )}

        </div>

        <div className="mt-auto pt-5">
          <p className="text-xs text-[var(--text-secondary)]">
            {upcoming ? "Current bid" : "Confirmed sale price"}
          </p>

          <p className="text-xl font-bold text-[var(--accent)]">
            {price}
          </p>
        </div>

        <Link
          href={href}
          prefetch={false}
          className="mt-4 rounded-lg border border-[var(--border-hover)] py-2.5 text-center text-sm font-semibold hover:border-[var(--accent)] hover:text-[var(--accent)]"
        >
          View Auction Details &rarr;
        </Link>

      </div>
    </article>
  );
}

export default async function SimilarAuctions(
  target: SimilarAuctionsProps
) {
  if (!target.normalizedModel) return null;

  const admin = getSupabaseAdmin();

  const [upcoming, past] = await Promise.all([
    admin
      .from("upcoming_auctions")
      .select(`
        auction_source,
        lot_number,
        vin,
        year,
        make,
        model,
        trim,
        thumbnail_url,
        mileage,
        mileage_unit,
        primary_damage,
        current_bid,
        currency,
        auction_date,
        auction_status
      `)
      .eq("make", target.make)
      .eq("normalized_model", target.normalizedModel)
      .eq("is_active", true)
      .eq("is_removed", false)
      .neq("vin", target.vin)
      .gte("auction_date", new Date().toISOString())
      .order("auction_date", { ascending: true })
      .order("id", { ascending: true })
      .limit(100),

    admin
      .from("auction_cycles")
      .select(`
        auction_date,
        reported_sale_day,
        sale_price,
        currency,
        mileage,
        mileage_unit,
        primary_damage,
        image_urls,
        upcoming_auctions!inner (
          auction_source,
          lot_number,
          vin,
          year,
          make,
          model,
          trim,
          normalized_model,
          is_removed
        )
      `)
      .eq("upcoming_auctions.make", target.make)
      .eq(
        "upcoming_auctions.normalized_model",
        target.normalizedModel
      )
      .eq("upcoming_auctions.is_removed", false)
      .neq("upcoming_auctions.vin", target.vin)
      .eq("auction_status", "finished")
      .eq("result_confirmed", true)
      .eq("auction_outcome", "Sold")
      .not("sale_price", "is", null)
      .order("auction_date", { ascending: false })
      .order("id", { ascending: false })
      .limit(100),
  ]);

  if (upcoming.error) {
    console.error("Similar upcoming auctions:", upcoming.error);
  }

  if (past.error) {
    console.error("Similar past auctions:", past.error);
  }

  const upcomingCards: SimilarCard[] =
    (upcoming.data || []).map(lot => ({
      vin: lot.vin,
      source: lot.auction_source,
      lotNumber: lot.lot_number,
      year: lot.year,
      make: lot.make,
      model: lot.model,
      trim: lot.trim,
      image: lot.thumbnail_url,
      mileage: lot.mileage,
      mileageUnit: lot.mileage_unit,
      damage: lot.primary_damage,
      price: lot.current_bid,
      currency: lot.currency,
      date: lot.auction_date,
      status: lot.auction_status,
    }));

  const pastCards: SimilarCard[] = [];

  for (const cycle of past.data || []) {
    const lot = Array.isArray(cycle.upcoming_auctions)
      ? cycle.upcoming_auctions[0]
      : cycle.upcoming_auctions;

    if (!lot) continue;

    pastCards.push({
      vin: lot.vin,
      source: lot.auction_source,
      lotNumber: lot.lot_number,
      year: lot.year,
      make: lot.make,
      model: lot.model,
      trim: lot.trim,
      image: cycle.image_urls?.[0] || null,
      mileage: cycle.mileage,
      mileageUnit: cycle.mileage_unit,
      damage: cycle.primary_damage,
      price: cycle.sale_price,
      currency: cycle.currency,
      date: cycle.reported_sale_day || cycle.auction_date,
      status: "finished",
    });
  }

  const similarUpcoming = rankMatches(upcomingCards, target);
  const similarPast = rankMatches(pastCards, target);

  return (
    <>
      {similarUpcoming.length > 0 && (
        <section className="mt-10 border-t border-[var(--border)] pt-8">

          <div className="flex flex-wrap items-center justify-between gap-3">
  <h2 className="text-2xl font-bold">
    Similar Upcoming Auctions
  </h2>

  <Link
    href={`/upcoming-auctions?model=${encodeURIComponent(target.normalizedModel)}`}
    prefetch={false}
    className="text-sm font-semibold text-[var(--accent)] hover:underline"
  >
    View more upcoming auctions &rarr;
  </Link>
</div>

          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Explore similar vehicles scheduled for upcoming auctions.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {similarUpcoming.map(card => (
              <SimilarAuctionCard
                key={`${card.source}-${card.lotNumber}`}
                card={card}
                upcoming={true}
              />
            ))}
          </div>

        </section>
      )}

      {similarPast.length > 0 && (
        <section className="mt-10 border-t border-[var(--border)] pt-8">

          <div className="flex flex-wrap items-center justify-between gap-3">
  <h2 className="text-2xl font-bold">
    Similar Past Auction Results
  </h2>

  <Link
    href={`/auction-results?model=${encodeURIComponent(target.normalizedModel)}`}
    prefetch={false}
    className="text-sm font-semibold text-[var(--accent)] hover:underline"
  >
    View more auction results &rarr;
  </Link>
</div>

          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Compare similar vehicles and their confirmed auction sale prices.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {similarPast.map(card => (
              <SimilarAuctionCard
                key={`${card.source}-${card.lotNumber}`}
                card={card}
                upcoming={false}
              />
            ))}
          </div>

        </section>
      )}
    </>
  );
}