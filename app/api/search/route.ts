import { NextResponse } from "next/server";
import { supabase } from "../../../utils/supabase/client";
import { PUBLISHED_MAKES } from "../../../utils/publishedMakes";
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const rawQuery = searchParams.get("q")?.trim();

  if (!rawQuery) {
    return NextResponse.json(
      { error: "Enter a VIN, lot number, make or model." },
      { status: 400 }
    );
  }

  const query = rawQuery.toUpperCase();
const publishedMakeFilter = PUBLISHED_MAKES
  .map((make) => `make.ilike.${make}`)
  .join(",");
  // ========================================
  // VIN SEARCH
  // ========================================

  if (/^[A-HJ-NPR-Z0-9]{17}$/.test(query)) {
    const { data, error } = await supabase
      .from("auction_lots")
     .select("auction_source, lot_number, vehicle:vehicles!inner(make)")
.or(publishedMakeFilter, { referencedTable: "vehicle" })
      .eq("vin", query)
      .order("auction_date", { ascending: false, nullsFirst: false })
      .order("id", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error("VIN search error:", error);

      return NextResponse.json(
        { error: "Search failed." },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        {
          found: false,
          type: "vin",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      found: true,
      type: "vin",
      url: `/lot/${data.auction_source.toLowerCase()}/${data.lot_number}`,
    });
  }

  // ========================================
  // LOT SEARCH
  // ========================================

  if (/^\d+$/.test(query)) {
    const { data, error } = await supabase
      .from("auction_lots")
      .select("auction_source, lot_number, vehicle:vehicles!inner(make)")
.or(publishedMakeFilter, { referencedTable: "vehicle" })
      .eq("lot_number", query);

    if (error) {
      console.error("Lot search error:", error);

      return NextResponse.json(
        { error: "Search failed." },
        { status: 500 }
      );
    }

    if (!data || data.length === 0) {
      return NextResponse.json(
        {
          found: false,
          type: "lot",
        },
        { status: 404 }
      );
    }

    if (data.length === 1) {
      const lot = data[0];

      return NextResponse.json({
        found: true,
        type: "lot",
        url: `/lot/${lot.auction_source.toLowerCase()}/${lot.lot_number}`,
      });
    }

    return NextResponse.json({
      found: true,
      type: "multiple_lots",
      results: data.map((lot) => ({
        auction_source: lot.auction_source,
        lot_number: lot.lot_number,
        url: `/lot/${lot.auction_source.toLowerCase()}/${lot.lot_number}`,
      })),
    });
  }

  // ========================================
  // VEHICLE MAKE / MODEL SEARCH
  // ========================================

  return NextResponse.json({
    found: true,
    type: "vehicle_search",
    url: `/vin?q=${encodeURIComponent(rawQuery)}`,
  });
}