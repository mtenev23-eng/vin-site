

import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { supabase } from "../../../../utils/supabase/client";
import { isPublishedMake } from "../../../../utils/publishedMakes";
import {
  displayModel,
  slugifyModel,
  normalizeModelName as sharedNormalizeModelName,
} from "../../../../utils/vehicle-models";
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
  location: string | null;
  primary_damage: string | null;
  image_urls: string[] | null;
};

type AuctionWithVehicle = AuctionLot & {
  vehicle: Vehicle | null;
};

const MIN_MODEL_VEHICLES = 5;
const MODEL_BATCH_SIZE = 1000;
const PAGE_SIZE = 24;
const MAX_ARCHIVE_PAGES = 300;
const SUPPORTED_MAKES: Record<
  string,
  {
    databaseMake: string;
    displayName: string;
  }
> = {
  toyota: { databaseMake: "TOYOTA", displayName: "Toyota" },
  ford: { databaseMake: "FORD", displayName: "Ford" },
  honda: { databaseMake: "HONDA", displayName: "Honda" },
  hyundai: { databaseMake: "HYUNDAI", displayName: "Hyundai" },
  bmw: { databaseMake: "BMW", displayName: "BMW" },
  chevrolet: {
    databaseMake: "CHEVROLET",
    displayName: "Chevrolet",
  },
  tesla: { databaseMake: "TESLA", displayName: "Tesla" },
  jeep: { databaseMake: "JEEP", displayName: "Jeep" },
  "mercedes-benz": {
    databaseMake: "MERCEDES-BENZ",
    displayName: "Mercedes-Benz",
  },
  nissan: { databaseMake: "NISSAN", displayName: "Nissan" },
  lexus: { databaseMake: "LEXUS", displayName: "Lexus" },
  kia: { databaseMake: "KIA", displayName: "Kia" },
 audi: { databaseMake: "AUDI", displayName: "Audi" },

porsche: {
  databaseMake: "PORSCHE",
  displayName: "Porsche",
},

dodge: { databaseMake: "DODGE", displayName: "Dodge" },
  volkswagen: {
    databaseMake: "VOLKSWAGEN",
    displayName: "Volkswagen",
  },
  mazda: { databaseMake: "MAZDA", displayName: "Mazda" },
  "land-rover": {
    databaseMake: "LAND ROVER",
    displayName: "Land Rover",
  },
  volvo: { databaseMake: "VOLVO", displayName: "Volvo" },
  mitsubishi: {
    databaseMake: "MITSUBISHI",
    displayName: "Mitsubishi",
  },
  buick: { databaseMake: "BUICK", displayName: "Buick" },
  chrysler: {
    databaseMake: "CHRYSLER",
    displayName: "Chrysler",
  },
};




const getModelsForMake = cache(async (databaseMake: string): Promise<string[]> => {
 const { data, error } = await supabase.rpc(
  "get_vehicle_model_counts" as any,
  { requested_make: databaseMake } as any
);

  if (error) {
    console.error("Model lookup error:", error);
    return [];
  }

  const rows = (data || []) as {
  model: string;
  vehicle_count: number;
}[];

return rows.flatMap((row) =>
  Array<string>(Number(row.vehicle_count)).fill(row.model)
);
});


