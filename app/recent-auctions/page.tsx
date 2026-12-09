import Link from "next/link";
import { notFound } from "next/navigation";
import { supabase } from "../../utils/supabase/client";
import { PUBLISHED_MAKES } from "../../utils/publishedMakes";
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await searchParams;

  const requestedPage = Number(params.page || "1");

  const currentPage =
    Number.isInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;

  const canonical =
  "https://salvagevinhistory.com/recent-auctions";

  const title =
    currentPage === 1
      ? "Recent Copart & IAAI Auction Sales"
      : `Recent Copart & IAAI Auction Sales - Page ${currentPage}`;

  const description =
    currentPage === 1
      ? "Browse recently archived Copart and IAAI vehicle auction sales. View VINs, final bids, auction dates, damage information and historical auction records."
      : `Browse page ${currentPage} of recently archived Copart and IAAI vehicle auction sales with VINs, final bids, auction dates, damage information and vehicle history.`;

  return {
    title,
    description,

    alternates: {
      canonical,
    },

    robots: {
  index: currentPage === 1,
  follow: true,
},

    openGraph: {
      title,
      description,
      url: canonical,
      type: "website",
      siteName: "Salvage VIN History",
    },
  };
}
const PAGE_SIZE = 24;
const MAX_ARCHIVE_PAGES = 300;

function formatPrice(price: number | null) {
  if (price === null) {
    return "Price unavailable";
  }

  return `$${price.toLocaleString()}`;
}

function formatDate(date: string | null) {
  if (!date) {
    return "Date unavailable";
  }

  return new Date(`${date}T00:00:00`).toLocaleDateString(
    "en-US",
    {
      month: "short",
      day: "numeric",
      year: "numeric",
    }
  );
}

export default async function RecentAuctionsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await searchParams;

  const requestedPage = Number(params.page || "1");

  const currentPage =
    Number.isInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;
if (currentPage > MAX_ARCHIVE_PAGES) {
  notFound();
}
  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const {
  data: lots,
  error,
} = await supabase
  .from("auction_lots")
  .select(`
      id,
      auction_source,
      lot_number,
      vin,
      final_bid,
      auction_date,
      mileage,
            primary_damage,
      image_urls,
      vehicle:vehicles!inner(make)
    `)
    .or(
      PUBLISHED_MAKES
        .map((make) => `make.ilike.${make}`)
        .join(","),
      { referencedTable: "vehicle" }
    )
    .not("auction_date", "is", null)
    .order("auction_date", {
      ascending: false,
    })
    .order("id", {
      ascending: false,
    })
    .range(from, to);

  if (error) {
    console.error("Auction archive error:", error);

    return (
      <main
        style={{
          maxWidth: "1200px",
          margin: "0 auto",
          padding: "50px 24px",
        }}
      >
        <h1>Recent Auction Sales</h1>
        <p>Could not load auction records.</p>
      </main>
    );
  }

  const vins = [
    ...new Set((lots || []).map((lot) => lot.vin)),
  ];

  const { data: vehicles } =
    vins.length > 0
      ? await supabase
          .from("vehicles")
          .select("vin, year, make, model")
          .in("vin", vins)
      : { data: [] };

  const vehicleMap = new Map(
    (vehicles || []).map((vehicle) => [
      vehicle.vin,
      vehicle,
    ])
  );

  const totalPages = MAX_ARCHIVE_PAGES;

