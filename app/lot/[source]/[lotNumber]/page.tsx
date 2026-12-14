
import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSupabaseAdmin } from "../../../../lib/auth/supabase-admin";
import AuctionSaleType from "../../../components/AuctionSaleType";
import AuctionPhotoGallery from "../../../components/AuctionPhotoGallery";
import AuctionCountdown from "../../../components/AuctionCountdown";
import RemoveListingButton from "../../../components/RemoveListingButton";
import SimilarAuctions from "../../../components/SimilarAuctions";
import VinSpecifications from "../../../components/VinSpecifications";
import { Suspense } from "react";
import ImportCalculator from "../../../components/ImportCalculator";
import { getImportPricing } from "../../../../lib/getImportPricing";

export const dynamic = "force-dynamic";

async function ImportPanel({
  lot,
  vehicleName
}: {
  lot: NonNullable<Awaited<ReturnType<typeof getAuction>>>;
  vehicleName: string;
}) {
  const quote = await getImportPricing(lot).catch(error => {
    console.error("Import pricing error:", error);
    return null;
  });

  return (
    <ImportCalculator
      pricing={quote?.pricing ?? null}
      auctionCurrency={lot.currency?.toUpperCase() === "CAD" ? "CAD" : quote?.isCanada && !lot.currency ? "CAD" : "USD"}
      cadPerEur={quote?.cadPerEur ?? null}
      usesFallback={quote?.usesFallback ?? false}
      titleRequiresReview={quote?.titleRequiresReview ?? false}
      imageUrl={lot.image_urls?.[0] ?? undefined}
      currentBid={Number(lot.current_bid ?? 100)}
      isElectric={quote?.isElectric ?? false}
      rateDate={quote?.rateDate ?? ""}
      vehicleName={vehicleName}
      vin={lot.vin}
      lotNumber={lot.lot_number}
      auctionSource={lot.auction_source}
    />
  );
}

type RouteParams = {
  source: string;
  lotNumber: string;
};

const getAuction = cache(async (
  source: string,
  lotNumber: string
) => {
  const auctionSource = source.toUpperCase();

  if (
    !["COPART", "IAAI"].includes(auctionSource) ||
    !/^[0-9]+$/.test(lotNumber)
  ) {
    return null;
  }

  const admin = getSupabaseAdmin();

  const { data, error } = await admin
    .from("upcoming_auctions")
    .select(`
      auction_source,
      lot_number,
      vin,
      year,
      make,
      model,
      normalized_model,
      trim,
      vehicle_type,
      body_type,
      exterior_color,
      engine,
      transmission,
      drivetrain,
      fuel_type,
      mileage,
      mileage_unit,
      primary_damage,
      secondary_damage,
      run_condition,
      keys_present,
      title_document,
      seller,
      auction_date,
      auction_status,
      auction_phase,
      auction_location,
      auction_url,
      current_bid,
      buy_now_price,
      estimated_retail_value,
      estimated_repair_cost,
     image_urls,
provider_updated_at,
is_active,
      is_removed,
auction_outcome,
sale_price,
result_confirmed,
sold_buy_now,
currency,
sale_status:raw_data->details->>sale_status
    `)
    .eq("auction_source", auctionSource)
.eq("lot_number", lotNumber)
.eq("make", "BMW")
.maybeSingle();

  if (error) {
    console.error("Upcoming auction lookup error:", error);
    throw new Error("Failed to load auction listing");
  }

  return data;
});
const getAuctionHistory = cache(async (vin: string) => {
  const admin = getSupabaseAdmin();

  const { data, error } = await admin
    .from("auction_cycles")
    .select(`
      id,
      auction_date,
      reported_sale_day,
      auction_outcome,
      recorded_bid,
      sale_price,
      sale_type,
currency,
mileage,
mileage_unit,
      sold_buy_now,
      upcoming_auctions!inner (
        auction_source,
        lot_number,
        vin,
        is_removed,
        make
      )
    `)
    .eq("upcoming_auctions.vin", vin)
    .eq("upcoming_auctions.make", "BMW")
    .eq("result_confirmed", true)
    .eq("auction_status", "finished")
    .order("auction_date", { ascending: false })
    .order("id", { ascending: false });

  if (error) {
    console.error("Auction history lookup error:", error);
    throw new Error("Failed to load auction history");
  }

  return (data || []).map(cycle => ({
    ...cycle,
    lot: Array.isArray(cycle.upcoming_auctions)
      ? cycle.upcoming_auctions[0]
      : cycle.upcoming_auctions
  }));
});
function formatPrice(value: number | null) {
  return value == null
    ? "Not available"
    : `$${value.toLocaleString("en-US")}`;
}

