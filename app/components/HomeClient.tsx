"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { isPublishedMake } from "../../utils/publishedMakes";
type MultipleLotResult = {
  auction_source: string;
  lot_number: string;
  url: string;
};

type RecentAuction = {
  auction_source: string;
  lot_number: string;
  vin: string;
  final_bid: number | null;
  auction_date: string | null;
  mileage: number | null;
  primary_damage: string | null;
  image_urls: string[] | null;

  vehicle: {
    vin: string;
    year: number | null;
    make: string | null;
    model: string | null;
  } | null;
};

function formatPrice(price: number | null) {
  if (price === null) {
    return "Price unavailable";
  }

  return `$${price.toLocaleString()}`;
}

function formatDate(date: string | null) {
  if (!date) {
    return "Date unavailable";
  }

  return new Date(`${date}T00:00:00`).toLocaleDateString(
    "en-US",
    {
      month: "short",
      day: "numeric",
      year: "numeric",
    }
  );
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [searching, setSearching] = useState(false);
  const [multipleLots, setMultipleLots] = useState<
    MultipleLotResult[]
  >([]);

  const [recentAuctions, setRecentAuctions] =
    useState<RecentAuction[]>([]);

  const [loadingRecent, setLoadingRecent] =
    useState(true);

  const router = useRouter();

  useEffect(() => {
    async function loadRecentAuctions() {
      try {
        const response = await fetch(
          "/api/recent-auctions"
        );

        if (!response.ok) {
          throw new Error(
            "Could not load recent auctions"
          );
        }

        const data = await response.json();

        setRecentAuctions(data.filter((lot: RecentAuction) => isPublishedMake(lot.vehicle?.make)));
      } catch (error) {
        console.error(error);
      } finally {
        setLoadingRecent(false);
      }
    }

    loadRecentAuctions();
  }, []);

  async function handleSearch(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    const cleanedQuery = query.trim();

    if (!cleanedQuery) {
      setMessage("Enter a VIN, lot number, make or model.");
      return;
    }

    setSearching(true);
    setMessage("");
    setMultipleLots([]);

    try {
      const response = await fetch(
        `/api/search?q=${encodeURIComponent(
          cleanedQuery
        )}`
      );

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 404) {
          setMessage(
            "No archived vehicle or auction lot was found."
          );
        } else {
          setMessage(
            data.error ||
              "Something went wrong with the search."
          );
        }

        return;
      }

      if (data.type === "multiple_lots") {
        setMultipleLots(data.results);
        return;
      }

      if (data.url) {
        router.push(data.url);
      }
    } catch {
      setMessage(
        "Something went wrong with the search."
      );
    } finally {
      setSearching(false);
    }
  }

  const makes = [
  { name: "BMW", slug: "bmw" },
  { name: "Mercedes-Benz", slug: "mercedes-benz" },
  { name: "Audi", slug: "audi" },
  { name: "Porsche", slug: "porsche" },
  { name: "Ford", slug: "ford" },
  { name: "Toyota", slug: "toyota" },
  { name: "Tesla", slug: "tesla" },
  { name: "Lexus", slug: "lexus" },
  { name: "Hyundai", slug: "hyundai" },
  { name: "Honda", slug: "honda" },
  { name: "Chevrolet", slug: "chevrolet" },
  { name: "Nissan", slug: "nissan" },
  { name: "Jeep", slug: "jeep" },
  { name: "Volkswagen", slug: "volkswagen" },
  { name: "Kia", slug: "kia" },
  { name: "Volvo", slug: "volvo" },
  { name: "Mazda", slug: "mazda" },
  { name: "Dodge", slug: "dodge" },
  { name: "Land Rover", slug: "land-rover" },
  { name: "Mitsubishi", slug: "mitsubishi" },
  { name: "Buick", slug: "buick" },
    { name: "Chrysler", slug: "chrysler" },
].filter((make) => isPublishedMake(make.slug));

  const models = ["3 Series", "5 Series", "X Series", "M", "4 Series", "7 Series", "1 Series", "2 Series", "6 Series", "8 Series", "Z Series"];

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--text-primary)]">
      <section className="border-b border-[var(--border)] bg-[radial-gradient(ellipse_at_top_right,#29251c_0%,#101216_65%)]">
        <div className="mx-auto max-w-[1440px] px-5 py-14 sm:px-8 sm:py-20">
          <p className="mb-4 text-xs font-bold tracking-[0.18em] text-[var(--accent)] uppercase">Copart &amp; IAAI auction archive</p>
          <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight sm:text-6xl">Your next car starts here.</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">Explore vehicle auction results, compare final bids and research a car before you buy.</p>
          <form onSubmit={handleSearch} className="mt-8 flex max-w-3xl flex-col gap-2 rounded-xl border border-[var(--border-hover)] bg-[var(--surface)] p-2 focus-within:border-[var(--accent)] sm:flex-row">
            <input aria-label="Search vehicles" type="text" placeholder="Enter VIN, lot number, make or model" value={query} onChange={(e) => setQuery(e.target.value)} className="min-w-0 flex-1 rounded-lg bg-transparent px-4 py-4 text-base outline-none placeholder:text-[var(--text-secondary)]" />
            <button type="submit" disabled={searching} className="cursor-pointer rounded-lg bg-[var(--accent)] px-8 py-4 font-bold text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] disabled:opacity-60">{searching ? "Searching..." : "Search vehicles"}</button>
          </form>
          {message && <p role="alert" className="mt-4 text-red-400">{message}</p>}
          {multipleLots.length > 0 && <div className="mt-4 max-w-3xl rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"><strong>Multiple auction records found:</strong>{multipleLots.map((lot) => <Link className="mt-3 block text-[var(--accent)] hover:underline" key={`${lot.auction_source}-${lot.lot_number}`} href={lot.url}>{lot.auction_source} — Lot {lot.lot_number}</Link>)}</div>}
          <p className="mt-4 text-sm text-[var(--text-secondary)]">Try: BMW M340i, BMW X5 or a 17-character VIN</p>
        </div>
      </section>

      <section id="browse-makes" className="mx-auto max-w-[1440px] scroll-mt-36 px-5 py-10 sm:px-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div><p className="mb-2 text-xs font-bold uppercase tracking-widest text-[var(--accent)]">Explore the archive</p><h2 className="text-2xl font-bold sm:text-3xl">Browse vehicles</h2></div>
          {isPublishedMake("bmw") && <Link href="/vehicles/bmw" className="text-sm font-semibold text-[var(--accent)] hover:underline">All BMW vehicles →</Link>}
        </div>
        {isPublishedMake("bmw") && <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{models.map((model) => <Link key={model} href={`/vehicles/bmw/${model.toLowerCase().replace(/ /g, "-")}`} className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--accent)] hover:bg-[var(--surface-hover)]"><span><span className="block text-xs text-[var(--text-secondary)]">BMW</span><span className="font-semibold">{model === "M" ? "M Models" : model}</span></span><span className="text-[var(--accent)]">→</span></Link>)}</div>}
        {makes.some((make) => make.slug !== "bmw") && <div className="mt-4 flex flex-wrap gap-3">{makes.filter((make) => make.slug !== "bmw").map((make) => <Link key={make.slug} href={`/vehicles/${make.slug}`} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3 hover:border-[var(--accent)]">{make.name} →</Link>)}</div>}
      </section>

      <section id="recent-auctions" className="border-y border-[var(--border)] scroll-mt-36">
        <div className="mx-auto max-w-[1440px] px-5 py-10 sm:px-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="mb-2 text-xs font-bold uppercase tracking-widest text-[var(--accent)]">Auction archive</p><h2 className="text-2xl font-bold sm:text-3xl">Recent auction results</h2><p className="mt-2 text-sm text-[var(--text-secondary)]">Recently archived Copart and IAAI records.</p></div><Link href="/recent-auctions" className="text-sm font-semibold text-[var(--accent)] hover:underline">View all results →</Link></div>
          {loadingRecent && <p role="status" className="text-[var(--text-secondary)]">Loading recent auctions...</p>}
          {!loadingRecent && recentAuctions.length === 0 && <p className="text-[var(--text-secondary)]">No recent auction records available.</p>}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {recentAuctions.map((lot) => {
              const vehicleName = [lot.vehicle?.year, lot.vehicle?.make?.toUpperCase(), lot.vehicle?.model].filter(Boolean).join(" ") || `VIN ${lot.vin}`;
              const lotUrl = `/lot/${lot.auction_source.toLowerCase()}/${lot.lot_number}`;
              return <article key={`${lot.auction_source}-${lot.lot_number}`} className="min-w-0 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--border-hover)]">
                <Link href={lotUrl} className="relative block aspect-[16/10] overflow-hidden bg-[var(--surface-elevated)]">
                  {lot.image_urls?.[0] ? <img src={lot.image_urls[0]} alt={vehicleName} loading="lazy" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-sm text-[var(--text-secondary)]">No photo available</div>}
                  <span className="absolute left-3 top-3 rounded-md bg-[#101216]/90 px-2.5 py-1 text-xs font-bold text-white">{lot.auction_source}</span>
                </Link>
                <div className="p-4"><p className="text-xs text-[var(--text-secondary)]">{formatDate(lot.auction_date)}</p><h3 className="mt-2 text-lg font-bold leading-tight"><Link href={lotUrl} className="hover:text-[var(--accent)]">{vehicleName}</Link></h3>
                  <div className="mt-4 flex items-end justify-between gap-2"><div><p className="text-xs text-[var(--text-secondary)]">Final bid</p><strong className="text-xl text-[var(--accent)]">{formatPrice(lot.final_bid)}</strong></div><div className="text-right"><p className="text-xs text-[var(--text-secondary)]">Lot</p><span className="text-sm font-semibold">#{lot.lot_number}</span></div></div>
                  <div className="mt-4 space-y-2 border-t border-[var(--border)] pt-3 text-xs text-[var(--text-secondary)]"><p className="break-all">VIN: <Link href={lotUrl} className="font-mono text-[var(--text-primary)] hover:underline">{lot.vin}</Link></p>{lot.primary_damage && <p>Damage: {lot.primary_damage}</p>}</div>
                  <Link href={lotUrl} className="mt-4 block rounded-lg border border-[var(--border-hover)] py-2.5 text-center text-sm font-semibold hover:border-[var(--accent)] hover:text-[var(--accent)]">View auction details →</Link>
                </div>
              </article>;
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-5 py-12 sm:px-8"><h2 className="text-2xl font-bold">Research a vehicle before you buy</h2><p className="mt-3 max-w-3xl leading-relaxed text-[var(--text-secondary)]">Search historical Copart and IAAI auction records by VIN or lot number to explore archived photos, final bids, mileage and damage information.</p></section>
      <section id="faq" className="border-t border-[var(--border)]"><div className="mx-auto max-w-4xl px-5 py-12 sm:px-8"><h2 className="mb-6 text-2xl font-bold">Frequently asked questions</h2>
            {[
              {
                question:
                  "What information can I find in a vehicle auction record?",
                answer:
                  "Depending on the available archived data, a vehicle auction record may include the VIN, auction company, lot number, sale price, auction date, mileage, damage information, vehicle specifications and auction photos.",
              },
              {
                question:
                  "Can I search Copart and IAAI auction history by VIN?",
                answer:
                  "Yes. Enter a 17-character VIN into the search above to check whether the vehicle has archived Copart or IAAI auction records available in our archive.",
              },
              {
                question:
                  "Why can the same VIN have multiple auction records?",
                answer:
                  "A vehicle can appear at auction more than once. It may be relisted or appear in another auction event later. When multiple records are available, they can be grouped under the same VIN history.",
              },
              {
                question:
                  "What is an auction lot number?",
                answer:
                  "A VIN identifies the vehicle itself, while a lot number identifies a particular auction listing or event. our archive allows you to search using either identifier.",
              },
              {
                question:
                  "Does the final bid include auction fees and other costs?",
                answer:
                  "Not necessarily. An archived final bid or sale amount generally does not represent every cost associated with purchasing the vehicle. Auction fees, taxes, transportation, repairs and other expenses may be additional.",
              },
              {
                question:
                  "Why can't I find a VIN in the archive?",
                answer:
                  "The vehicle may not currently exist in our archive. our archive does not contain every vehicle ever listed by Copart or IAAI, and archive coverage can vary.",
              },
            ].map((faq) => <details key={faq.question} className="border-b border-[var(--border)] py-4"><summary className="cursor-pointer font-semibold">{faq.question}</summary><p className="mt-3 leading-relaxed text-[var(--text-secondary)]">{faq.answer}</p></details>)}
      <Link href="/faq" className="mt-6 inline-block font-semibold text-[var(--accent)] hover:underline">View all frequently asked questions →</Link></div></section>
     
    </main>
  );
}
