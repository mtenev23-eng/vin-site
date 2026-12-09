import { NextResponse } from "next/server";
import { supabase } from "../../../utils/supabase/client";
import { PUBLISHED_MAKES } from "../../../utils/publishedMakes";

export async function GET() {
  const { data: lots, error } = await supabase
    .from("auction_lots")
    .select(`
      auction_source,
      lot_number,
      vin,
      final_bid,
      auction_date,
      mileage,
      primary_damage,
      image_urls,
      vehicle:vehicles!inner (
        vin,
        year,
        make,
        model
      )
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
    .limit(12);

  if (error) {
    console.error("Recent auctions error:", error);

    return NextResponse.json(
      { error: "Could not load recent auctions." },
      { status: 500 }
    );
  }

  return NextResponse.json(lots || []);
}