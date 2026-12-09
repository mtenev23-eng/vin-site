import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import SiteFooter from "./components/SiteFooter";
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://salvagevinhistory.com"),

  title: {
    default: "Salvage VIN History - Copart & IAAI Auction Records",
    template: "%s | Salvage VIN History",
  },

  description:
    "Search historical Copart and IAAI vehicle auction records by VIN or lot number. View archived auction photos, sale prices, mileage, damage information and vehicle history.",

  alternates: {
    canonical: "/",
  },

  robots: {
    index: true,
    follow: true,
  },

  openGraph: {
    type: "website",
    siteName: "Salvage VIN History",
    title: "Salvage VIN History - Copart & IAAI Auction Records",
    description:
      "Search historical Copart and IAAI vehicle auction records by VIN or lot number. View archived auction photos, sale prices, mileage, damage information and vehicle history.",
    url: "/",
  },

  twitter: {
    card: "summary",
    title: "Salvage VIN History - Copart & IAAI Auction Records",
    description:
      "Search historical Copart and IAAI vehicle auction records by VIN or lot number. View archived auction photos, sale prices, mileage, damage information and vehicle history.",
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
        {/* GLOBAL HEADER */}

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

      <Link href="/recent-auctions">
        Auction Results
      </Link>

      <Link href="/vin">
        Vehicle History
      </Link>

      <Link href="/#browse-makes">
        Browse Vehicles
      </Link>

      <Link href="/faq">
        FAQ
      </Link>

    </nav>

    <Link href="/vin" className="site-header-cta">
      Search Vehicles
    </Link>

  </div>
</header>
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}