import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { revalidatePath, revalidateTag } from "next/cache";
import {
  ADMIN_COOKIE_NAME,
  verifyAdminSession,
} from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/auth/supabase-admin";

export const runtime = "nodejs";

type RemovalRecord = {
  id: number;
  vin: string;
  auction_source: string;
  lot_number: string;
  payment_provider: string | null;
  payment_status: string;
  removal_status: string;
  created_at: string;
};

function paymentConfirmed(record: RemovalRecord): boolean {
  return record.payment_provider === "nowpayments"
    ? record.payment_status === "finished"
    : (record.payment_provider === null ||
        record.payment_provider === "stripe") &&
        record.payment_status === "paid";
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = (await cookies()).get(ADMIN_COOKIE_NAME)?.value;

  if (!verifyAdminSession(session)) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const origin = request.headers.get("origin");

  if (!origin || origin !== new URL(request.url).origin) {
    return NextResponse.json(
      { error: "Invalid origin" },
      { status: 403 }
    );
  }

  const { id } = await context.params;

  if (!/^[1-9]\d*$/.test(id)) {
    return NextResponse.json(
      { error: "Invalid request ID" },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();

  try {
    const { data: removal, error: lookupError } = await supabase
      .from("removal_requests")
      .select(
        "id, vin, auction_source, lot_number, payment_provider, payment_status, removal_status, created_at"
      )
      .eq("id", id)
      .single();

    if (lookupError || !removal) {
      return NextResponse.json(
        { error: "Removal request not found" },
        { status: 404 }
      );
    }

    if (!paymentConfirmed(removal)) {
      return NextResponse.json(
        { error: "Payment is not confirmed" },
        { status: 400 }
      );
    }

    if (removal.removal_status === "completed") {
      return NextResponse.json({
        success: true,
        alreadyCompleted: true,
      });
    }

    

    const vin = String(removal.vin).trim().toUpperCase();
    const auctionSource = String(removal.auction_source)
      .trim()
      .toUpperCase();
    const lotNumber = String(removal.lot_number).trim();

    if (
      !/^[A-HJ-NPR-Z0-9]{17}$/.test(vin) ||
      !["COPART", "IAAI"].includes(auctionSource) ||
      !/^[0-9]+$/.test(lotNumber)
    ) {
      return NextResponse.json(
        { error: "Invalid listing details" },
        { status: 400 }
      );
    }

    const lotPath =
      `/lot/${auctionSource.toLowerCase()}/${lotNumber}`;

    let recovery = false;

    if (removal.removal_status === "pending_review") {
      const { data: claimed, error: claimError } =
        await supabase.rpc("claim_removal_request", {
          p_request_id: Number(id),
        });

      if (claimError) throw claimError;

      if (claimed !== true) {
        return NextResponse.json(
          { error: "Request was already claimed" },
          { status: 409 }
        );
      }
    } else if (removal.removal_status === "processing") {
      const { data: claimed, error: claimError } =
        await supabase.rpc("claim_removal_recovery", {
          p_request_id: Number(id),
        });

      if (claimError) throw claimError;

      if (claimed !== true) {
        return NextResponse.json(
          { error: "Removal is still processing." },
          { status: 409 }
        );
      }

      recovery = true;
    } else {
      return NextResponse.json(
        { error: "Request is not eligible for approval" },
        { status: 409 }
      );
    }

    const { error: pathsError } = await supabase
      .from("removal_requests")
      .update({ affected_lot_paths: [lotPath] })
      .eq("id", id)
      .eq("removal_status", "processing");

    if (pathsError) throw pathsError;

    const { error: deleteError } = await supabase.rpc(
      "remove_auction_listing",
      {
        p_auction_source: auctionSource,
        p_lot_number: lotNumber,
        p_vin: vin,
        p_reason: `Approved paid listing removal request ${id}`,
      }
    );

    if (deleteError) throw deleteError;

    const [listingResult, suppressionResult] =
      await Promise.all([
        supabase
          .from("upcoming_auctions")
          .select("id", { count: "exact", head: true })
          .eq("auction_source", auctionSource)
          .eq("lot_number", lotNumber),

        supabase
          .from("suppressed_upcoming_lots")
          .select("lot_number", {
            count: "exact",
            head: true,
          })
          .eq("auction_source", auctionSource)
          .eq("lot_number", lotNumber)
          .eq("suppressed_vin", vin),
      ]);

    if (
      listingResult.error ||
      suppressionResult.error ||
      listingResult.count !== 0 ||
      suppressionResult.count !== 1
    ) {
      throw new Error("Listing removal verification failed");
    }

    revalidatePath(lotPath);
    revalidatePath("/");
    revalidatePath("/upcoming-auctions");
    revalidatePath("/auction-results");
    revalidatePath("/search");
    revalidatePath("/sitemap.xml");
    revalidatePath("/sitemap-lots/[page]", "page");
    revalidatePath("/admin/requests");

    revalidateTag("vin-similar-lots", { expire: 0 });
    revalidateTag("vin-recently-added", { expire: 0 });

    const { data: completed, error: completeError } =
      await supabase
        .from("removal_requests")
        .update({
          removal_status: "completed",
          completed_at: new Date().toISOString(),
          removal_error: null,
        })
        .eq("id", id)
        .eq("removal_status", "processing")
        .select("id")
        .single();

    if (completeError || !completed) {
      throw new Error("Failed to record removal completion");
    }

    return NextResponse.json({
      success: true,
      vin,
      auctionSource,
      lotNumber,
      recovered: recovery,
      invalidatedLots: 1,
    });
  } catch (error) {
    console.error("Removal approval failed:", error);

    await supabase
      .from("removal_requests")
      .update({
        removal_error:
          error instanceof Error ? error.message : "Unknown error",
      })
      .eq("id", id)
      .eq("removal_status", "processing");

    return NextResponse.json(
      {
        error:
          "Removal could not be completed. Review the request before retrying.",
      },
      { status: 500 }
    );
  }
}