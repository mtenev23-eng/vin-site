import { getSupabaseAdmin } from "../../lib/auth/supabase-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const baseUrl = process.env.AUTOAUCTION_SITE_URL?.replace(/\/+$/, "");

  if (!baseUrl) {
    return new Response("Site URL not configured", { status: 503 });
  }

  try {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase.rpc(
      "get_autoauction_sitemap_pages"
    );

    if (error) {
      throw error;
    }

    const sitemapUrls = [
      `${baseUrl}/sitemap-pages.xml`,
      ...(data || []).map(
        (row: { sitemap_page: number }) =>
          `${baseUrl}/sitemap-lots/${row.sitemap_page}`
      ),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls.map((url) => `  <sitemap>
    <loc>${url}</loc>
  </sitemap>`).join("\n")}
</sitemapindex>`;

    return new Response(xml, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, s-maxage=300",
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