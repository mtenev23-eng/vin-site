import { AUCTION_MAKES } from "../utils/auctionMakes";

import { getSupabaseAdmin } from "@/lib/auth/supabase-admin";

export async function validateRemovalListing(
  body: unknown
) {
  if (!body || typeof body !== "object") {
    return null;
  }

  const input = body as Record<string, unknown>;

  const vin =
    typeof input.vin === "string"
      ? input.vin.trim().toUpperCase()
      : "";

  const auctionSource =
    typeof input.auctionSource === "string"
      ? input.auctionSource.trim().toUpperCase()
      : "";

  const lotNumber =
    typeof input.lotNumber === "string"
      ? input.lotNumber.trim()
      : "";

  if (
    !/^[A-HJ-NPR-Z0-9]{17}$/.test(vin) ||
    !["COPART", "IAAI"].includes(auctionSource) ||
    !/^\d{1,20}$/.test(lotNumber)
  ) {
    return null;
  }

  const supabase = getSupabaseAdmin();

  const { data: suppressed, error: suppressionError } =
    await supabase
      .from("suppressed_vins")
      .select("vin")
      .eq("vin", vin)
      .maybeSingle();

  if (suppressionError) throw suppressionError;

  if (suppressed) return null;

  const { data: listing, error: listingError } =
    await supabase
      .from("upcoming_auctions")
      .select("vin, auction_source, lot_number")
      .eq("vin", vin)
      .eq("auction_source", auctionSource)
      .eq("lot_number", lotNumber)
      .in("make", [...AUCTION_MAKES])
      .maybeSingle();

  if (listingError) throw listingError;

  if (!listing) return null;

  return {
    vin,
    auctionSource,
    lotNumber,
  };
}