if (currentPage > 1 && (!lots || lots.length === 0)) {
  notFound();
}

  const paginationPages = Array.from(
  new Set([
    1,
    2,
    3,
    currentPage - 2,
    currentPage - 1,
    currentPage,
    currentPage + 1,
    currentPage + 2,
    totalPages - 2,
    totalPages - 1,
    totalPages,
  ])
)
  .filter((page) => page >= 1 && page <= totalPages)
  .sort((a, b) => a - b);

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--text-primary)]">
      <section className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-[1440px] px-6 py-10 lg:px-8">
          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[var(--accent)]">Auction Archive</p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Recent Auction Results</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">Explore recently archived Copart and IAAI auction records, including final bids, mileage and reported damage.</p>
        </div>
      </section>
      <section className="recent-auctions-content mx-auto max-w-[1440px] px-6 py-8 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div><h2 className="text-xl font-bold">Latest Auction Records</h2><p className="mt-1 text-sm text-[var(--text-secondary)]">{(lots || []).length} auction records on this page</p></div>
          <span className="text-sm text-[var(--text-secondary)]">Page {currentPage}</span>
        </div>
        {(!lots || lots.length === 0) && <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-[var(--text-secondary)]">No auction records available.</p>}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {(lots || []).map((lot) => {
            const vehicle = vehicleMap.get(lot.vin);
            const vehicleName = [vehicle?.year, vehicle?.make?.trim().toLowerCase() === "bmw" ? "BMW" : vehicle?.make, vehicle?.model].filter(Boolean).join(" ");
            const lotUrl = `/lot/${lot.auction_source.toLowerCase()}/${lot.lot_number}`;
            return (
              <article key={`${lot.auction_source}-${lot.lot_number}`} className="recent-auction-card flex min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--border-hover)]">
                <Link href={lotUrl} prefetch={false} className="relative block aspect-[16/10] overflow-hidden bg-[var(--surface-elevated)]">
                  {lot.image_urls?.length ? <img src={lot.image_urls[0]} alt={vehicleName || `Auction lot ${lot.lot_number}`} loading="lazy" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-sm text-[var(--text-secondary)]">No photo available</div>}
                  <span className="absolute left-3 top-3 rounded-full bg-[#101216]/90 px-3 py-1 text-xs font-bold text-white">{lot.auction_source}</span>
                </Link>
                <div className="flex flex-1 flex-col p-4">
                  <p className="mb-2 text-xs text-[var(--text-secondary)]">{formatDate(lot.auction_date)}</p>
                  <h2 className="mb-4 text-lg font-bold leading-tight"><Link href={lotUrl} prefetch={false} className="hover:text-[var(--accent)]">{vehicleName || `VIN ${lot.vin}`}</Link></h2>
                  <div className="space-y-2 border-t border-[var(--border)] pt-3 text-xs">
                    <div className="flex justify-between gap-3"><span className="text-[var(--text-secondary)]">Lot</span><strong>#{lot.lot_number}</strong></div>
                    <div className="flex justify-between gap-3"><span className="text-[var(--text-secondary)]">Mileage</span><strong>{lot.mileage == null ? "Not available" : `${lot.mileage.toLocaleString("en-US")} mi`}</strong></div>
                    <div className="flex justify-between gap-3"><span className="text-[var(--text-secondary)]">Damage</span><strong className="min-w-0 break-words text-right">{lot.primary_damage || "Not available"}</strong></div>
                    <div className="break-all text-[var(--text-secondary)]">VIN: <Link href={lotUrl} prefetch={false} className="font-mono text-[var(--text-primary)] hover:text-[var(--accent)]">{lot.vin}</Link></div>
                  </div>
                  <div className="mt-auto pt-4"><p className="text-xs text-[var(--text-secondary)]">Final bid</p><p className="text-xl font-bold text-[var(--accent)]">{formatPrice(lot.final_bid)}</p></div>
                  <Link href={lotUrl} prefetch={false} className="mt-4 rounded-lg border border-[var(--border-hover)] px-3 py-2.5 text-center text-sm font-semibold transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]">View Auction Details →</Link>
                </div>
              </article>
            );
          })}
        </div>
        <nav aria-label="Auction results pagination" className="mt-10 flex flex-wrap items-center justify-center gap-2 text-sm">
          {currentPage > 1 && <Link href={currentPage === 2 ? "/recent-auctions" : `/recent-auctions?page=${currentPage - 1}`} prefetch={false} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 hover:text-[var(--accent)]">← Previous</Link>}
          {paginationPages.map((page, index) => (
            <span key={page} className="flex items-center gap-2">
              {index > 0 && page - paginationPages[index - 1] > 1 && <span className="text-[var(--text-secondary)]">…</span>}
              {page === currentPage ? <span aria-current="page" className="rounded-lg bg-[var(--accent)] px-4 py-2 font-bold text-[var(--accent-foreground)]">{page}</span> : <Link href={page === 1 ? "/recent-auctions" : `/recent-auctions?page=${page}`} prefetch={false} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 hover:text-[var(--accent)]">{page}</Link>}
            </span>
          ))}
          {currentPage < totalPages && <Link href={`/recent-auctions?page=${currentPage + 1}`} prefetch={false} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 hover:text-[var(--accent)]">Next →</Link>}
        </nav>
      </section>
    </main>
  );
}
