
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import SiteFooter from "./components/SiteFooter";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
  process.env.AUTOAUCTION_SITE_URL || "http://localhost:3000"
),
  title: {
    default: "AutoAuction - Upcoming Auctions & Auction Archive",
    template: "%s | AutoAuction",
  },

  description:
    "Browse upcoming Copart and IAAI auctions, historical auction results, vehicle photos, sale prices and reported damage.",

  robots: {
    index: false,
    follow: true,
  },
};

export default function RootLayout({
  
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">

        <header className="site-header">
          <div className="site-header-inner">

            <Link href="/" className="site-logo-link">
              <div className="site-brand-icon">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 17h14" />
                  <path d="M5 17v2M19 17v2" />
                  <path d="M3 17v-5l3-6h12l3 6v5H3Z" />
                  <path d="M3 12h18" />
                  <path d="M7 14.5h.01M17 14.5h.01" />
                </svg>
              </div>

              <span className="site-brand-name">
                AUTO<span>AUCTION</span>
              </span>
            </Link>

            <nav className="site-nav" aria-label="Main navigation">

              <Link href="/upcoming-auctions">
                Upcoming Auctions
              </Link>

              <Link href="/auction-results">
                Auction Archive
              </Link>

              <Link href="/faq">
                FAQ
              </Link>

              <a
                href="https://t.me/AutoAuctionBase"
                target="_blank"
                rel="noopener noreferrer"
              >
                Contact Us
              </a>

            </nav>

            <Link href="/search" className="site-header-cta">
              Search Vehicles
            </Link>

          </div>
        </header>

        {children}

                <SiteFooter />

        <Analytics />
        <SpeedInsights />

      </body>
    </html>
  );
}
