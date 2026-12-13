import { getSupabaseAdmin } from "../../lib/auth/supabase-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const baseUrl = process.env.AUTOAUCTION_SITE_URL?.replace(/\/+$/, "");

  if (!baseUrl) {
    return new Response("Site URL not configured", {
      status: 503,
    });
  }

  try {
    const { data: articles, error } = await getSupabaseAdmin()
      .from("articles")
      .select("slug, updated_at")
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false });

    if (error) {
      throw error;
    }

    const paths = [
      "",
      "/upcoming-auctions",
      "/auction-results",
      "/faq",
      "/removal-policy",
    ];

    if (articles?.length) {
      paths.push("/guides");
    }

    const staticUrls = paths
      .map(
        (path) => `  <url>
    <loc>${baseUrl}${path}</loc>
  </url>`
      )
      .join("\n");

    const articleUrls = (articles ?? [])
      .filter((article) =>
        /^[a-z0-9]+(-[a-z0-9]+)*$/.test(article.slug)
      )
      .map(
        (article) => `  <url>
    <loc>${baseUrl}/guides/${article.slug}</loc>
    <lastmod>${new Date(article.updated_at).toISOString()}</lastmod>
  </url>`
      )
      .join("\n");

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticUrls}
${articleUrls}
</urlset>`;

    return new Response(xml, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, s-maxage=300",
      },
    });
  } catch (error) {
    console.error("Page sitemap error:", error);

    return new Response("Could not generate page sitemap", {
      status: 500,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  }
}