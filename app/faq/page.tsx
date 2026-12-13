
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Vehicle Auction History FAQ",

  description:
    "Learn how to research Copart and IAAI vehicle auction history by VIN or lot number, including sale prices, mileage, damage information, auction photos and historical records.",

  alternates: {
    canonical: "/faq",
  },

  robots: {
    index: process.env.AUTOAUCTION_INDEXING_ENABLED === "true",
    follow: true,
  },

  openGraph: {
    title: "Vehicle Auction History FAQ",
    description:
      "Learn how to research Copart and IAAI vehicle auction history by VIN or lot number, including sale prices, mileage, damage information, auction photos and historical records.",
    url: "/faq",
    type: "website",
    siteName: "AutoAuction",
  },

  twitter: {
    card: "summary",
    title: "Vehicle Auction History FAQ",
    description:
      "Learn how to research Copart and IAAI vehicle auction history by VIN or lot number, including sale prices, mileage, damage information, auction photos and historical records.",
  },
};

const faqs = [
  {
    question: "What is AutoAuction?",
    answer:
  "AutoAuction is a vehicle auction research platform that allows you to browse upcoming Copart and IAAI auctions and research historical auction results. Currently, our inventory focuses on BMW vehicles. Available information may include current bids, Buy Now prices, confirmed sale prices, auction photos, mileage and reported damage.",
  },
  {
    question: "How can I search for a vehicle?",
    answer:
      "You can search using a VIN, auction lot number, manufacturer, model, year or trim. A VIN search opens the available vehicle auction history, while a lot number search helps you locate a specific auction record.",
  },
  {
  question: "Are current bids and Buy Now prices updated in real time?",
  answer:
    "Auction information is refreshed periodically throughout the day. Prices, availability and auction schedules may change between updates. Always verify the latest information directly with the auction company before making a purchasing decision.",
},
  {
    question: "What is a VIN?",
    answer:
      "A VIN, or Vehicle Identification Number, is a unique identifier assigned to a vehicle. Modern VINs contain 17 characters and can be used to connect auction records belonging to the same vehicle.",
  },
  {
    question: "What information can an auction record contain?",
    answer:
      "Depending on the available archived data, a record may contain the VIN, auction company, lot number, final bid, auction date, mileage, auction location, primary and secondary damage, vehicle specifications and auction photos.",
  },
  {
    question: "Why can the same VIN have multiple auction records?",
    answer:
      "A vehicle can appear at auction more than once. It may be relisted, sold again at a later date or appear in another auction event. When multiple records are available, AutoAuction can display the related auction history.",
  },
  {
    question: "What is an auction lot number?",
    answer:
      "A lot number identifies a particular auction listing. Unlike a VIN, which identifies the vehicle itself, a lot number relates to a specific auction record.",
  },
  {
    question: "What does primary damage mean?",
    answer:
      "Primary damage is the main damage classification recorded for an auction listing. Examples include front end, rear end, side, water or flood, mechanical damage and other classifications.",
  },
  {
    question: "Does the final bid represent the total vehicle cost?",
    answer:
      "Not necessarily. An archived final bid does not generally represent every cost associated with purchasing a vehicle or confirm that a sale was completed. Auction fees, taxes, transportation, repairs and other expenses may be additional.",
  },
  {
    question: "Are all vehicles in the archive salvage vehicles?",
    answer:
      "Not necessarily. Auction platforms can list vehicles with different title types, conditions and reasons for sale. Review the available auction record for information specific to that vehicle.",
  },
  {
    question: "Does an old auction record describe the vehicle's current condition?",
    answer:
      "No. An archived auction record reflects information associated with the vehicle at the time of that auction listing. The vehicle may have been repaired, damaged again, modified or changed ownership since then.",
  },
  {
    question: "Can auction photos help when buying a used vehicle?",
    answer:
      "Historical auction photos can provide useful context about how a vehicle appeared during a previous auction listing. They should be considered alongside a current inspection, title research and other available vehicle-history information.",
  },
  {
    question: "Why can't I find a VIN or lot number?",
    answer:
      "The vehicle or auction event may not currently exist in our published archive. AutoAuction does not contain every vehicle ever listed by Copart or IAAI. Coverage varies by manufacturer and available auction data.",
  },
];

export default function FAQPage() {
  return (
    <main className="min-h-screen bg-[#101216] text-[#f3f4f6]">

      {/* HERO */}

      <section className="border-b border-[#2d313a] bg-[#1b1e25]">
        <div className="mx-auto max-w-[1240px] px-6 py-10">

          <div className="mb-3 text-xs font-bold uppercase tracking-wider text-[#f5b942]">
            Help &amp; Vehicle Research
          </div>

          <h1 className="mb-3 text-3xl font-bold tracking-tight md:text-[40px]">
            Frequently Asked Questions
          </h1>

          <p className="max-w-[720px] text-sm leading-7 text-[#9ca3af]">
            Learn how vehicle auction history works and how to use
            archived Copart and IAAI records when researching a vehicle.
          </p>

        </div>
      </section>

      {/* FAQ LIST */}

      <section className="mx-auto max-w-[900px] px-6 py-10 md:py-12">

        <div className="mb-6">
          <h2 className="mb-2 text-2xl font-bold">
            Common Questions
          </h2>

          <p className="text-sm text-[#9ca3af]">
            Everything you need to know about researching auction records.
          </p>
        </div>

        <div className="flex flex-col gap-3">

          {faqs.map((faq) => (
            <details
              key={faq.question}
              className="group overflow-hidden rounded-xl border border-[#2d313a] bg-[#1b1e25] transition-colors hover:border-[#414650]"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-5 px-5 py-5 font-semibold leading-relaxed [&::-webkit-details-marker]:hidden">

                <span>{faq.question}</span>

                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#414650] text-xl leading-none text-[#f5b942] transition-transform group-open:rotate-45"
                >
                  +
                </span>

              </summary>

              <div className="px-5 pb-5">
                <p className="border-t border-[#2d313a] pt-4 text-sm leading-7 text-[#9ca3af]">
                  {faq.answer}
                </p>
              </div>

            </details>
          ))}

        </div>

        {/* SEARCH CTA */}

        <div className="mt-10 rounded-xl border border-[#2d313a] bg-[#1b1e25] p-7">

          <h2 className="mb-2 text-xl font-bold">
            Ready to research a vehicle?
          </h2>

          <p className="mb-5 text-sm leading-6 text-[#9ca3af]">
            Explore available auction records, historical vehicle photos,
            reported damage and final bid information.
          </p>

          <div className="flex flex-wrap gap-3">

            <Link
              href="/search"
              className="rounded-lg bg-[#f5b942] px-5 py-3 text-sm font-bold text-[#101216] transition-colors hover:bg-[#ffca60]"
            >
              Search Vehicles →
            </Link>

            <Link
              href="/auction-results"
              className="rounded-lg border border-[#414650] px-5 py-3 text-sm font-semibold text-[#f3f4f6] transition-colors hover:border-[#f5b942]"
            >
              Browse Auction Results
            </Link>

          </div>

        </div>

      </section>
    </main>
  );
}
