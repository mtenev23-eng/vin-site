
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
              Explore upcoming Copart and IAAI vehicle auctions,
              historical auction results, confirmed sale prices,
              auction photos and reported vehicle damage.
            </p>
          </div>

          {/* EXPLORE */}

          <div>
            <h3 className="mb-4 text-sm font-bold text-white">
              Explore
            </h3>

            <div className="flex flex-col gap-3">

              <Link href="/upcoming-auctions" className={linkStyle}>
                Upcoming Auctions
              </Link>

              <Link href="/auction-results" className={linkStyle}>
                Auction Archive
              </Link>

              <Link href="/search" className={linkStyle}>
                Search Vehicles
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
<a
  href="https://t.me/AutoAuctionBase"
  target="_blank"
  rel="noopener noreferrer"
  className={linkStyle}
>
  Contact Us
</a>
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
            &copy; {new Date().getFullYear()} AutoAuction.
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
