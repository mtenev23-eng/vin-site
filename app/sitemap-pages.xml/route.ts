export const revalidate = 3600;

export async function GET() {
  const baseUrl = process.env.AUTOAUCTION_SITE_URL?.replace(/\/+$/, "");

  if (!baseUrl) {
    return new Response("Site URL not configured", {
      status: 503,
    });
  }

  const paths = [
    "",
    "/upcoming-auctions",
    "/auction-results",
    "/faq",
    "/removal-policy",
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((path) => `  <url>
    <loc>${baseUrl}${path}</loc>
  </url>`).join("\n")}
</urlset>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
    },
  });
}