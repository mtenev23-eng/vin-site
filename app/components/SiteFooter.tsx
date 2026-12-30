
import Link from "next/link";

export default function SiteFooter() {
  const linkStyle =
    "text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]";

  return (
    <footer className="site-footer mt-auto border-t border-[var(--border)]">
      <div className="mx-auto max-w-[1440px] px-5 py-12 sm:px-8">

        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">

          {/* BRAND */}

          <div>
            <Link
              href="/"
              className="inline-flex items-center text-xl font-extrabold tracking-tight"
            >
              <img
  src="/branding/mg-cars-logo-transparent.png"
  alt="MG CARS 2025"
  width={610}
  height={320}
  className="w-[180px] h-auto"
/>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[var(--text-secondary)]">
              Vehicle sourcing, auction research, purchasing, transportation and import services from the USA to Bulgaria.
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
<Link href="/guides" className={linkStyle}>
  Research &amp; Guides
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
             

              <Link href="/removal-policy" className={linkStyle}>
                Removal Policy
              </Link>

            </div>
          </div>

        </div>

        {/* BOTTOM BAR */}

        <div className="mt-10 flex flex-col gap-4 border-t border-[var(--border)] pt-6 text-xs leading-relaxed text-[var(--text-secondary)] lg:flex-row lg:items-center lg:justify-between">

          <span>
            &copy; {new Date().getFullYear()} MG CARS.
            All rights reserved.
          </span>

          <span>
            MG CARS is an independent vehicle import business and is not
            affiliated with Copart or IAAI.
          </span>

        </div>
      </div>
    </footer>
  );
}
