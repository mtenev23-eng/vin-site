import { NextResponse } from "next/server";
import { validateRemovalListing } from "@/lib/validateRemovalListing";
const NOWPAYMENTS_API_URL =
  "https://api.nowpayments.io/v1/invoice";


export async function POST(request: Request) {
  try {
    const SITE_URL = process.env.AUTOAUCTION_SITE_URL;

if (!SITE_URL) {
  return NextResponse.json(
    { error: "Website URL is not configured." },
    { status: 503 }
  );
}
    const apiKey = process.env.NOWPAYMENTS_API_KEY;

    if (!apiKey) {
      console.error("NOWPAYMENTS_API_KEY is missing");

      return NextResponse.json(
        { error: "Crypto payments are not configured." },
        { status: 500 }
      );
    }

    const body = await request.json();

const listing = await validateRemovalListing(body);

if (!listing) {
  return NextResponse.json(
    { error: "Listing not found or no longer available for removal." },
    { status: 404 }
  );
}

const { vin, auctionSource, lotNumber } = listing;

    const orderId = `removal-${auctionSource}-${lotNumber}-${Date.now()}`;

    const response = await fetch(NOWPAYMENTS_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
      },
      body: JSON.stringify({
        price_amount: 39,
        price_currency: "usd",

        order_id: orderId,

        order_description:
          `Auction listing removal request - VIN ${vin} - ${auctionSource} lot ${lotNumber}`,

        ipn_callback_url:
          `${SITE_URL}/api/nowpayments/webhook`,

        success_url:
          `${SITE_URL}/removal-success?payment=crypto`,

        cancel_url:
          `${SITE_URL}/lot/${auctionSource.toLowerCase()}/${lotNumber}`,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error(
        "NOWPayments invoice creation failed:",
        data
      );

      return NextResponse.json(
        {
          error: "Could not create crypto payment.",
        },
        { status: 500 }
      );
    }

    if (!data.invoice_url) {
      console.error(
        "NOWPayments did not return invoice_url:",
        data
      );

      return NextResponse.json(
        {
          error: "Crypto checkout URL was not returned.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      url: data.invoice_url,
    });
  } catch (error) {
    console.error(
      "NOWPayments checkout error:",
      error
    );

    return NextResponse.json(
      {
        error: "Could not start crypto payment.",
      },
      { status: 500 }
    );
  }
}