const getModelConfig = cache(
  async (makeSlug: string, modelSlug: string) => {
    const normalizedMakeSlug = makeSlug.toLowerCase();
    const normalizedModelSlug = modelSlug.toLowerCase();

    const makeConfig = SUPPORTED_MAKES[normalizedMakeSlug];

    if (!makeConfig || !isPublishedMake(makeConfig.databaseMake)) {
  return null;
}
console.time("MODEL LOOKUP");
    const models = await getModelsForMake(makeConfig.databaseMake);
console.timeEnd("MODEL LOOKUP");
    if (normalizedMakeSlug === "bmw") {
      const bmwGroups: Record<string, { name: string; prefix: string }> = {
        "1-series": { name: "1 Series", prefix: "1" },
        "2-series": { name: "2 Series", prefix: "2" },
        "3-series": { name: "3 Series", prefix: "3" },
        "4-series": { name: "4 Series", prefix: "4" },
        "5-series": { name: "5 Series", prefix: "5" },
        "6-series": { name: "6 Series", prefix: "6" },
        "7-series": { name: "7 Series", prefix: "7" },
        "8-series": { name: "8 Series", prefix: "8" },
        "z-series": { name: "Z Series", prefix: "Z" },
        "x-series": { name: "X Series", prefix: "X" },
        m: { name: "M", prefix: "M" },
      };

      const group = bmwGroups[normalizedModelSlug];

      if (group) {
        const rawModels = [
          ...new Set(
            models.filter((model) =>
              displayModel(model)
                .toUpperCase()
                .startsWith(group.prefix.toUpperCase())
            )
          ),
        ];

        if (rawModels.length === 0) return null;

        const vehicleCount = models.filter((model) =>
          rawModels.includes(model)
        ).length;

        if (vehicleCount < MIN_MODEL_VEHICLES) return null;

        return {
          make: makeConfig.databaseMake,
          model: group.name,
          rawModels,
          makeName: makeConfig.displayName,
          modelName: group.name,
          vehicleCount,
        };
      }
    }

    const groupedModels = new Map<
  string,
  {
    vehicleCount: number;
    rawModels: Set<string>;
  }
>();

for (const model of models) {
  const normalizedModel = sharedNormalizeModelName(
  makeConfig.databaseMake,
  model
);

  const existingKey = Array.from(groupedModels.keys()).find(
    (key) =>
      key.toLowerCase() === normalizedModel.toLowerCase()
  );

  const groupKey = existingKey || normalizedModel;

  const existing = groupedModels.get(groupKey);

  if (existing) {
    existing.vehicleCount += 1;
    existing.rawModels.add(model);
  } else {
    groupedModels.set(groupKey, {
      vehicleCount: 1,
      rawModels: new Set([model]),
    });
  }
}

const matchingModel = Array.from(groupedModels.entries()).find(
  ([modelName, summary]) =>
    summary.vehicleCount >= MIN_MODEL_VEHICLES &&
    slugifyModel(modelName) === normalizedModelSlug
);

if (!matchingModel) {
  return null;
}

const [modelName, summary] = matchingModel;

return {
  make: makeConfig.databaseMake,
  model: modelName,
  rawModels: Array.from(summary.rawModels),
  makeName: makeConfig.displayName,
  modelName,
  vehicleCount: summary.vehicleCount,
};
  }
);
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

async function getPrecomputedModelAverageBid(
  makeSlug: string,
  modelSlug: string
): Promise<number | null> {
  const { data, error } = await supabase
    .from("model_average_bid_cache")
    .select("average_bid")
    .eq("make_slug", makeSlug.toLowerCase())
    .eq("model_slug", modelSlug.toLowerCase())
    .maybeSingle();

  if (error) {
    console.error("Precomputed model average bid error:", error);
    throw new Error("Failed to fetch precomputed model average bid");
  }

  return data?.average_bid != null
    ? Number(data.average_bid)
    : null;
}

;
const getCachedModelCounts = unstable_cache(
  async (make: string, rawModels: string[]) => {
    const { count: vehicleCount, error: vehicleError } =
      await supabase
        .from("vehicles")
        .select("vin", { count: "exact", head: true })
        .ilike("make", make)
        .in("model", rawModels);

    if (vehicleError) {
      throw new Error(
        `Model vehicle count failed: ${vehicleError.message}`
      );
    }

   const { data: auctionCount, error: auctionError } =
  await supabase.rpc(
    "get_model_auction_count" as any,
    {
      p_make: make,
      p_models: rawModels,
    } as any
  );

    if (auctionError) {
      throw new Error(
        `Model auction count failed: ${auctionError.message}`
      );
    }

    return {
      vehicleCount: vehicleCount ?? 0,
      auctionCount: auctionCount ?? 0,
    };
  },
  ["model-archive-counts"],
  {
    revalidate: 86400,
    tags: ["model-archive-counts"],
  }
);

