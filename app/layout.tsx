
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
    default: "MG CARS - US Vehicle Auctions and Import to Bulgaria",
    template: "%s | MG CARS",
  },

  description:
    "Explore Copart and IAAI vehicle auctions, research auction history and estimate the cost of importing your next vehicle to Bulgaria with MG CARS.",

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

            <Link href="/" className="site-logo-link" aria-label="MG CARS">
  <img
    src="/branding/mg-cars-logo-transparent.png"
    alt="MG CARS 2025"
    width={610}
    height={320}
    className="mg-cars-header-logo"
  />
</Link>

            <nav className="site-nav" aria-label="Main navigation">

              <Link href="/upcoming-auctions">
                Upcoming Auctions
              </Link>

             <Link href="/auction-results">
  Auction Archive
</Link>

<Link href="/guides">
  Research &amp; Guides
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


