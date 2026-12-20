import { AUCTION_MAKES } from "../../../utils/auctionMakes";
import { getSupabaseAdmin } from "../../../lib/auth/supabase-admin";

export const dynamic = "force-dynamic";

const SITEMAP_SIZE = 1000;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ page: string }> }
) {
  const baseUrl = process.env.AUTOAUCTION_SITE_URL?.replace(/\/+$/, "");

  if (!baseUrl) {
    return new Response("Site URL not configured", { status: 503 });
  }

  const { page } = await params;
  const pageNumber = Number(page);

  if (
    !/^\d+$/.test(page) ||
    !Number.isSafeInteger(pageNumber) ||
    pageNumber < 1
  ) {
    return new Response("Invalid sitemap page", { status: 404 });
  }

  const fromId = (pageNumber - 1) * SITEMAP_SIZE + 1;
  const toId = pageNumber * SITEMAP_SIZE;

  if (!Number.isSafeInteger(toId)) {
    return new Response("Invalid sitemap page", { status: 404 });
  }

  const supabase = getSupabaseAdmin();

  const { data: lots, error } = await supabase
    .from("upcoming_auctions")
    .select("id, auction_source, lot_number")
    .in("make", [...AUCTION_MAKES])
    .in("auction_source", ["COPART", "IAAI"])
    .gte("id", fromId)
    .lte("id", toId)
    .order("id", { ascending: true })
    .limit(SITEMAP_SIZE);

  if (error) {
    console.error("Lot sitemap error:", error);

    return new Response("Could not generate sitemap", {
      status: 500,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const urls = (lots || []).flatMap((lot) => {
    const source = String(lot.auction_source).toLowerCase();
    const number = String(lot.lot_number);

    if (
      !["copart", "iaai"].includes(source) ||
      !/^\d{1,20}$/.test(number)
    ) {
      return [];
    }

    return [`${baseUrl}/lot/${source}/${number}`];
  });

  if (urls.length === 0) {
    return new Response("Sitemap not found", { status: 404 });
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `  <url>
    <loc>${url}</loc>
  </url>`).join("\n")}
</urlset>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=300",
    },
  });
}