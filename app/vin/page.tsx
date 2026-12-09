import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { supabase } from "../../utils/supabase/client";
import { PUBLISHED_MAKES } from "../../utils/publishedMakes";
const PAGE_SIZE = 24;
const MAX_ARCHIVE_PAGES = 300;
const SITE_URL = "https://salvagevinhistory.com";

type VinArchivePageProps = {
  searchParams: Promise<{
    page?: string;
    q?: string;
  }>;
};

function getPageNumber(value?: string) {
  const requestedPage = Number(value || "1");

  return Number.isFinite(requestedPage) && requestedPage > 0
    ? Math.floor(requestedPage)
    : 1;
}

type Vehicle = {
  vin: string;
  year: number | null;
  make: string | null;
  model: string | null;
  trim: string | null;
};

type AuctionLot = {
  id: number;
  vin: string;
  auction_source: string;
  lot_number: string;
  final_bid: number | null;
  auction_date: string | null;
  mileage: number | null;
  primary_damage: string | null;
  image_urls: string[] | null;
};

type VehicleArchiveItem = {
  vehicle: Vehicle;
  lots: AuctionLot[];
};

function formatDate(value: string | null) {
  if (!value) {
    return "Not available";
  }

  const date = new Date(`${value}T00:00:00`);

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatBid(value: number | null) {
  if (value === null) {
    return "Not available";
  }

  return `$${value.toLocaleString()}`;
}

export async function generateMetadata({
  searchParams,
}: VinArchivePageProps): Promise<Metadata> {
  const params = await searchParams;
  const page = getPageNumber(params.page);
  const searchQuery = params.q?.trim() || "";

  if (searchQuery) {
    return {
      title: `Search Results for ${searchQuery}`,
      description: `Search Salvage VIN History for archived Copart and IAAI auction records matching ${searchQuery}.`,
      alternates: {
        canonical: `${SITE_URL}/vin`,
      },
      robots: {
        index: false,
        follow: true,
      },
    };
  }

 const canonical = `${SITE_URL}/vin`;

  const title =
    page === 1
      ? "VIN History Archive | Copart & IAAI Vehicle Records"
      : `VIN History Archive – Page ${page} | Copart & IAAI Records`;

  const description =
    page === 1
      ? "Browse archived vehicle history records from Copart and IAAI. View VIN details, auction dates, final bids, mileage, damage, photos and past auction appearances."
      : `Browse page ${page} of the Salvage VIN History archive with historical Copart and IAAI vehicle records, auction results, mileage, damage and VIN details.`;

  return {
    title,
    description,
    alternates: {
      canonical,
    },
    robots: {
  index: page === 1,
  follow: true,
},
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "Salvage VIN History",
      type: "website",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

export default async function VinArchivePage({
  searchParams,
}: {
  searchParams: Promise<{
  page?: string;
  q?: string;
}>;
}) {
  const params = await searchParams;

const searchQuery = params.q?.trim() || "";

const requestedPage = Number(params.page || "1");

  const currentPage =
    Number.isFinite(requestedPage) && requestedPage > 0
      ? Math.floor(requestedPage)
      : 1;
if (currentPage > MAX_ARCHIVE_PAGES) {
  notFound();
}
  const from = (currentPage - 1) * PAGE_SIZE;
 
 


const {
  data: vehicles,
  error: vehicleError,
} = await supabase.rpc("search_published_vehicle_archive", {
  p_search: searchQuery,
  p_limit: PAGE_SIZE + 1,
  p_offset: from,
  p_published_makes: PUBLISHED_MAKES,
});

if (vehicleError) {
  console.error("VIN archive vehicle error:", {
    message: vehicleError.message,
    code: vehicleError.code,
    details: vehicleError.details,
    hint: vehicleError.hint,
    searchQuery,
    currentPage,
  });

  throw new Error(
    "Unable to load the VIN archive from the database."
  );
}

if (!vehicles) {
  throw new Error(
    "VIN archive query returned no response."
  );
}

const hasNextPage = vehicles.length > PAGE_SIZE;

const vehicleList = vehicles.slice(0, PAGE_SIZE) as Vehicle[];
  const vins = vehicleList.map((vehicle) => vehicle.vin);

  let lots: AuctionLot[] = [];

  if (vins.length > 0) {
    const { data: lotData, error: lotError } = await supabase
      .from("auction_lots")
      .select(
        "id, vin, auction_source, lot_number, final_bid, auction_date, mileage, primary_damage, image_urls"
      )
      .in("vin", vins)
      .order("auction_date", {
        ascending: false,
      })
      .order("id", {
        ascending: false,
      });

    if (lotError) {
  console.error("VIN archive lot error:", lotError);
  throw new Error(
    "Unable to load auction records for the VIN archive."
  );
}

lots = (lotData || []) as AuctionLot[];
  }

  const archiveItems: VehicleArchiveItem[] =
    vehicleList.map((vehicle) => ({
      vehicle,
      lots: lots.filter((lot) => lot.vin === vehicle.vin),
    }));

  if (currentPage > 1 && vehicleList.length === 0) {
  notFound();
}
const buildPageUrl = (page: number) => {
  const params = new URLSearchParams();

  if (searchQuery) {
    params.set("q", searchQuery);
  }

  if (page > 1) {
    params.set("page", String(page));
  }

  const queryString = params.toString();

  return queryString
    ? `/vin?${queryString}`
    : "/vin";
};

  
  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--text-primary)]">
      <section className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-[1440px] px-5 py-10 md:px-8 md:py-12">
          <p className="mb-3 text-xs font-bold uppercase tracking-widest text-[var(--accent)]">Vehicle Auction Archive</p>
          <h1 className="mb-3 text-3xl font-bold tracking-tight md:text-5xl">Vehicle History</h1>
          <p className="max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)] md:text-base">Explore historical Copart and IAAI auction records, including photos, final bids, mileage and reported damage.</p>
          <form action="/vin" method="GET" className="mt-7 max-w-3xl">
            <div className="flex flex-col gap-3 sm:flex-row">
              <input type="text" name="q" defaultValue={searchQuery} placeholder="Search by VIN, make, model, year or trim" aria-label="Search vehicle history archive" className="min-w-0 flex-1 rounded-[10px] border border-[var(--border-hover)] bg-[var(--background)] px-4 py-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-2 focus:outline-[var(--accent)]" />
              <button type="submit" className="cursor-pointer rounded-[10px] bg-[var(--accent)] px-7 py-3.5 text-sm font-bold text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]">Search</button>
            </div>
            <p className="mt-3 text-xs text-[var(--text-secondary)]">Example: BMW M340i, BMW X5 or 2024 BMW</p>
          </form>
        </div>
      </section>
      <div className="mx-auto max-w-[1440px] px-5 py-8 md:px-8 md:py-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="break-words text-2xl font-bold">{searchQuery ? `Results for “${searchQuery}”` : "Vehicle History Archive"}</h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">{archiveItems.length} vehicles on this page {searchQuery && <Link href="/vin" className="ml-3 font-semibold text-[var(--accent)] hover:underline">Clear search</Link>}</p>
          </div>
          <span className="text-sm text-[var(--text-secondary)]">Page {currentPage}</span>
        </div>
        {archiveItems.length === 0 && (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
            <h3 className="text-xl font-bold">No matching vehicles found</h3>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">Try a different VIN, model or year.</p>
            <Link href="/vin" className="mt-5 inline-block font-semibold text-[var(--accent)] hover:underline">Browse all vehicles</Link>
          </div>
        )}
        <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {archiveItems.map(({ vehicle, lots }) => {
            const latestLot = lots[0] || null;
            const lotUrl = latestLot ? `/lot/${latestLot.auction_source.toLowerCase()}/${latestLot.lot_number}` : null;
            const vehicleName = [vehicle.year, vehicle.make?.trim().toLowerCase() === "bmw" ? "BMW" : vehicle.make, vehicle.model].filter(Boolean).join(" ");
            const firstImage = latestLot?.image_urls?.[0];
            const photo = firstImage ? <img src={firstImage} alt={`${vehicleName || vehicle.vin} auction vehicle`} loading="lazy" className="aspect-[4/3] w-full object-cover" /> : <div className="flex aspect-[4/3] items-center justify-center bg-[var(--background)] text-sm text-[var(--text-secondary)]">No photo available</div>;
            return (
              <article key={vehicle.vin} className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--border-hover)]">
                <div className="relative">
                  {lotUrl ? <Link href={lotUrl} prefetch={false} className="block">{photo}</Link> : photo}
                  {latestLot && <span className="pointer-events-none absolute left-3 top-3 rounded-md bg-black/80 px-2.5 py-1 text-xs font-bold uppercase text-white">{latestLot.auction_source}</span>}
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <p className="mb-2 text-xs text-[var(--text-secondary)]">{lots.length} auction {lots.length === 1 ? "record" : "records"}</p>
                  <h3 className="break-words text-lg font-bold leading-tight">{lotUrl ? <Link href={lotUrl} prefetch={false} className="hover:text-[var(--accent)]">{vehicleName || "Archived Vehicle"}</Link> : vehicleName || "Archived Vehicle"}</h3>
                  {vehicle.trim && <p className="mt-1 break-words text-sm text-[var(--text-secondary)]">{vehicle.trim}</p>}
                  <p className="mt-3 break-all font-mono text-xs text-[var(--text-secondary)]">VIN: {vehicle.vin}</p>
                  {latestLot && <div className="my-4 grid gap-2 border-t border-[var(--border)] pt-4 text-sm">
                    <div className="flex flex-wrap justify-between gap-2"><span className="text-[var(--text-secondary)]">Latest auction</span><strong>{formatDate(latestLot.auction_date)}</strong></div>
                    <div className="flex flex-wrap justify-between gap-2"><span className="text-[var(--text-secondary)]">Mileage</span><strong>{latestLot.mileage == null ? "Not available" : `${latestLot.mileage.toLocaleString()} mi`}</strong></div>
                    {latestLot.primary_damage && <div className="flex flex-wrap justify-between gap-2"><span className="text-[var(--text-secondary)]">Damage</span><strong className="break-words">{latestLot.primary_damage}</strong></div>}
                    <div className="mt-2"><p className="text-xs text-[var(--text-secondary)]">Final bid</p><p className="mt-1 text-2xl font-bold text-[var(--accent)]">{formatBid(latestLot.final_bid)}</p></div>
                  </div>}
                  {lotUrl && <Link href={lotUrl} prefetch={false} className="mt-auto block rounded-lg border border-[var(--border-hover)] px-3 py-3 text-center text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]">View Auction Details →</Link>}
                </div>
              </article>
            );
          })}
        </section>
        {(currentPage > 1 || (hasNextPage && currentPage < MAX_ARCHIVE_PAGES)) && <nav aria-label="VIN archive pagination" className="mt-10 flex flex-wrap items-center justify-center gap-3">
          {currentPage > 1 && <Link href={buildPageUrl(currentPage - 1)} prefetch={false} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold hover:border-[var(--accent)]">← Previous</Link>}
          <span className="text-sm text-[var(--text-secondary)]">Page {currentPage}</span>
          {hasNextPage && currentPage < MAX_ARCHIVE_PAGES && <Link href={buildPageUrl(currentPage + 1)} prefetch={false} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold hover:border-[var(--accent)]">Next →</Link>}
        </nav>}
      </div>
    </main>
  );
}
