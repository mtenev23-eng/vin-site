import Link from "next/link";
import { notFound } from "next/navigation";

import { supabase } from "../../../utils/supabase/client";
import { isPublishedMake } from "../../../utils/publishedMakes";
import {
  displayModel,
  slugifyModel,
  normalizeModelName as sharedNormalizeModelName,
} from "../../../utils/vehicle-models";
type Vehicle = {
  vin: string;
  year: number | null;
  make: string | null;
  model: string | null;
  trim: string | null;
};

type AuctionLot = {
  id: number;
  auction_source: string;
  lot_number: string;
  vin: string;
  final_bid: number | null;
  auction_date: string | null;
  mileage: number | null;
  primary_damage: string | null;
  image_urls: string[] | null;
};

type VehicleCard = {
  vehicle: Vehicle;
  lot: AuctionLot | null;
};

type ModelSummary = {
  model: string;
  vehicleCount: number;
  rawModels: string[];
};

const PAGE_SIZE = 24;
const MAX_ARCHIVE_PAGES = 300;
const SUPPORTED_MAKES: Record<
  string,
  {
    databaseMake: string;
    displayName: string;
  }
> = {
  toyota: {
    databaseMake: "TOYOTA",
    displayName: "Toyota",
  },
  ford: {
    databaseMake: "FORD",
    displayName: "Ford",
  },
  honda: {
    databaseMake: "HONDA",
    displayName: "Honda",
  },
  hyundai: {
    databaseMake: "HYUNDAI",
    displayName: "Hyundai",
  },
  bmw: {
    databaseMake: "BMW",
    displayName: "BMW",
  },
  chevrolet: {
    databaseMake: "CHEVROLET",
    displayName: "Chevrolet",
  },
  tesla: {
    databaseMake: "TESLA",
    displayName: "Tesla",
  },
  jeep: {
    databaseMake: "JEEP",
    displayName: "Jeep",
  },
  "mercedes-benz": {
    databaseMake: "MERCEDES-BENZ",
    displayName: "Mercedes-Benz",
  },
  nissan: {
    databaseMake: "NISSAN",
    displayName: "Nissan",
  },
  lexus: {
    databaseMake: "LEXUS",
    displayName: "Lexus",
  },
  kia: {
    databaseMake: "KIA",
    displayName: "Kia",
  },
  audi: {
    databaseMake: "AUDI",
    displayName: "Audi",
  },
  porsche: {
  databaseMake: "PORSCHE",
  displayName: "Porsche",
},
  dodge: {
    databaseMake: "DODGE",
    displayName: "Dodge",
  },
  volkswagen: {
    databaseMake: "VOLKSWAGEN",
    displayName: "Volkswagen",
  },
  mazda: {
    databaseMake: "MAZDA",
    displayName: "Mazda",
  },
  "land-rover": {
    databaseMake: "LAND ROVER",
    displayName: "Land Rover",
  },
  volvo: {
    databaseMake: "VOLVO",
    displayName: "Volvo",
  },
  mitsubishi: {
    databaseMake: "MITSUBISHI",
    displayName: "Mitsubishi",
  },
  buick: {
    databaseMake: "BUICK",
    displayName: "Buick",
  },
  chrysler: {
    databaseMake: "CHRYSLER",
    displayName: "Chrysler",
  },
};






const BMW_MODEL_GROUPS = [
  "1 Series",
  "2 Series",
  "3 Series",
  "4 Series",
  "5 Series",
  "6 Series",
  "7 Series",
  "8 Series",
  "Z Series",
  "X Series",
  "M",
];

function getBmwModelGroup(model: string) {
  const value = displayModel(model).toUpperCase();

  if (
    value.startsWith("Z3") ||
    value.startsWith("Z4") ||
    value.startsWith("Z8")
  ) {
    return "Z Series";
  }

  if (
    /^X[1-7]\b/.test(value) ||
    value === "XM"
  ) {
    return "X Series";
  }

  if (
    /^M[1-8]\b/.test(value) ||
    value.startsWith("M2") ||
    value.startsWith("M3") ||
    value.startsWith("M4") ||
    value.startsWith("M5") ||
    value.startsWith("M6") ||
    value.startsWith("M8")
  ) {
    return "M";
  }

  if (
    value.startsWith("M235") ||
    value.startsWith("M240") ||
    value.startsWith("M340") ||
    value.startsWith("M440") ||
    value.startsWith("M550") ||
    value.startsWith("M850")
  ) {
    return "M";
  }

  if (
    value.startsWith("1 SERIES") ||
    /^1\d{2}/.test(value)
  ) {
    return "1 Series";
  }

  if (
    value.startsWith("2 SERIES") ||
    /^2\d{2}/.test(value)
  ) {
    return "2 Series";
  }

  if (
    value.startsWith("3 SERIES") ||
    /^3\d{2}/.test(value)
  ) {
    return "3 Series";
  }

  if (
    value.startsWith("4 SERIES") ||
    /^4\d{2}/.test(value)
  ) {
    return "4 Series";
  }

  if (
    value.startsWith("5 SERIES") ||
    /^5\d{2}/.test(value)
  ) {
    return "5 Series";
  }

  if (
    value.startsWith("6 SERIES") ||
    /^6\d{2}/.test(value)
  ) {
    return "6 Series";
  }

  if (
    value.startsWith("7 SERIES") ||
    /^7\d{2}/.test(value)
  ) {
    return "7 Series";
  }

  if (
    value.startsWith("8 SERIES") ||
    /^8\d{2}/.test(value)
  ) {
    return "8 Series";
  }

  return null;
}

