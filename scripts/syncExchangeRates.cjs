const { createClient } = require("@supabase/supabase-js");

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;

  if (!url || !key) {
    throw new Error("Missing Supabase environment variables");
  }

  const supabase = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });

  const response = await fetch(
    "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml",
    { signal: AbortSignal.timeout(15000) }
  );

  if (!response.ok) {
    throw new Error(`ECB request failed: ${response.status}`);
  }

  const xml = await response.text();

  const rateDate = xml.match(
    /time=['"](\d{4}-\d{2}-\d{2})['"]/
  )?.[1];

  if (!rateDate) {
    throw new Error("ECB rate date not found");
  }

  const records = ["USD", "CAD"].map(currency => {
    const pattern = new RegExp(
      `currency=['"]${currency}['"]\\s+rate=['"]([\\d.]+)['"]`
    );

    const rate = Number(xml.match(pattern)?.[1]);

    if (!Number.isFinite(rate) || rate <= 0) {
      throw new Error(`Invalid ECB rate for ${currency}`);
    }

    return {
      currency,
      units_per_eur: rate,
      rate_date: rateDate,
      source: "ECB",
      updated_at: new Date().toISOString()
    };
  });

  const { error } = await supabase
    .from("import_exchange_rates")
    .upsert(records, { onConflict: "currency" });

  if (error) throw error;

  console.table(records);
  console.log("Exchange rates synchronized successfully.");
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