function formatDate(value: string | null) {
  if (!value) return "Date pending";

  return new Date(value).toLocaleString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  });
}

function formatMileage(
  mileage: number | null,
  unit: string | null
) {
  if (mileage == null) return "Not available";

  return [
    mileage.toLocaleString("en-US"),
    unit,
  ].filter(Boolean).join(" ");
}

function getSourceUrl(
  value: string | null,
  source: string
) {
  if (!value) return null;

  try {
    const url = new URL(value);

    const domain =
      source === "COPART" ? "copart.com" : "iaai.com";

    if (
      url.protocol === "https:" &&
      (
        url.hostname === domain ||
        url.hostname.endsWith(`.${domain}`)
      )
    ) {
      return url.href;
    }
  } catch {
    return null;
  }

  return null;
}

function Detail({
  label,
  value,
}: {
  label: string;
  value: string | number | null | undefined;
}) {
  if (value == null || value === "") return null;

  return (
    <div className="min-w-0 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
      <p className="mb-1.5 text-xs uppercase tracking-wide text-[var(--text-secondary)]">
        {label}
      </p>
      <p className="break-words text-sm font-bold">
        {value}
      </p>
    </div>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<RouteParams>;
}): Promise<Metadata> {
  const { source, lotNumber } = await params;
  const lot = await getAuction(source, lotNumber);

  if (!lot) {
    return {
      title: "Auction Listing Not Found",
      robots: { index: false, follow: true },
    };
  }

  const vehicleName = [
    lot.year,
    lot.make,
    lot.model,
    lot.trim,
  ].filter(Boolean).join(" ");

  const canonical =
    `/lot/${lot.auction_source.toLowerCase()}/${lot.lot_number}`;

  return {
    title: `${vehicleName} - ${lot.auction_source} Lot ${lot.lot_number}`,
    description:
      `${vehicleName}, VIN ${lot.vin}. View auction photographs, reported damage, current bid and Buy Now information.`,
   alternates: {
  canonical,
},
robots: {
  index: process.env.AUTOAUCTION_INDEXING_ENABLED === "true",
  follow: true,
},
  };
}

