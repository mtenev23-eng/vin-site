import Link from "next/link";
import Stripe from "stripe";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Removal Request",
  description:
    "Removal request payment confirmation for MG CARS.",

  robots: {
    index: false,
    follow: false,
  },

  alternates: {
    canonical: "/removal-success",
  },

  openGraph: {
    title: "Removal Request",
    description:
      "Removal request payment confirmation for MG CARS.",
    url: "/removal-success",
    type: "website",
    siteName: "MG CARS",
  },

  twitter: {
    card: "summary",
    title: "Removal Request",
    description:
      "Removal request payment confirmation for MG CARS.",
  },
};



type Props = {
  searchParams: Promise<{
   session_id?: string;
payment?: string;
  }>;
};

export default async function RemovalSuccessPage({
  searchParams,
}: Props) {
 const { session_id, payment } = await searchParams;

  let paymentVerified = false;

const stripeKey = process.env.STRIPE_SECRET_KEY;

if (session_id && stripeKey) {
  try {
    const stripe = new Stripe(stripeKey);

    const session =
        await stripe.checkout.sessions.retrieve(
          session_id
        );

      paymentVerified =
        session.payment_status === "paid" &&
        session.amount_total === 3900 &&
        session.currency === "usd" &&
      session.metadata?.service === "listing_removal" &&
session.metadata?.platform === "autoauction" &&
session.mode === "payment";
    } catch (error) {
      console.error(
        "Could not verify Stripe session:",
        error
      );
    }
  }

  if (!paymentVerified) {
    return (
      <main
        style={{
          maxWidth: "760px",
          margin: "0 auto",
          padding: "100px 24px",
          textAlign: "center",
        }}
      >
        <h1
          style={{
            fontSize: "36px",
            marginBottom: "16px",
          }}
        >
         {payment === "crypto"
  ? "Payment confirmation pending"
  : "Payment not verified"}
        </h1>

        <p
          style={{
            fontSize: "17px",
            lineHeight: "1.6",
            color: "var(--text-secondary)",
            marginBottom: "36px",
          }}
        >
       {payment === "crypto"
  ? "Cryptocurrency payments require network confirmation. Once your payment has been confirmed, your removal request will be reviewed."
  : "We could not verify a completed payment for this removal request."}
        </p>

        <Link
          href="/"
          style={{
            display: "inline-block",
            background: "var(--accent)",
            color: "var(--accent-foreground)",
            padding: "14px 24px",
            borderRadius: "6px",
            textDecoration: "none",
            fontWeight: 700,
          }}
        >
          RETURN TO MG CARS
        </Link>
      </main>
    );
  }

  return (
    <main
      style={{
        maxWidth: "760px",
        margin: "0 auto",
        padding: "100px 24px",
        textAlign: "center",
      }}
    >
      <div
        style={{
          fontSize: "52px",
          marginBottom: "20px",
        }}
      >
        ✓
      </div>

      <h1
        style={{
          fontSize: "36px",
          marginBottom: "16px",
        }}
      >
        Payment received
      </h1>

      <p
        style={{
          fontSize: "18px",
          lineHeight: "1.6",
          color: "var(--text-secondary)",
          marginBottom: "12px",
        }}
      >
        Your auction listing removal request has
        been submitted successfully.
      </p>

      <p
        style={{
          fontSize: "16px",
          lineHeight: "1.6",
          color: "var(--text-secondary)",
          marginBottom: "36px",
        }}
      >
        We will review the request and process
        eligible removals. Payment does not
        guarantee removal if the request does not
        meet our removal requirements.
      </p>

      <Link
        href="/"
        style={{
          display: "inline-block",
          background: "var(--accent)",
          color: "var(--accent-foreground)",
          padding: "14px 24px",
          borderRadius: "6px",
          textDecoration: "none",
          fontWeight: 700,
        }}
      >
        RETURN TO MG CARS
      </Link>
    </main>
  );
}