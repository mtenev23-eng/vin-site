import { createClient } from "@supabase/supabase-js";
import type { ImportPricing } from "./importCalculator";
import type { AuctionFeeRules } from "./importAuctionFees";

type Vehicle = {
  auction_source: string;
  auction_location: string | null;
  title_document: string | null;
  make: string;
  normalized_model: string | null;
  fuel_type: string | null;
};

export async function getImportPricing(vehicle: Vehicle) {
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    }
  );

  const region = vehicle.auction_location
    ?.match(/\(([A-Z]{2})\)\s*$/i)?.[1]
    ?.toUpperCase() ?? "";

  const canadianRegions = [
    "AB", "BC", "MB", "NB", "NL", "NS", "NT",
    "NU", "ON", "PE", "QC", "SK", "YT"
  ];

  const isCanada =
    canadianRegions.includes(region) ||
    /\bCanada\b/i.test(vehicle.auction_location ?? "");

  const country = isCanada ? "CA" : "US";

  const title = vehicle.title_document
    ?.trim().toUpperCase() ?? "";

  const { data: titleClass, error: titleError } = await admin
    .from("import_title_classifications")
    .select("classification")
    .eq("auction_source", vehicle.auction_source)
    .eq("title_document", title)
    .maybeSingle();

  if (titleError) throw titleError;

  const schedule = vehicle.auction_source === "IAAI"
    ? "iaai_standard_us"
    : titleClass?.classification === "clean"
      ? "copart_clean_us"
      : "copart_salvage_us";

  const [inland, category, fees, settings, exchange] =
    await Promise.all([
      admin.from("import_inland_rates")
        .select("*")
        .eq("country_code", country)
        .eq("region_code", region)
        .maybeSingle(),

      admin.from("import_vehicle_categories")
        .select("vehicle_category")
        .eq("make", vehicle.make)
        .eq("normalized_model", vehicle.normalized_model ?? "")
        .maybeSingle(),

      admin.from("import_auction_fee_schedules")
        .select("fee_rules")
        .eq("schedule_code", schedule)
        .maybeSingle(),

      admin.from("import_pricing_settings")
        .select("setting_key, setting_value"),

      admin.from("import_exchange_rates")
        .select("currency, units_per_eur, rate_date")
        .in("currency", ["USD", "CAD"])
    ]);

  for (const result of [inland, category, fees, settings, exchange]) {
    if (result.error) throw result.error;
  }

  if (!fees.data || !settings.data || !exchange.data) {
    throw new Error("Missing core import pricing configuration");
  }

  const vehicleCategory =
    category.data?.vehicle_category ?? "normal";

  const ocean = await admin.from("import_ocean_rates")
    .select("price_usd")
    .eq("vehicle_category", vehicleCategory)
    .maybeSingle();

  if (ocean.error) throw ocean.error;

  const values = new Map(
    settings.data.map(row => [
      row.setting_key,
      Number(row.setting_value)
    ])
  );

  function setting(key: string): number {
    const value = values.get(key);
    if (value == null || !Number.isFinite(value)) {
      throw new Error(`Missing pricing setting: ${key}`);
    }
    return value;
  }

  const usd = exchange.data.find(row => row.currency === "USD");
  const cad = exchange.data.find(row => row.currency === "CAD");

  if (!usd) {
    throw new Error("Missing USD exchange rate");
  }

  const inlandUsd =
    inland.data && !inland.data.requires_quote
      ? Number(inland.data.price_usd)
      : isCanada ? 2000 : 2400;

  const pricing: ImportPricing = {
    auctionRules: fees.data.fee_rules as AuctionFeeRules,
    inlandUsd,
    oceanUsd: Number(ocean.data?.price_usd ?? 1250),
    evSurchargeUsd: setting("ev_surcharge"),
    historyRemovalFeeUsd: setting("history_removal_fee"),
    historyRemovalThresholdUsd: setting("history_removal_threshold"),
        customsRate: setting("customs_estimated_rate"),
    customsThresholdUsd: setting("customs_threshold_usd"),
    customsAddonUsd: setting("customs_addon_usd"),
    customsPercentRate: setting("customs_rate"),
    customsFixedUsd: setting("customs_fixed_usd"),
    customsAgencyEur: setting("customs_agency_fee"),
    commissionEur: setting("service_commission"),
    usdPerEur: Number(usd.units_per_eur)
  };

  return {
    pricing,
    vehicleCategory,
    rateDate: usd.rate_date,
    isElectric: vehicle.fuel_type?.trim().toLowerCase() === "electric",
    isCanada,
    cadPerEur: cad ? Number(cad.units_per_eur) : null,
    usesFallback:
      isCanada ||
      !inland.data ||
      !!inland.data.requires_quote ||
      !category.data ||
      !ocean.data ||
      (
        vehicle.auction_source === "COPART" &&
        !["clean", "salvage"].includes(
          titleClass?.classification ?? ""
        )
      ),
    titleRequiresReview:
      !titleClass || titleClass.classification === "manual"
  };
}