export default async function UpcomingAuctionDetailPage({
  params,
}: {
  params: Promise<RouteParams>;
}) {
  const { source, lotNumber } = await params;
  const lot = await getAuction(source, lotNumber);

  if (!lot) notFound();
const auctionHistory = await getAuctionHistory(lot.vin);
  const vehicleName = [
    lot.year,
    lot.make,
    lot.model,
    lot.trim,
  ].filter(Boolean).join(" ");

  const images: string[] = lot.image_urls || [];

  const sourceUrl = getSourceUrl(
    lot.auction_url,
    lot.auction_source
  );

  const datePassed =
    lot.auction_date !== null &&
    new Date(lot.auction_date).getTime() < Date.now();

  const status =
    lot.auction_status === "finished"
        ? lot.result_confirmed
            ? lot.auction_outcome || "Completed"
            : "Result awaiting confirmation"
        : lot.auction_status === "live"
            ? "Live auction (reported)"
            : (lot.is_active && !lot.is_removed)
                ? datePassed
                    ? "Status awaiting update"
                    : lot.auction_date
                        ? "Scheduled"
                        : "Date pending"
                : "Inactive";
  

  const modelUrl =
    `/upcoming-auctions?model=${encodeURIComponent(
      lot.normalized_model || ""
    )}`;

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--text-primary)]">

      {/* VEHICLE HEADER */}

      <section className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-[1320px] px-5 py-8 lg:px-8">

          <Link
            href="/upcoming-auctions"
            prefetch={false}
            className="mb-6 inline-block text-sm font-semibold text-[var(--accent)] hover:underline"
          >
            &larr; Back to Upcoming Auctions
          </Link>

          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">

            <div className="min-w-0">
              <p className="mb-3 text-xs font-bold uppercase tracking-widest text-[var(--accent)]">
                {(lot.is_active && !lot.is_removed) ? "Upcoming Auction" : "Auction History"}
              </p>

              <h1 className="break-words text-3xl font-bold tracking-tight sm:text-4xl">
                {vehicleName || lot.vin}
              </h1>

              <Link
                href={modelUrl}
                prefetch={false}
                className="mt-3 inline-block text-sm text-[var(--accent)] hover:underline"
              >
                Browse more BMW {lot.normalized_model} auctions
              </Link>

              <div className="mt-6">
                <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[var(--text-secondary)]">
                  VIN
                </p>

                <strong className="break-all font-mono text-xl sm:text-2xl">
                  {lot.vin}
                </strong>
                {auctionHistory.length > 0 && (
  <div className="mt-3">
    <a
      href="#sales-history"
      className="text-sm font-semibold text-[var(--accent)] hover:underline"
    >
      View Sales History ({auctionHistory.length}) &darr;
    </a>
  </div>
)}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-5 border-t border-[var(--border)] pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">

              <div>
                <p className="text-xl font-bold">
                  #{lot.lot_number}
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Lot number
                </p>
              </div>

              <div>
                <p className="text-xl font-bold">
                  {images.length}
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Auction photos
                </p>
              </div>

              <div>
                <p className="text-xl font-bold">
                  {lot.auction_source}
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Auction source
                </p>
              </div>

              <div>
                <p className="text-sm font-bold">
                  {status}
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Listing status
                </p>
              </div>

            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1320px] px-5 py-8 lg:px-8">

        {/* PHOTO GALLERY AND AUCTION SUMMARY */}

        <section className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.85fr)]">

          <div className="min-w-0">
            <AuctionPhotoGallery
              images={images}
              vehicleName={vehicleName || lot.vin}
              auctionSource={lot.auction_source}
              lotNumber={lot.lot_number}
            />
          </div>

          <aside className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-7">

            <div className="mb-5 flex flex-wrap items-center gap-3">
              <span className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-xs font-bold text-black">
                {lot.auction_source}
              </span>

              <span className="text-sm text-[var(--text-secondary)]">
                Lot #{lot.lot_number}
              </span>
            </div>
            {(lot.is_active && !lot.is_removed) && lot.auction_source === "COPART" && (
  <div className="mb-4">
    <AuctionSaleType value={lot.sale_status} />
  </div>
)}
{(lot.is_active && !lot.is_removed) ? (
  <AuctionCountdown
    auctionDate={lot.auction_date}
    auctionStatus={lot.auction_status}
  />
) : (
  <div className={`mb-5 rounded-lg border p-4 ${
    lot.result_confirmed && lot.auction_outcome === "Sold"
      ? "border-green-500/30 bg-green-500/10 text-green-400"
      : "border-[var(--border)] bg-[var(--background)] text-[var(--text-secondary)]"
  }`}>
    <p className="text-sm font-bold">
      {status}
    </p>
  </div>
)}
            <div className="mb-6">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                {lot.result_confirmed && lot.auction_outcome === "Sold"
  ? "Confirmed sale price"
  : (lot.is_active && !lot.is_removed)
    ? "Last reported current bid"
    : "Last recorded bid"}
              </p>

              <strong className="break-words text-4xl font-bold tracking-tight text-[var(--accent)]">
              {formatPrice(
  lot.result_confirmed && lot.auction_outcome === "Sold"
    ? lot.sale_price
    : lot.current_bid
)}
              </strong>
            </div>

            {(lot.is_active && !lot.is_removed) && lot.buy_now_price != null && (
              <div className="mb-6 rounded-lg border border-[var(--border)] bg-[var(--background)] p-4">
                <p className="mb-2 text-xs uppercase tracking-wide text-[var(--text-secondary)]">
                  Buy Now price
                </p>

                <strong className="text-2xl font-bold">
                  {formatPrice(lot.buy_now_price)}
                </strong>
              </div>
            )}

            <dl className="space-y-4 border-t border-[var(--border)] pt-5 text-sm">

              {[
                ["Auction date", formatDate(lot.auction_date)],
                ["Location", lot.auction_location],
                ["Mileage", formatMileage(lot.mileage, lot.mileage_unit)],
                ["Primary damage", lot.primary_damage],
                ["Run condition", lot.run_condition],
                [
                  "Keys",
                  lot.keys_present == null
                    ? "Not available"
                    : lot.keys_present
                      ? "Present"
                      : "Not reported as present",
                ],
                ["Title document", lot.title_document],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-start justify-between gap-5"
                >
                  <dt className="text-[var(--text-secondary)]">
                    {label}
                  </dt>
                  <dd className="min-w-0 break-words text-right font-semibold">
                    {value || "Not available"}
                  </dd>
                </div>
              ))}

            </dl>

            <div className="mt-6 space-y-3">

             {(lot.is_active && !lot.is_removed) && (
  <Suspense fallback={
    <p className="py-4 text-sm text-[var(--text-secondary)]">
      Loading import calculator...
    </p>
  }>
    <ImportPanel
      lot={lot}
      vehicleName={vehicleName || lot.vin}
    />
  </Suspense>
)}
<RemoveListingButton
  vin={lot.vin}
  auctionSource={lot.auction_source}
  lotNumber={lot.lot_number}
