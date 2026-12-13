import { NextResponse } from "next/server";
import Stripe from "stripe";
import { validateRemovalListing } from "@/lib/validateRemovalListing";


export async function POST(request: Request) {
  try {
    const stripeKey = process.env.STRIPE_SECRET_KEY;

    if (!stripeKey) {
      return NextResponse.json(
        { error: "Payment service is not configured." },
        { status: 503 }
      );
    }

    const stripe = new Stripe(stripeKey);

    const body = await request.json();

const listing = await validateRemovalListing(body);

if (!listing) {
  return NextResponse.json(
    { error: "Listing not found or no longer available for removal." },
    { status: 404 }
  );
}

const { vin, auctionSource, lotNumber } = listing;

    const origin = process.env.AUTOAUCTION_SITE_URL;

if (!origin) {
  return NextResponse.json(
    { error: "Website URL is not configured." },
    { status: 503 }
  );
}

    const session =
      await stripe.checkout.sessions.create({
        mode: "payment",
payment_method_types: ["card"],

        line_items: [
          {
            price_data: {
              currency: "usd",

              product_data: {
                name: "Auction Listing Removal",
                description: `${auctionSource} lot #${lotNumber} — VIN ${vin}`,
              },

              unit_amount: 3900,
            },

            quantity: 1,
          },
        ],

        metadata: {
  vin,
  auctionSource,
  lotNumber,
  service: "listing_removal",
  platform: "autoauction",
},

        success_url:
          `${origin}/removal-success?session_id={CHECKOUT_SESSION_ID}`,

        cancel_url:
          `${origin}/lot/${auctionSource.toLowerCase()}/${lotNumber}`,
      });

    return NextResponse.json({
      url: session.url,
    });
  } catch (error) {
    console.error(
      "Stripe checkout error:",
      error
    );

    return NextResponse.json(
      { error: "Could not create checkout session." },
      { status: 500 }
    );
  }
}