function formatPrice(price: number | null) {
  if (price === null) return "Price unavailable";

  return `$${price.toLocaleString()}`;
}

function formatDate(date: string | null) {
  if (!date) return "Date unavailable";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatMileage(mileage: number | null) {
  if (mileage === null) return "Mileage unavailable";

  return `${mileage.toLocaleString()} mi`;
}

async function getModelSummaries(databaseMake: string) {
  const { data, error } = await supabase
    .from("vehicles")
    .select("model")
    .ilike("make", databaseMake);

  if (error) {
    console.error("Model summary error:", error);
    return [] as ModelSummary[];
  }

 const summaries = new Map<
  string,
  {
    vehicleCount: number;
    rawModels: Set<string>;
  }
>();

for (const vehicle of data || []) {
  const model = vehicle.model?.trim();

  if (!model) continue;

  const normalizedModel = sharedNormalizeModelName(databaseMake, model);

  const existing = summaries.get(normalizedModel);

  if (existing) {
    existing.vehicleCount += 1;
    existing.rawModels.add(model);
  } else {
    summaries.set(normalizedModel, {
      vehicleCount: 1,
      rawModels: new Set([model]),
    });
  }
}

return Array.from(summaries.entries())
  .map(([model, summary]) => ({
    model,
    vehicleCount: summary.vehicleCount,
    rawModels: Array.from(summary.rawModels),
  }))
  .sort((a, b) => {
    if (b.vehicleCount !== a.vehicleCount) {
      return b.vehicleCount - a.vehicleCount;
    }

    return a.model.localeCompare(b.model);
  });
}

async function getVehicleArchive(
  databaseMake: string,
  selectedModel: string | null,
  page: number
) {
  const from = (page - 1) * PAGE_SIZE;
const to = from + PAGE_SIZE;

  const prefixMap: Record<string, string> = {
    "1 Series": "1",
    "2 Series": "2",
    "3 Series": "3",
    "4 Series": "4",
    "5 Series": "5",
    "6 Series": "6",
    "7 Series": "7",
    "8 Series": "8",
    "Z Series": "Z",
    "X Series": "X",
    M: "M",
  };

  /*
   * STEP 1:
   * Fetch only the 24 vehicles needed for this page.
   */
 let vehicleQuery = supabase
  .from("vehicles")
  .select("vin, year, make, model, trim")
  .ilike("make", databaseMake)
    .order("latest_auction_date", {
  ascending: false,
  nullsFirst: false,
})
.order("vin", { ascending: true });

  if (selectedModel) {
    if (
      databaseMake.toUpperCase() === "BMW" &&
      BMW_MODEL_GROUPS.includes(selectedModel)
    ) {
      vehicleQuery = vehicleQuery.ilike(
        "model",
        `${prefixMap[selectedModel]}%`
      );
    } else {
      vehicleQuery = vehicleQuery.eq(
        "model",
        selectedModel
      );
    }
  }

 const {
  data: vehicles,
  error: vehicleError,
} = await vehicleQuery.range(from, to);

if (vehicleError) {
  console.error(
    "Vehicle archive vehicle query error:",
    vehicleError
  );

  return {
    cards: [] as VehicleCard[],
    hasNextPage: false,
    failed: true,
  };
}

const fetchedVehicles = (vehicles || []) as Vehicle[];

const hasNextPage = fetchedVehicles.length > PAGE_SIZE;

const typedVehicles = fetchedVehicles.slice(0, PAGE_SIZE);

if (typedVehicles.length === 0) {
  return {
    cards: [] as VehicleCard[],
    hasNextPage: false,
    failed: false,
  };
}

  /*
   * STEP 2:
   * Fetch auction history only for those 24 VINs.
   */
  const vins = typedVehicles.map(
    (vehicle) => vehicle.vin
  );

  const {
    data: lots,
    error: lotError,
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
      image_urls
    `)
    .in("vin", vins)
    .not("auction_date", "is", null)
    .order("auction_date", {
      ascending: false,
      nullsFirst: false,
    })
    .order("id", {
      ascending: false,
    });

  if (lotError) {
  console.error(
    "Vehicle archive lot query error:",
    lotError
  );

  return {
    cards: [] as VehicleCard[],
    hasNextPage: false,
    failed: true,
  };
}

  /*
   * Because lots are newest-first, keep the first
   * auction lot found for each VIN.
   */
  const latestLotByVin = new Map<
    string,
    AuctionLot
  >();

  for (const lot of lots || []) {
    if (!latestLotByVin.has(lot.vin)) {
      latestLotByVin.set(
        lot.vin,
        lot as AuctionLot
      );
    }
  }

  const cards: VehicleCard[] =
    typedVehicles.map((vehicle) => ({
      vehicle,
      lot:
        latestLotByVin.get(vehicle.vin) ||
        null,
    }));

 return {
  cards,
  hasNextPage,
  failed: false,
};
}

function getPaginationPages(currentPage: number, totalPages: number) {
  const pages = new Set<number>();

  for (let page = 1; page <= Math.min(3, totalPages); page++) {
    pages.add(page);
  }

  for (
    let page = Math.max(1, currentPage - 2);
    page <= Math.min(totalPages, currentPage + 2);
    page++
  ) {
    pages.add(page);
  }

  for (
    let page = Math.max(1, totalPages - 2);
    page <= totalPages;
    page++
  ) {
    pages.add(page);
  }

  return Array.from(pages).sort((a, b) => a - b);
}

function makeArchiveUrl(
  makeSlug: string,
  page: number,
  model: string | null
) {
  const params = new URLSearchParams();

  if (model) {
    params.set("model", model);
  }

  if (page > 1) {
    params.set("page", String(page));
  }

  const query = params.toString();

  return `/vehicles/${makeSlug}${query ? `?${query}` : ""}`;
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ make: string }>;
  searchParams: Promise<{
    page?: string;
    model?: string;
  }>;
}) {
  const { make: makeSlug } = await params;
  const query = await searchParams;

  const normalizedMakeSlug = makeSlug.toLowerCase();
  const config = SUPPORTED_MAKES[normalizedMakeSlug];

 if (!config || !isPublishedMake(config.databaseMake)) {
    return {
      title: "Vehicle Make Not Found",
      robots: {
        index: false,
        follow: true,
      },
    };
  }

  const page = Math.max(1, Number(query.page) || 1);
  if (!Number.isInteger(page) || page > MAX_ARCHIVE_PAGES) {
  notFound();
}
  const selectedModel = query.model?.trim() || null;

  const canonical =
    `https://salvagevinhistory.com/vehicles/${normalizedMakeSlug}`;

  const title = selectedModel
    ? `${config.displayName} ${displayModel(
        selectedModel
      )} Auction Records`
    : page > 1
    ? `${config.displayName} Auction History - Page ${page}`
    : `${config.displayName} Auction History & Salvage Vehicle Records`;

  const description = selectedModel
    ? `Browse archived ${config.displayName} ${displayModel(
        selectedModel
      )} vehicles from Copart and IAAI. Research VINs, final bids, mileage, damage and historical auction records.`
    : `Research historical ${config.displayName} vehicles from Copart and IAAI. Browse auction records by model, VIN, final bid, mileage, damage and auction history.`;

  return {
    title,
    description,

    alternates: {
      canonical,
    },

    robots: {
      index: !selectedModel && page === 1,
      follow: true,
    },

    openGraph: {
      title,
      description,
      url: canonical,
      type: "website",
      siteName: "Salvage VIN History",
    },

    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

export default async function VehicleMakePage({
  params,
  searchParams,
}: {
  params: Promise<{ make: string }>;
  searchParams: Promise<{
    page?: string;
    model?: string;
  }>;
}) {
  const { make: makeSlug } = await params;
  const query = await searchParams;

  const normalizedMakeSlug = makeSlug.toLowerCase();

  const config = SUPPORTED_MAKES[normalizedMakeSlug];

 if (!config || !isPublishedMake(config.databaseMake)) {
    notFound();
  }

  const page = Math.max(1, Number(query.page) || 1);

  const models = await getModelSummaries(config.databaseMake);

const requestedModel = query.model?.trim() ||
 null;

const isBmw = normalizedMakeSlug === "bmw";

const selectedModel =
  requestedModel &&
  (
    models.some((item) => item.model === requestedModel) ||
    (isBmw && BMW_MODEL_GROUPS.includes(requestedModel))
  )
    ? requestedModel
    : null;

const bmwModelGroups = isBmw
  ? BMW_MODEL_GROUPS.map((group) => ({
      model: group,
      vehicleCount: models
        .filter((item) => getBmwModelGroup(item.model) === group)
        .reduce(
          (total, item) => total + item.vehicleCount,
          0
        ),
    })).filter((item) => item.vehicleCount > 0)
  : [];

const { cards, hasNextPage, failed } = await getVehicleArchive(
  config.databaseMake,
  selectedModel,
  page
);

if (page > MAX_ARCHIVE_PAGES) {
  notFound();
}

if (!failed && page > 1 && cards.length === 0) {
  notFound();
}

const totalPages = Math.min(
  MAX_ARCHIVE_PAGES,
  page + (hasNextPage ? 1 : 0)
);

const paginationPages = getPaginationPages(
  page,
  Math.min(MAX_ARCHIVE_PAGES, page + (hasNextPage ? 1 : 0))
).filter((pageNumber) => pageNumber >= Math.max(1, page - 2));

  const categories = (isBmw ? bmwModelGroups : models)
    .filter((item) => item.vehicleCount >= 5);
  const pageButton = "rounded-xl border border-[#30343d] bg-[#1b1e25] px-4 py-2 text-sm text-[#f3f4f6] hover:border-[#f5b942]";

  return (
    <main className="min-h-screen bg-[#101216] text-[#f3f4f6]">
      <section className="border-b border-[#30343d] bg-[#1b1e25]">
        <div className="mx-auto max-w-[1288px] px-5 py-10 sm:px-6 sm:py-12">
          <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-[#a0a8b5]">
            <Link href="/" className="hover:text-[#f5b942]">Home</Link>
            <span>›</span>
            <Link href="/#browse-makes" className="hover:text-[#f5b942]">Browse Vehicles</Link>
            <span>›</span><span className="text-[#f3f4f6]">{config.displayName}</span>
          </div>
          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#f5b942]">Manufacturer archive</p>
          <h1 className="mb-3 text-3xl font-bold tracking-tight sm:text-4xl">{config.displayName} Auction History</h1>
          <p className="max-w-3xl text-sm leading-relaxed text-[#a0a8b5]">Browse archived {config.displayName} vehicles from Copart and IAAI. Research auction history by model, VIN, final bid, mileage, reported damage and available historical vehicle photos.</p>
        </div>
      </section>
      <div className="mx-auto max-w-[1288px] px-5 py-10 sm:px-6">
        <section className="mb-10">
          <h2 className="mb-2 text-2xl font-bold">Browse {config.displayName} Models</h2>
          <p className="mb-5 text-sm text-[#a0a8b5]">Explore dedicated model research pages and historical auction records.</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <Link href={`/vehicles/${normalizedMakeSlug}`} prefetch={false} className={`flex items-center justify-between rounded-xl border p-4 font-semibold ${!selectedModel ? "border-[#f5b942] bg-[#f5b942] text-[#101216]" : "border-[#30343d] bg-[#1b1e25] hover:border-[#f5b942]"}`}>
              All {config.displayName}<span>→</span>
            </Link>
            {categories.map((item) => (
              <Link key={item.model} href={`/vehicles/${normalizedMakeSlug}/${slugifyModel(item.model)}`} prefetch={false} className={`flex items-center justify-between gap-2 rounded-xl border p-4 font-semibold transition-colors ${selectedModel === item.model ? "border-[#f5b942] bg-[#f5b942] text-[#101216]" : "border-[#30343d] bg-[#1b1e25] hover:border-[#f5b942]"}`}>
                <span>{item.model}</span><span className={selectedModel === item.model ? "text-[#101216]" : "text-[#f5b942]"}>→</span>
              </Link>
            ))}
          </div>
        </section>
        <section className="mb-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="mb-2 text-2xl font-bold">{config.displayName}{selectedModel ? ` ${displayModel(selectedModel)}` : ""} Auction Records</h2>
              <p className="text-sm text-[#a0a8b5]">{failed ? "Archive data is temporarily unavailable." : `${cards.length} archived vehicles on this page`}</p>
            </div>
            <span className="text-sm text-[#a0a8b5]">Page {page}</span>
          </div>
          {failed || cards.length === 0 ? (
            <div className="rounded-xl border border-[#30343d] bg-[#1b1e25] p-7 text-[#a0a8b5]">{failed ? "Auction records are temporarily unavailable. Please try again shortly." : "No matching auction records are currently available."}</div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {cards.map(({ vehicle, lot }) => {
                const vehicleName = [vehicle.year, config.displayName, vehicle.model ? displayModel(vehicle.model) : null].filter(Boolean).join(" ");
                const lotUrl = lot ? `/lot/${lot.auction_source.toLowerCase()}/${lot.lot_number}` : null;
                const photo = (
                  <div className="relative aspect-[8/5] overflow-hidden bg-[#252830]">
                    {lot?.image_urls?.[0] ? <img src={lot.image_urls[0]} alt={`${vehicleName} auction vehicle`} loading="lazy" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-sm text-[#a0a8b5]">No photo available</div>}
                    {lot && <span className="absolute left-3 top-3 rounded-full bg-[#101216]/90 px-3 py-1 text-[11px] font-bold uppercase text-white">{lot.auction_source}</span>}
                  </div>
                );
                return (
                  <article key={vehicle.vin} className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-[#30343d] bg-[#1b1e25]">
                    {lotUrl ? <Link href={lotUrl} prefetch={false}>{photo}</Link> : photo}
                    <div className="flex flex-1 flex-col p-4">
                      <p className="mb-1 text-xs text-[#a0a8b5]">{lot ? formatDate(lot.auction_date) : "Auction unavailable"}</p>
                      <h3 className="text-lg font-bold leading-tight">{vehicleName || vehicle.vin}</h3>
                      {vehicle.trim && <p className="mt-1 text-xs text-[#a0a8b5]">{vehicle.trim}</p>}
                      <div className="mt-4 space-y-2 border-t border-[#30343d] pt-3 text-xs">
                        {lot && <>
                          <div className="flex justify-between gap-3"><span className="text-[#a0a8b5]">Lot</span><strong className="text-right">#{lot.lot_number}</strong></div>
                          <div className="flex justify-between gap-3"><span className="text-[#a0a8b5]">Mileage</span><strong className="text-right">{formatMileage(lot.mileage)}</strong></div>
                          <div className="flex justify-between gap-3"><span className="text-[#a0a8b5]">Damage</span><strong className="break-words text-right">{lot.primary_damage || "Not available"}</strong></div>
                        </>}
                        <p className="break-all text-[#a0a8b5]">VIN: <span className="font-mono text-[#f3f4f6]">{vehicle.vin}</span></p>
                      </div>
                      {lot && <div className="mb-4 mt-4"><p className="text-xs text-[#a0a8b5]">Final bid</p><p className="text-xl font-bold text-[#f5b942]">{formatPrice(lot.final_bid)}</p></div>}
                      {lotUrl && <Link href={lotUrl} prefetch={false} className="mt-auto rounded-xl border border-[#414650] px-3 py-3 text-center text-sm font-semibold hover:border-[#f5b942] hover:text-[#f5b942]">View Auction Details →</Link>}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          {totalPages > 1 && <nav aria-label={`${config.displayName} archive pagination`} className="mt-9 flex flex-wrap items-center justify-center gap-2">
            {page > 1 && <Link href={makeArchiveUrl(normalizedMakeSlug, page - 1, selectedModel)} prefetch={false} className={pageButton}>← Previous</Link>}
            {paginationPages.map((pageNumber) => <Link key={pageNumber} href={makeArchiveUrl(normalizedMakeSlug, pageNumber, selectedModel)} prefetch={false} aria-current={pageNumber === page ? "page" : undefined} className={pageNumber === page ? "rounded-xl bg-[#f5b942] px-4 py-2 text-sm font-bold text-[#101216]" : pageButton}>{pageNumber}</Link>)}
            {hasNextPage && page < MAX_ARCHIVE_PAGES && <Link href={makeArchiveUrl(normalizedMakeSlug, page + 1, selectedModel)} prefetch={false} className={pageButton}>Next →</Link>}
          </nav>}
        </section>
        <section className="rounded-xl border border-[#30343d] bg-[#1b1e25] p-6 sm:p-8">
          <h2 className="mb-3 text-xl font-bold">Research {config.displayName} Salvage Auction History</h2>
          <p className="mb-3 text-sm leading-relaxed text-[#a0a8b5]">AutoAuction archives historical vehicle auction records from Copart and IAAI. Available {config.displayName} records may include auction dates, final bids, mileage, reported damage, auction locations, VIN information and archived photos.</p>
          <p className="text-sm leading-relaxed text-[#a0a8b5]">Browse by model or open an individual auction lot page to review the available historical record for a vehicle.</p>
        </section>
      </div>
    </main>
  );
}