/>
             

            </div>

            <div className="mt-6 rounded-lg border border-[var(--border)] bg-[var(--background)] p-4 text-xs leading-relaxed text-[var(--text-secondary)]">
              <p>
                Auction prices and availability may have
                changed since the last provider update.
                Confirm all information with the original
                auction platform before bidding.
              </p>

              <p className="mt-3">
                Last provider update:{" "}
                {formatDate(lot.provider_updated_at)}
              </p>

          {datePassed && !lot.result_confirmed && (
                <p className="mt-3 font-semibold text-[var(--accent)]">
                  The reported auction time has passed.
                  The latest result is not yet available
                  in our inventory.
                </p>
              )}
            </div>

          </aside>
        </section>

        {/* VEHICLE SPECIFICATIONS */}

        <section className="mt-10 border-t border-[var(--border)] pt-8">

          <h2 className="text-2xl font-bold">
            Vehicle Specifications
          </h2>

          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Specifications reported for this auction listing.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Detail label="Year" value={lot.year} />
            <Detail label="Make" value={lot.make} />
            <Detail label="Model" value={lot.model} />
            <Detail label="Trim" value={lot.trim} />
            <Detail label="Body style" value={lot.body_type} />
            <Detail label="Exterior color" value={lot.exterior_color} />
            <Detail label="Engine" value={lot.engine} />
            <Detail label="Transmission" value={lot.transmission} />
            <Detail label="Drivetrain" value={lot.drivetrain} />
            <Detail label="Fuel type" value={lot.fuel_type} />
            <Detail
              label="Mileage"
              value={formatMileage(lot.mileage, lot.mileage_unit)}
            />
          </div>

        </section>

        {/* CONDITION AND AUCTION DETAILS */}

        <section className="mt-10 border-t border-[var(--border)] pt-8">

          <h2 className="text-2xl font-bold">
            Auction &amp; Condition Details
          </h2>

          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">

            <Detail
              label="Primary damage"
              value={lot.primary_damage}
            />

            <Detail
              label="Secondary damage"
              value={lot.secondary_damage}
            />

            <Detail
              label="Run condition"
              value={lot.run_condition}
            />

            <Detail
              label="Keys"
              value={
                lot.keys_present == null
                  ? null
                  : lot.keys_present
                    ? "Present"
                    : "Not reported as present"
              }
            />

            <Detail
              label="Seller"
              value={lot.seller}
            />

            <Detail
              label="Title document"
              value={lot.title_document}
            />

            <Detail
              label="Estimated retail value"
              value={
                lot.estimated_retail_value == null
                  ? null
                  : formatPrice(lot.estimated_retail_value)
              }
            />

            <Detail
              label="Estimated repair cost"
              value={
                lot.estimated_repair_cost == null
                  ? null
                  : formatPrice(lot.estimated_repair_cost)
              }
            />

          </div>

        </section>

{/* SALES HISTORY */}

<section
  id="sales-history"
  className="mt-10 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]"
