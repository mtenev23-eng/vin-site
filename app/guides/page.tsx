import type { Metadata } from "next";
import Link from "next/link";
import { getSupabaseAdmin } from "@/lib/auth/supabase-admin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Vehicle Auction Research & Guides",
  description:
    "Learn about Copart and IAAI auctions, salvage titles, vehicle damage, auction history, international shipping and buying vehicles at auction.",
  alternates: {
    canonical: "/guides",
  },
  robots: {
    index: process.env.AUTOAUCTION_INDEXING_ENABLED === "true",
    follow: true,
  },
};

export default async function GuidesPage() {
  const { data: articles, error } = await getSupabaseAdmin()
    .from("articles")
    .select(
      "slug, title, excerpt, category, featured_image_url, featured_image_alt, published_at"
    )
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false });

  if (error) {
    throw new Error("Could not load educational guides.");
  }

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--text-primary)]">
      <section className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-[1440px] px-6 py-12">
          <div className="mb-3 text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
            AutoAuction Knowledge Center
          </div>

          <h1 className="mb-4 text-3xl font-bold tracking-tight md:text-5xl">
            Research &amp; Guides
          </h1>

          <p className="max-w-[760px] text-sm leading-7 text-[var(--text-secondary)] md:text-base">
            Understand vehicle auctions, salvage titles,
            reported damage and international vehicle
            transportation. Explore practical educational
            guides to help you research vehicles and make
            informed purchasing decisions.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-6 py-10">
        <div className="mb-6">
          <h2 className="mb-2 text-2xl font-bold">
            Latest Guides
          </h2>

          <p className="text-sm text-[var(--text-secondary)]">
            Educational resources for vehicle buyers and
            auction enthusiasts.
          </p>
        </div>

        {!articles?.length ? (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8">
            <h3 className="mb-2 text-xl font-bold">
              New guides coming soon
            </h3>
            <p className="text-sm text-[var(--text-secondary)]">
              We are preparing educational resources
              covering vehicle auctions, buying guides
              and automotive research.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((article) => (
              <Link
                key={article.slug}
                href={`/guides/${article.slug}`}
                className="group flex flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--accent)]"
              >
                <div className="aspect-video overflow-hidden bg-[var(--surface-elevated)]">
                  {article.featured_image_url ? (
                    <img
                      src={article.featured_image_url}
                      alt={
                        article.featured_image_alt ||
                        article.title
                      }
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <span className="text-2xl font-extrabold tracking-tight text-white">
                        AUTO
                        <span className="text-[var(--accent)]">
                          AUCTION
                        </span>
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <div className="mb-3 text-xs font-bold uppercase tracking-wide text-[var(--accent)]">
                    {article.category}
                  </div>

                  <h3 className="mb-3 text-xl font-bold leading-snug text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                    {article.title}
                  </h3>

                  <p className="mb-5 text-sm leading-6 text-[var(--text-secondary)]">
                    {article.excerpt}
                  </p>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
                    <span className="text-xs text-[var(--text-secondary)]">
                      {new Date(
                        article.published_at
                      ).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        timeZone: "UTC",
                      })}
                    </span>

                    <span className="text-sm font-bold text-[var(--accent)]">
                      Read Guide →
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
