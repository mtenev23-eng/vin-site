import { permanentRedirect } from "next/navigation";

export default async function LegacyAuctionPage({
  params,
}: {
  params: Promise<{
    source: string;
    lotNumber: string;
  }>;
}) {
  const { source, lotNumber } = await params;

  permanentRedirect(
    `/lot/${encodeURIComponent(source.toLowerCase())}/${encodeURIComponent(lotNumber)}`
  );
}