>
  <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
    <h2 className="text-lg font-bold">
      Sales History
      <span className="ml-2 text-sm text-[var(--text-secondary)]">
        ({auctionHistory.length})
      </span>
    </h2>
  </div>

  {auctionHistory.length === 0 ? (
    <p className="px-5 py-5 text-sm text-[var(--text-secondary)]">
      No previous completed auction results recorded.
    </p>
  ) : (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[780px] text-left text-sm">

        <thead className="bg-[var(--background)] text-xs text-[var(--text-secondary)]">
          <tr>
            {[
              "Auction",
              "Date",
              "Lot #",
              "Recorded price",
              "Odometer",
              "Status",
              "Sale type"
            ].map(label => (
              <th
                key={label}
                className="whitespace-nowrap px-4 py-3 font-semibold"
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {auctionHistory.map(cycle => {
            const relatedLot = cycle.lot;

            if (!relatedLot) return null;

            const isCurrentLot =
              relatedLot.auction_source === lot.auction_source &&
              relatedLot.lot_number === lot.lot_number;

            const isSold =
              cycle.auction_outcome === "Sold";

            const price = isSold
              ? cycle.sale_price
              : cycle.recorded_bid;

            const formattedPrice = price == null
              ? "â€”"
              : `${price.toLocaleString("en-US")} ${cycle.currency || "USD"}`;

            const date = cycle.reported_sale_day
              || cycle.auction_date?.slice(0, 10)
              || "â€”";

            return (
              <tr
                key={cycle.id}
                className="border-t border-[var(--border)] hover:bg-[var(--background)]"
              >

                <td className="px-4 py-3">
                  <span className={`rounded px-2 py-1 text-xs font-bold ${
                    relatedLot.auction_source === "COPART"
                      ? "bg-blue-500/15 text-blue-400"
                      : "bg-red-500/15 text-red-400"
                  }`}>
                    {relatedLot.auction_source}
                  </span>
                </td>

                <td className="whitespace-nowrap px-4 py-3">
                  {date}
                </td>

                <td className="whitespace-nowrap px-4 py-3">
                  {isCurrentLot ? (
                    <span className="font-semibold">
                      #{relatedLot.lot_number}
                    </span>
                  ) : (
                    <Link
                      href={`/lot/${relatedLot.auction_source.toLowerCase()}/${relatedLot.lot_number}`}
                      prefetch={false}
                      className="text-[var(--accent)] hover:underline"
                    >
                      #{relatedLot.lot_number}
                    </Link>
                  )}
                </td>

                <td className="whitespace-nowrap px-4 py-3">
                  <p className="font-bold">
                    {formattedPrice}
                  </p>

                  {price != null && (
                    <p className="mt-1 text-[10px] text-[var(--text-secondary)]">
                      {isSold ? "Sale price" : "Recorded bid"}
                    </p>
                  )}
                </td>

                <td className="whitespace-nowrap px-4 py-3">
                  {formatMileage(
                    cycle.mileage,
                    cycle.mileage_unit
                  )}
                </td>

                <td className="whitespace-nowrap px-4 py-3">
                  <span className={`rounded px-2 py-1 text-xs font-semibold ${
                    isSold
                      ? "bg-green-500/10 text-green-400"
                      : cycle.auction_outcome === "Sold on Approval"
                        ? "bg-yellow-500/10 text-yellow-400"
                        : cycle.auction_outcome?.toLowerCase() === "not sold"
                          ? "bg-red-500/10 text-red-400"
                          : "bg-[var(--background)] text-[var(--text-secondary)]"
                  }`}>
                    {cycle.sold_buy_now && isSold
                      ? "Sold via Buy Now"
                      : cycle.auction_outcome || "Completed"}
                  </span>
                </td>

                <td className="whitespace-nowrap px-4 py-3 text-[var(--text-secondary)]">
                  {cycle.sale_type || "â€”"}
                </td>

              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  )}

</section>

<Suspense fallback={null}>
  <VinSpecifications vin={lot.vin} />
</Suspense>

<SimilarAuctions
  vin={lot.vin}
  make={lot.make}
  model={lot.model}
  normalizedModel={lot.normalized_model}
  trim={lot.trim}
  year={lot.year}
/>


        {/* LISTING DISCLAIMER */}

        <section className="mb-10 mt-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <h2 className="mb-3 text-lg font-bold">
            About This Auction Listing
          </h2>

          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            This listing contains information reported by
            the auction data provider. Vehicle condition,
            mileage, damage, prices and availability are
            subject to change. These details do not
            represent an independent vehicle inspection.
            AutoAuction is not affiliated with
            Copart or IAAI.
          </p>
        </section>

      </div>
    </main>
  );
}



