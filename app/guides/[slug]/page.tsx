import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { getSupabaseAdmin } from "@/lib/auth/supabase-admin";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

const getArticle = cache(async (slug: string) => {
  const { data, error } = await getSupabaseAdmin()
    .from("articles")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .maybeSingle();

  if (error) {
    throw new Error("Could not load article.");
  }

  return data;
});

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function validSource(value: unknown): value is {
  title: string;
  url: string;
} {
  if (!value || typeof value !== "object") return false;

  const source = value as Record<string, unknown>;

  return (
    typeof source.title === "string" &&
    typeof source.url === "string" &&
    /^https?:\/\//i.test(source.url)
  );
}

export async function generateMetadata({
  params,
}: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug);

  if (!article) {
    return {
      title: "Article Not Found",
      robots: { index: false, follow: false },
    };
  }

  const title = article.meta_title || article.title;
  const description =
    article.meta_description || article.excerpt;

  return {
    title,
    description,

    alternates: {
      canonical: `/guides/${article.slug}`,
    },

    robots: {
      index:
        process.env.AUTOAUCTION_INDEXING_ENABLED === "true",
      follow: true,
    },

    openGraph: {
      title,
      description,
      type: "article",
      url: `/guides/${article.slug}`,
      siteName: "AutoAuction",
      publishedTime: article.published_at,
      modifiedTime: article.updated_at,
      authors: [article.author],
      images: article.featured_image_url
        ? [
            {
              url: article.featured_image_url,
              alt: article.featured_image_alt || article.title,
            },
          ]
        : [],
    },

    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: article.featured_image_url
        ? [article.featured_image_url]
        : [],
    },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await getArticle(slug);

  if (!article) {
    notFound();
  }

  const { data: relatedArticles } = await getSupabaseAdmin()
    .from("articles")
    .select("slug, title, excerpt, category")
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .eq("category", article.category)
    .neq("slug", article.slug)
    .order("published_at", { ascending: false })
    .limit(3);

const sources: { title: string; url: string }[] =
  Array.isArray(article.sources)
    ? article.sources.filter(validSource)
    : [];

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--text-primary)]">
      <article className="mx-auto max-w-[1000px] px-5 py-8 md:px-8 md:py-12">

        {/* BREADCRUMBS */}

        <nav
          aria-label="Breadcrumb"
          className="mb-8 flex flex-wrap gap-2 text-sm text-[var(--text-secondary)]"
        >
          <Link href="/" className="hover:text-[var(--accent)]">
            Home
          </Link>

          <span>/</span>

          <Link
            href="/guides"
            className="hover:text-[var(--accent)]"
          >
            Research &amp; Guides
          </Link>

          <span>/</span>
          <span>{article.category}</span>
        </nav>

        {/* ARTICLE HEADER */}

        <header className="mb-8">
          <div className="mb-4 text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
            {article.category}
          </div>

          <h1 className="mb-5 text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
            {article.title}
          </h1>

          <p className="mb-6 text-lg leading-8 text-[var(--text-secondary)]">
            {article.excerpt}
          </p>

          <div className="flex flex-wrap gap-x-6 gap-y-2 border-y border-[var(--border)] py-4 text-sm text-[var(--text-secondary)]">
            <span>By {article.author}</span>

            <span>
              Published: {formatDate(article.published_at)}
            </span>

            {article.updated_at > article.published_at && (
              <span>
                Updated: {formatDate(article.updated_at)}
              </span>
            )}
          </div>
        </header>

       {/* FEATURED IMAGE */}

{article.featured_image_url && (
  <img
    src={article.featured_image_url}
    alt={article.featured_image_alt || article.title}
    className="mb-10 aspect-video w-full rounded-xl object-cover"
  />
)}

        {/* ARTICLE CONTENT */}

        <div className="guide-content">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            skipHtml
          >
            {article.content}
          </ReactMarkdown>
        </div>

        {/* SOURCES */}

        {sources.length > 0 && (
          <section className="mt-10 border-t border-[var(--border)] pt-8">
            <h2 className="mb-4 text-xl font-bold">
              Sources &amp; References
            </h2>

            <ul className="space-y-3">
              {sources.map((source, index) => (
                <li key={index}>
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="break-words text-sm text-[var(--accent)] hover:underline"
                  >
                    {source.title}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* VEHICLE RESEARCH CTA */}

        <section className="my-12 rounded-xl border border-[var(--border-hover)] bg-[var(--surface)] p-6 md:p-8">
          <h2 className="mb-3 text-2xl font-bold">
            Research Your Next Vehicle
          </h2>

          <p className="mb-6 text-sm leading-7 text-[var(--text-secondary)]">
            Explore upcoming Copart and IAAI auctions,
            historical auction results, vehicle photos,
            sale prices and reported damage on AutoAuction.
          </p>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/upcoming-auctions"
              className="rounded-lg bg-[var(--accent)] px-5 py-3 text-sm font-bold text-[var(--accent-foreground)]"
            >
              Browse Upcoming Auctions →
            </Link>

            <Link
              href="/search"
              className="rounded-lg border border-[var(--border-hover)] px-5 py-3 text-sm font-bold hover:border-[var(--accent)]"
            >
              Search by VIN or Lot
            </Link>
          </div>
        </section>

        {/* RELATED GUIDES */}

        {!!relatedArticles?.length && (
          <section className="mb-10">
            <h2 className="mb-5 text-2xl font-bold">
              Related Guides
            </h2>

            <div className="grid gap-4 md:grid-cols-3">
              {relatedArticles.map((related) => (
                <Link
                  key={related.slug}
                  href={`/guides/${related.slug}`}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 hover:border-[var(--accent)]"
                >
                  <h3 className="mb-3 font-bold leading-snug">
                    {related.title}
                  </h3>

                  <p className="text-sm leading-6 text-[var(--text-secondary)]">
                    {related.excerpt}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        <Link
          href="/guides"
          className="text-sm font-bold text-[var(--accent)] hover:underline"
        >
          ← Back to Research &amp; Guides
        </Link>

      </article>
    </main>
  );
}