async function getModelData(
  make: string,
  model: string,
  rawModels: string[],
  page: number
) {
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

 const { vehicleCount, auctionCount } =
  await getCachedModelCounts(make, rawModels);


const { data, error: lotError } = await supabase.rpc(
  "get_model_auction_page" as any,
  {
    p_make: make,
    p_models: rawModels,
    p_limit: PAGE_SIZE,
    p_offset: from,
  } as any
);


  if (lotError) {
    console.error("Model auction error:", lotError);

    return {
      auctions: [] as AuctionWithVehicle[],
      vehicleCount: vehicleCount || 0,
      auctionCount: 0,
    };
  }

  const auctions: AuctionWithVehicle[] = (
  (data || []) as {
    auction_id: number;
    auction_source: string;
    lot_number: string;
    vin: string;
    final_bid: number | null;
    auction_date: string | null;
    mileage: number | null;
    primary_damage: string | null;
    image_urls: string[] | null;
    year: number | null;
    make: string | null;
    model: string | null;
    trim: string | null;
  }[]
).map(
    (row) => ({
      id: row.auction_id,
      auction_source: row.auction_source,
      lot_number: row.lot_number,
      vin: row.vin,
      final_bid: row.final_bid,
      auction_date: row.auction_date,
      mileage: row.mileage,
      location: null,
      primary_damage: row.primary_damage,
      image_urls: row.image_urls,
      vehicle: {
        vin: row.vin,
        year: row.year,
        make: row.make,
        model: row.model,
        trim: row.trim,
      },
    })
  );

  return {
    auctions,
    vehicleCount: vehicleCount || 0,
    auctionCount: auctionCount || 0,
  };
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ make: string; model: string }>;
  searchParams: Promise<{
    page?: string;
  }>;
}) {
  const { make: makeSlug, model: modelSlug } = await params;

  const query = await searchParams;

  const page = Math.max(
    1,
    Number(query.page) || 1
  );

  const config = await getModelConfig(makeSlug, modelSlug);

  if (!config) {
    return {
      title: "Vehicle Model Not Found",
      robots: {
        index: false,
        follow: true,
      },
    };
  }

  const vehicleName = `${config.makeName} ${config.modelName}`;

  const canonical =
    `https://salvagevinhistory.com/vehicles/` +
    `${makeSlug.toLowerCase()}/${modelSlug.toLowerCase()}`;

  const title = `${vehicleName} Auction History & Prices`;

  const description =
    `Browse historical ${vehicleName} auction records from Copart and IAAI. ` +
    `Research final bids, mileage, damage, auction dates, VINs and archived vehicle photos.`;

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

export default async function VehicleModelPage({
  params,
  searchParams,
}: {
  params: Promise<{ make: string; model: string }>;
  searchParams: Promise<{
    page?: string;
  }>;
}) {
  const { make: makeSlug, model: modelSlug } = await params;
const query = await searchParams;
const page = Math.max(1, Number(query.page) || 1);
if (!Number.isInteger(page) || page > MAX_ARCHIVE_PAGES) {
  notFound();
}
  const config = await getModelConfig(makeSlug, modelSlug);

  if (!config) {
    notFound();
  }

  const { auctions, vehicleCount, auctionCount } = await getModelData(
  config.make,
  config.model,
  config.rawModels,
  page
);

  if (vehicleCount === 0) {
    notFound();
  }
  const totalPages = Math.max(
  1,
  Math.min(
    MAX_ARCHIVE_PAGES,
    Math.ceil(auctionCount / PAGE_SIZE)
  )
);

if (page > totalPages && auctionCount > 0) {
  notFound();
}

  const vehicleName = `${config.makeName} ${config.modelName}`;
if (
  (makeSlug.toLowerCase() === "bmw" &&
    modelSlug.toLowerCase() === "3-series") ||
  (makeSlug.toLowerCase() === "tesla" &&
    modelSlug.toLowerCase() === "model-y")
) {
  const cachedAverage = await getPrecomputedModelAverageBid(
    makeSlug,
    modelSlug
  );

  console.log("PRECOMPUTED AVERAGE TEST:", {
    makeSlug,
    modelSlug,
    cachedAverage,
  });
}
  let averageBid: number | null = null;

try {
  averageBid = await getPrecomputedModelAverageBid(
  makeSlug,
  modelSlug
);
} catch (error) {
  console.error("Model average bid unavailable:", error);
}
  
  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#101216",
        color: "#f3f4f6",
      }}
    >
      <section
        className="vehicle-model-hero"
        style={{
          background: "#1b1e25",
          borderBottom: "1px solid #2d313a",
        }}
      >
        <div
          style={{
            maxWidth: "1240px",
            margin: "0 auto",
            padding: "40px 24px",
          }}
        >
          <div
            style={{
              display: "flex",
              gap: "8px",
              flexWrap: "wrap",
              fontSize: "13px",
              color: "#9ca3af",
              marginBottom: "18px",
            }}
          >
            <Link href="/">Home</Link>
            <span>›</span>
            <Link href="/#browse-makes">Browse Vehicles</Link>
            <span>›</span>
            <Link href={`/vehicles/${makeSlug.toLowerCase()}`}>
              {config.makeName}
            </Link>
            <span>›</span>
            <span style={{ color: "#f3f4f6" }}>
              {config.modelName}
            </span>
          </div>

          <div
            style={{
              color: "#f5b942",
              fontSize: "12px",
              fontWeight: 700,
              letterSpacing: "1px",
              marginBottom: "10px",
            }}
          >
            MODEL AUCTION ARCHIVE
          </div>

          <h1
            className="vehicle-model-title"
            style={{
              fontSize: "40px",
              fontWeight: 750,
              lineHeight: 1.15,
              margin: "0 0 12px",
            }}
          >
            {vehicleName} Auction History & Prices
          </h1>

          <p
            style={{
              maxWidth: "760px",
              margin: 0,
              color: "#9ca3af",
              fontSize: "15px",
              lineHeight: 1.7,
            }}
          >
            Explore historical {vehicleName} auction records from
            Copart and IAAI. Compare final bids, mileage,
            reported damage and archived vehicle photos.
          </p>
        </div>
      </section>

      <div
        className="vehicle-model-content"
        style={{
          maxWidth: "1240px",
          margin: "0 auto",
          padding: "36px 24px 70px",
        }}
      >
        <section
          className="vehicle-model-stats"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: "16px",
            marginBottom: "36px",
          }}
        >
          {[
            {
              label: "Auction Records",
              value: auctionCount.toLocaleString(),
              accent: false,
            },
            {
              label: "Recent Average Bid",
              value:
                averageBid !== null
                  ? formatPrice(averageBid)
                  : "Unavailable",
              accent: true,
            },
            {
              label: "Unique Vehicles",
              value: vehicleCount.toLocaleString(),
              accent: false,
            },
          ].map((stat) => (
            <div
              key={stat.label}
              style={{
                background: "#1b1e25",
                border: "1px solid #2d313a",
                borderRadius: "12px",
                padding: "24px",
              }}
            >
              <div
                style={{
                  color: "#9ca3af",
                  fontSize: "12px",
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  marginBottom: "12px",
                }}
              >
                {stat.label}
              </div>

              <strong
                style={{
                  fontSize: "30px",
                  color: stat.accent ? "#f5b942" : "#f3f4f6",
                }}
              >
                {stat.value}
              </strong>
            </div>
          ))}
        </section>

        <section style={{ marginBottom: "48px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
              flexWrap: "wrap",
              gap: "12px",
              marginBottom: "22px",
            }}
          >
            <div>
              <h2
                style={{
                  fontSize: "24px",
                  fontWeight: 700,
                  margin: "0 0 6px",
                }}
              >
                {vehicleName} Auction Records
              </h2>

              <p
                style={{
                  color: "#9ca3af",
                  fontSize: "13px",
                  margin: 0,
                }}
              >
                {auctions.length} auction records on this page
              </p>
            </div>

            <span
              style={{
                color: "#9ca3af",
                fontSize: "13px",
              }}
            >
              Page {page}
            </span>
          </div>

          <div
            className="vehicle-model-grid"
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(260px, 1fr))",
              gap: "16px",
            }}
          >
            {auctions.map((lot) => {
              const vehicle = lot.vehicle;

              const displayVehicleName = [
                vehicle?.year,
                config.makeName,
                vehicle?.model
                  ? displayModel(vehicle.model)
                  : config.modelName,
              ]
                .filter(Boolean)
                .join(" ");

              const lotUrl =
                `/lot/${lot.auction_source.toLowerCase()}/` +
                `${lot.lot_number}`;

              return (
                <article
                  key={`${lot.auction_source}-${lot.lot_number}`}
                  className="vehicle-model-card"
                  style={{
                    background: "#1b1e25",
                    border: "1px solid #2d313a",
                    borderRadius: "12px",
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <Link
                    href={lotUrl}
                    prefetch={false}
                    style={{
                      display: "block",
                      textDecoration: "none",
                    }}
                  >
                    <div
                      style={{
                        position: "relative",
                        aspectRatio: "16 / 10",
                        background: "#252830",
                        overflow: "hidden",
                      }}
                    >
                      {lot.image_urls?.[0] ? (
                        <img
                          src={lot.image_urls[0]}
                          alt={`${displayVehicleName} auction vehicle`}
                          loading="lazy"
                          style={{
                            display: "block",
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            height: "100%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#9ca3af",
                            fontSize: "13px",
                          }}
                        >
                          No photo available
                        </div>
                      )}

                      <span
                        style={{
                          position: "absolute",
                          top: "10px",
                          left: "10px",
                          background: "rgba(16,18,22,0.9)",
                          color: "#ffffff",
                          padding: "5px 10px",
                          borderRadius: "20px",
                          fontSize: "11px",
                          fontWeight: 700,
                        }}
                      >
                        {lot.auction_source.toUpperCase()}
                      </span>
                    </div>
                  </Link>

                  <div
                    style={{
                      padding: "16px",
                      display: "flex",
                      flexDirection: "column",
                      flex: 1,
                    }}
                  >
                    <div
                      style={{
                        color: "#9ca3af",
                        fontSize: "12px",
                        marginBottom: "7px",
                      }}
                    >
                      {formatDate(lot.auction_date)}
                    </div>

                    <h3
                      style={{
                        fontSize: "17px",
                        fontWeight: 700,
                        margin: "0 0 4px",
                      }}
                    >
                      <Link
                        href={lotUrl}
                        prefetch={false}
                        style={{
                          color: "#f3f4f6",
                          textDecoration: "none",
                        }}
                      >
                        {displayVehicleName}
                      </Link>
                    </h3>

                    {vehicle?.trim && (
                      <div
                        style={{
                          fontSize: "12px",
                          color: "#9ca3af",
                          marginBottom: "6px",
                        }}
                      >
                        {vehicle.trim}
                      </div>
                    )}

                    <div
                      style={{
                        borderTop: "1px solid #2d313a",
                        marginTop: "12px",
                        paddingTop: "12px",
                        display: "grid",
                        gap: "8px",
                        fontSize: "12px",
                      }}
                    >
                      {[
                        ["Lot", `#${lot.lot_number}`],
                        ["Mileage", formatMileage(lot.mileage)],
                        ["Damage", lot.primary_damage || "Not available"],
                      ].map(([label, value]) => (
                        <div
                          key={label}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "flex-start",
                            gap: "10px",
                          }}
                        >
                          <span style={{ color: "#9ca3af" }}>
                            {label}
                          </span>

                          <strong
                            style={{
                              textAlign: "right",
                              color: "#f3f4f6",
                              fontWeight: 600,
                            }}
                          >
                            {value}
                          </strong>
                        </div>
                      ))}
                    </div>

                    <div
                      style={{
                        fontSize: "11px",
                        color: "#9ca3af",
                        marginTop: "10px",
                        overflowWrap: "anywhere",
                      }}
                    >
                      VIN:{" "}
                      <span
                        style={{
                          color: "#f3f4f6",
                          fontFamily: "monospace",
                        }}
                      >
                        {lot.vin}
                      </span>
                    </div>

                    <div
                      style={{
                        marginTop: "auto",
                        paddingTop: "18px",
                        paddingBottom: "16px",
                      }}
                    >
                      <div
                        style={{
                          color: "#9ca3af",
                          fontSize: "12px",
                        }}
                      >
                        Final bid
                      </div>

                      <strong
                        style={{
                          fontSize: "22px",
                          color: "#f5b942",
                        }}
                      >
                        {formatPrice(lot.final_bid)}
                      </strong>
                    </div>

                    <Link
                      href={lotUrl}
                      prefetch={false}
                      style={{
                        display: "block",
                        textAlign: "center",
                        padding: "11px 12px",
                        border: "1px solid #414650",
                        borderRadius: "14px",
                        color: "#f3f4f6",
                        fontSize: "13px",
                        fontWeight: 700,
                        textDecoration: "none",
                      }}
                    >
                      View Auction Details →
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          {auctions.length === 0 && (
            <div
              style={{
                padding: "40px 20px",
                textAlign: "center",
                color: "#9ca3af",
                background: "#1b1e25",
                borderRadius: "12px",
              }}
            >
              No auction records available on this page.
            </div>
          )}

          {totalPages > 1 && (
            <nav
              aria-label="Auction archive pagination"
              style={{
                marginTop: "36px",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                gap: "8px",
                flexWrap: "wrap",
              }}
            >
              {page > 1 && (
                <Link
                  href={`?page=${page - 1}`}
                  prefetch={false}
                  style={{
                    padding: "9px 14px",
                    border: "1px solid #2d313a",
                    borderRadius: "12px",
                    color: "#f3f4f6",
                    background: "#1b1e25",
                    fontSize: "13px",
                    textDecoration: "none",
                  }}
                >
                  ← Previous
                </Link>
              )}

              {Array.from(
                { length: totalPages },
                (_, index) => {
                  const pageNumber = index + 1;

                  const shouldShow =
                    pageNumber === 1 ||
                    pageNumber === totalPages ||
                    Math.abs(pageNumber - page) <= 2;

                  const showEllipsis =
                    (pageNumber === page - 3 && page > 4) ||
                    (pageNumber === page + 3 &&
                      page < totalPages - 3);

                  if (showEllipsis) {
                    return (
                      <span
                        key={`ellipsis-${pageNumber}`}
                        style={{ color: "#9ca3af" }}
                      >
                        …
                      </span>
                    );
                  }

                  if (!shouldShow) return null;

                  const active = pageNumber === page;

                  return (
                    <Link
                      key={pageNumber}
                      href={`?page=${pageNumber}`}
                      prefetch={false}
                      aria-current={active ? "page" : undefined}
                      style={{
                        minWidth: "38px",
                        padding: "9px 10px",
                        textAlign: "center",
                        border: `1px solid ${
                          active ? "#f5b942" : "#2d313a"
                        }`,
                        borderRadius: "12px",
                        background: active
                          ? "#f5b942"
                          : "#1b1e25",
                        color: active ? "#101216" : "#f3f4f6",
                        fontWeight: active ? 700 : 400,
                        fontSize: "13px",
                        textDecoration: "none",
                      }}
                    >
                      {pageNumber}
                    </Link>
                  );
                }
              )}

              {page < totalPages && (
                <Link
                  href={`?page=${page + 1}`}
                  prefetch={false}
                  style={{
                    padding: "9px 14px",
                    border: "1px solid #2d313a",
                    borderRadius: "12px",
                    color: "#f3f4f6",
                    background: "#1b1e25",
                    fontSize: "13px",
                    textDecoration: "none",
                  }}
                >
                  Next →
                </Link>
              )}
            </nav>
          )}
        </section>

        <section
          style={{
            background: "#1b1e25",
            border: "1px solid #2d313a",
            borderRadius: "12px",
            padding: "26px",
          }}
        >
          <h2
            style={{
              fontSize: "20px",
              fontWeight: 700,
              margin: "0 0 12px",
            }}
          >
            Research {vehicleName} Auction History
          </h2>

          <p
            style={{
              color: "#9ca3af",
              fontSize: "14px",
              lineHeight: 1.7,
              margin: "0 0 12px",
            }}
          >
            AutoAuction archives historical vehicle auction records
            from Copart and IAAI. Available records may include
            final bids, mileage, reported damage, auction dates,
            VIN information and archived vehicle photos.
          </p>

          <p
            style={{
              color: "#9ca3af",
              fontSize: "14px",
              lineHeight: 1.7,
              margin: "0 0 18px",
            }}
          >
            Historical auction records should not be treated as
            a current vehicle condition report or appraisal.
            Open an individual auction lot to review its
            available historical information.
          </p>

          <Link
            href={`/vehicles/${makeSlug.toLowerCase()}`}
            style={{
              color: "#f5b942",
              fontSize: "14px",
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            Browse all {config.makeName} auction records →
          </Link>
        </section>
      </div>
    </main>
  );
}
