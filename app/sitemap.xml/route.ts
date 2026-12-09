import { supabase } from "../../utils/supabase/client";
import { PUBLISHED_MAKES } from "../../utils/publishedMakes";
import { unstable_cache } from "next/cache";

export const dynamic = "force-dynamic";

const BASE_URL = "https://salvagevinhistory.com";

const getPublishedSitemapPages = unstable_cache(
  async (makes: string[]) => {
    const { data, error } = await supabase.rpc(
      "get_published_sitemap_pages",
      {
        p_published_makes: makes,
      }
    );

    if (error) {
      throw error;
    }

    return (data || []).map(
      (row: { sitemap_page: number }) => row.sitemap_page
    );
  },
  ["published-sitemap-pages-v1"],
  {
    revalidate: 86400,
    tags: ["published-sitemap-pages"],
  }
);

export async function GET() {
  try {
    const pages = await getPublishedSitemapPages(
      PUBLISHED_MAKES
    );

    const sitemapUrls = [
      `${BASE_URL}/sitemap-pages.xml`,
      ...pages.map(
        (page: number) => `${BASE_URL}/sitemap-lots/${page}`
      ),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls
  .map(
    (url) => `  <sitemap>
    <loc>${url}</loc>
  </sitemap>`
  )
  .join("\n")}
</sitemapindex>`;

    return new Response(xml, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control":
          "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (error) {
    console.error("Sitemap index error:", error);

    return new Response("Could not generate sitemap index", {
      status: 500,
      headers: { "Cache-Control": "no-store" },
    });
  }
}