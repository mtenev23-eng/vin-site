import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
import { sendRemovalNotification } from "@/lib/sendRemovalNotification";


export async function POST(request: Request) {
  try {
    const stripeKey = process.env.STRIPE_SECRET_KEY;
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SECRET_KEY;

    if (
      !stripeKey ||
      !webhookSecret ||
      !supabaseUrl ||
      !supabaseKey
    ) {
      console.error("Stripe webhook configuration missing.");

      return NextResponse.json(
        { error: "Payment service is not configured." },
        { status: 503 }
      );
    }

    const stripe = new Stripe(stripeKey);
    const supabase = createClient(supabaseUrl, supabaseKey);

    const body = await request.text();

    const signature =
      request.headers.get("stripe-signature");

    if (!signature) {
      return NextResponse.json(
        { error: "Missing Stripe signature." },
        { status: 400 }
      );
    }

   const event = stripe.webhooks.constructEvent(
  body,
  signature,
  webhookSecret
);

    if (event.type === "checkout.session.completed") {
      const session =
        event.data.object as Stripe.Checkout.Session;
if (
  session.payment_status !== "paid" ||
  session.mode !== "payment" ||
  session.amount_total !== 3900 ||
  session.currency?.toLowerCase() !== "usd" ||
  session.metadata?.service !== "listing_removal" ||
session.metadata?.platform !== "autoauction"
) {
  return NextResponse.json({
    received: true,
    ignored: true,
  });
}
      const vin = session.metadata?.vin;
      const auctionSource =
        session.metadata?.auctionSource;
      const lotNumber =
        session.metadata?.lotNumber;

      if (!vin || !auctionSource || !lotNumber) {
        throw new Error(
          "Stripe session is missing listing metadata."
        );
      }

     const { data: inserted, error } = await supabase
  .from("removal_requests")
        .upsert(
          {
            vin,
            auction_source: auctionSource,
            lot_number: lotNumber,
            customer_email:
              session.customer_details?.email ?? null,
            stripe_session_id: session.id,
            stripe_payment_intent_id:
              typeof session.payment_intent === "string"
                ? session.payment_intent
                : null,
            amount_paid: session.amount_total,
            currency: session.currency,
            payment_status:
              session.payment_status,
            removal_status: "pending_review",
          },
          {
           onConflict: "stripe_session_id",
ignoreDuplicates: true,
          }
        )
        .select("id")
        .maybeSingle();

      if (error) {
  throw error;
}
if (!inserted) {
  return NextResponse.json({
    received: true,
    duplicate: true,
  });
}
console.log(
  `Removal request saved: ${vin} / ${auctionSource} / ${lotNumber}`
);

await sendRemovalNotification({
  vin,
  auctionSource,
  lotNumber,
  paymentMethod: "Stripe",
  amount: session.amount_total
    ? `$${(session.amount_total / 100).toFixed(2)}`
    : "$39.00",
  paymentId:
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.id,
});
    }

    return NextResponse.json({
      received: true,
    });
  } catch (error) {
    console.error(
      "Stripe webhook error:",
      error
    );

    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 400 }
    );
  }
}