import Link from "next/link";

export default function SiteFooter() {
  const linkStyle =
    "text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]";

  return (
    <footer className="mt-auto border-t border-[var(--border)] bg-[#101216]">
      <div className="mx-auto max-w-[1440px] px-5 py-12 sm:px-8">

        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">

          {/* BRAND */}

          <div>
            <Link
              href="/"
              className="inline-flex items-center text-xl font-extrabold tracking-tight"
            >
              <span className="text-white">AUTO</span>
              <span className="text-[var(--accent)]">AUCTION</span>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[var(--text-secondary)]">
              Explore historical vehicle auction records, archived
              photos, final bids and reported damage from Copart
              and IAAI.
            </p>
          </div>

          {/* EXPLORE */}

          <div>
            <h3 className="mb-4 text-sm font-bold text-white">
              Explore
            </h3>

            <div className="flex flex-col gap-3">
              <Link href="/recent-auctions" className={linkStyle}>
                Auction Results
              </Link>

              <Link href="/vin" className={linkStyle}>
                Vehicle History
              </Link>

              <Link href="/#browse-makes" className={linkStyle}>
                Browse Vehicles
              </Link>
            </div>
          </div>

          {/* SUPPORT */}

          <div>
            <h3 className="mb-4 text-sm font-bold text-white">
              Support
            </h3>

            <div className="flex flex-col gap-3">
              <Link href="/faq" className={linkStyle}>
                Frequently Asked Questions
              </Link>

              <Link href="/request" className={linkStyle}>
                Correction or Removal Request
              </Link>

              <Link href="/removal-policy" className={linkStyle}>
                Removal Policy
              </Link>
            </div>
          </div>

        </div>

        {/* BOTTOM BAR */}

        <div className="mt-10 flex flex-col gap-4 border-t border-[var(--border)] pt-6 text-xs leading-relaxed text-[var(--text-secondary)] lg:flex-row lg:items-center lg:justify-between">

          <span>
            © {new Date().getFullYear()} AutoAuction.
            All rights reserved.
          </span>

          <span>
            AutoAuction is an independent platform and is not
            affiliated with Copart or IAAI.
          </span>

        </div>
      </div>
    </footer>
  );
}