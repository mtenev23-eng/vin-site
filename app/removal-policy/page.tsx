
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Removal Policy",

  description:
    "Learn how to request removal of archived vehicle auction listings and photos from AutoAuction, including eligibility, processing and refund information.",

  alternates: {
    canonical: "/removal-policy",
  },

  robots: {
    index: process.env.AUTOAUCTION_INDEXING_ENABLED === "true",
    follow: true,
  },

  openGraph: {
    title: "Removal Policy",
    description:
      "Learn how to request removal of archived vehicle auction listings and photos from AutoAuction, including eligibility, processing and refund information.",
    url: "/removal-policy",
    type: "website",
    siteName: "AutoAuction",
  },

  twitter: {
    card: "summary",
    title: "Removal Policy",
    description:
      "Learn how to request removal of archived vehicle auction listings and photos from AutoAuction, including eligibility, processing and refund information.",
  },
};

const sectionClass =
  "border-b border-[var(--border)] pb-8";

const headingClass =
  "mb-4 text-xl font-bold text-[var(--text-primary)]";

const paragraphClass =
  "mb-3 text-sm leading-7 text-[var(--text-secondary)]";

const listClass =
  "mt-4 list-disc space-y-2 pl-5 text-sm leading-7 text-[var(--text-secondary)] marker:text-[var(--accent)]";

export default function RemovalPolicyPage() {
  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--text-primary)]">

      {/* HERO */}

      <section className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-[1240px] px-6 py-10">

          <div className="mb-3 text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
            Policies &amp; Support
          </div>

          <h1 className="mb-3 text-3xl font-bold tracking-tight md:text-[40px]">
            Removal Policy
          </h1>

          <p className="mb-4 max-w-[720px] text-sm leading-7 text-[var(--text-secondary)]">
            Information about requesting the removal of archived
            vehicle auction records and photos from AutoAuction.
          </p>

          <p className="text-xs text-[var(--text-secondary)]">
            Last updated: December 13, 2026
          </p>

        </div>
      </section>

      {/* POLICY CONTENT */}

      <div className="mx-auto max-w-[900px] space-y-8 px-6 py-10 md:py-12">

        {/* LISTING REMOVAL */}

        <section className={sectionClass}>
          <h2 className={headingClass}>
            Listing Removal Requests
          </h2>

          <p className={paragraphClass}>
            AutoAuction maintains an archive of historical vehicle
            auction information. Vehicle owners or authorized
            representatives may submit a request to remove a
            vehicle&apos;s auction listing and archived photos
            from AutoAuction.
          </p>
        </section>

        {/* PROCESSING FEE */}

        <section className={sectionClass}>
          <h2 className={headingClass}>
            Removal Request Fee
          </h2>

          <div className="rounded-xl border border-[var(--border-hover)] bg-[var(--surface)] p-6">

            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Removal processing fee
            </div>

            <div className="mb-4 text-4xl font-bold text-[var(--accent)]">
              $39
            </div>

            <p className="text-sm leading-7 text-[var(--text-secondary)]">
              The fee covers the review and processing of a paid
              removal request. Payment does not automatically
              guarantee removal. Each request is reviewed before
              action is taken.
            </p>

          </div>
        </section>

        {/* ELIGIBILITY */}

        <section className={sectionClass}>
          <h2 className={headingClass}>
            Eligibility and Verification
          </h2>

          <p className={paragraphClass}>
            We may request reasonable information to verify that
            the person submitting the request is the vehicle owner
            or is authorized to act on behalf of the vehicle owner.
          </p>

          <ul className={listClass}>
            <li>
              Vehicle owners may submit a removal request.
            </li>

            <li>
              Authorized representatives may submit a request
              on behalf of the vehicle owner.
            </li>

            <li>
              Additional information may be requested for
              verification.
            </li>

            <li>
              Inaccurate, incomplete, fraudulent, or unverifiable
              requests may be declined.
            </li>
          </ul>
        </section>

        {/* REMOVAL COVERAGE */}

        <section className={sectionClass}>
          <h2 className={headingClass}>
            What Removal Covers
          </h2>

          <p className={paragraphClass}>
            An approved paid removal applies exclusively to the
auction listing identified by the auction company and
lot number submitted with the request, including its
associated auction history and images.

The removed listing will not be republished.
          </p>

          <p className={paragraphClass}>
            Removal from AutoAuction does not remove information
            from independent third-party sources.
          </p>

          <ul className={listClass}>
            <li>Auction company websites</li>
            <li>Search engine caches or search results</li>
            <li>Other vehicle-history websites</li>
            <li>Public records</li>
            <li>
              Other independent archives or third-party sources
            </li>
          </ul>
        </section>

        {/* REFUNDS */}

        <section className={sectionClass}>
          <h2 className={headingClass}>
            Refunds
          </h2>

          <p className={paragraphClass}>
            If we determine that we cannot process an eligible
            removal request, we may issue a refund of the
            removal fee.
          </p>

          <p className={paragraphClass}>
            A refund generally will not be issued after an
            eligible removal request has been processed and
            the applicable listing has been removed from
            AutoAuction.
          </p>
        </section>

        {/* PROCESSING */}

        <section className={sectionClass}>
          <h2 className={headingClass}>
            Processing
          </h2>

          <p className={paragraphClass}>
            Removal requests are reviewed manually. Processing
            times may vary depending on the information provided
            and whether additional verification is required.
          </p>
        </section>

        {/* SUPPORT */}

        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">

          <h2 className={headingClass}>
            Questions About a Removal?
          </h2>

          <p className="mb-5 text-sm leading-7 text-[var(--text-secondary)]">
            For removal questions, data corrections or privacy-related
requests, contact us through Telegram.
          </p>

          <div className="flex flex-wrap gap-3">
<a
  href="https://t.me/AutoAuctionBase"
  target="_blank"
  rel="noopener noreferrer"
  className="rounded-lg border border-[var(--border-hover)] px-5 py-3 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
>
  Contact Us on Telegram
</a>
            <Link
              href="/search"
              className="rounded-lg bg-[var(--accent)] px-5 py-3 text-sm font-bold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              Find Your Vehicle →
            </Link>

            <Link
              href="/faq"
              className="rounded-lg border border-[var(--border-hover)] px-5 py-3 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
            >
              View FAQ
            </Link>

          </div>
        </section>

        {/* RETURN */}

        <div className="pt-2">
          <Link
            href="/"
            className="text-sm font-semibold text-[var(--accent)] hover:underline"
          >
            ← Return to AutoAuction
          </Link>
        </div>

      </div>
    </main>
  );
}
