import { getSupabaseAdmin } from "../../../lib/auth/supabase-admin";

type InventoryStats = {
  unique_vehicles: number;
  total_listings: number;
  upcoming_auctions: number;
  listings_with_confirmed_sales: number;
  new_listings_last_24h: number;
  new_listings_last_7_days: number;
};

function formatDate(value: string | null | undefined) {
  if (!value) return "Unavailable";

  return new Date(value).toLocaleString("en-GB", {
    timeZone: "Europe/Sofia",
    dateStyle: "medium",
    timeStyle: "medium",
  });
}

function minutesSince(value: string | null | undefined) {
  if (!value) return Infinity;

  const timestamp = new Date(value).getTime();

  return Number.isFinite(timestamp)
    ? Math.max(0, (Date.now() - timestamp) / 60000)
    : Infinity;
}

export default async function InventoryOverview() {
  const supabase = getSupabaseAdmin();

  const [inventoryResult, syncResult] = await Promise.all([
    supabase.rpc("get_autoauction_inventory_stats"),

    supabase
      .from("apibara_sync_state")
      .select(
        "feed_id, last_generation_id, last_generation_at, last_success_at, last_checked_at, last_error"
      )
      .eq("feed_id", 52)
      .maybeSingle(),
  ]);

  const stats = inventoryResult.data as InventoryStats | null;
  const sync = syncResult.data;

  const metrics = stats
    ? [
        {
          label: "Unique Vehicles",
          value: stats.unique_vehicles,
        },
        {
          label: "Total Auction Listings",
          value: stats.total_listings,
        },
        {
          label: "Upcoming Auctions",
          value: stats.upcoming_auctions,
        },
        {
          label: "Confirmed Sale Listings",
          value: stats.listings_with_confirmed_sales,
        },
        {
          label: "New Listings - Last 24 Hours",
          value: stats.new_listings_last_24h,
        },
        {
          label: "New Listings - Last 7 Days",
          value: stats.new_listings_last_7_days,
        },
      ]
    : [];

  let health = "Healthy";
  let healthColor = "#15803d";

  if (syncResult.error || !sync) {
    health = "Unavailable";
    healthColor = "#6b7280";
  } else if (sync.last_error) {
    health = "Error";
    healthColor = "#dc2626";
  } else if (minutesSince(sync.last_checked_at) > 15) {
    health = "Feed Check Overdue";
    healthColor = "#b45309";
  } else if (minutesSince(sync.last_success_at) > 90) {
    health = "Import Overdue";
    healthColor = "#b45309";
  }

  return (
    <section style={{ marginBottom: "36px" }}>
      <h2
        style={{
          fontSize: "24px",
          fontWeight: 700,
          marginBottom: "16px",
        }}
      >
        Inventory Overview
      </h2>

      {inventoryResult.error || !stats ? (
        <p>Inventory statistics are temporarily unavailable.</p>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(240px, 1fr))",
            gap: "16px",
          }}
        >
          {metrics.map((metric) => (
            <div
              key={metric.label}
              style={{
                background: "#ffffff",
                border: "1px solid #e5e7eb",
                borderRadius: "12px",
                padding: "22px",
              }}
            >
              <p
                style={{
                  color: "#6b7280",
                  fontSize: "14px",
                  marginBottom: "8px",
                }}
              >
                {metric.label}
              </p>

              <p
                style={{
                  fontSize: "32px",
                  fontWeight: 700,
                  color: "#171717",
                }}
              >
                {metric.value.toLocaleString("en-US")}
              </p>
            </div>
          ))}
        </div>
      )}

      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e5e7eb",
          borderRadius: "12px",
          padding: "22px",
          marginTop: "16px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
            marginBottom: "16px",
          }}
        >
          <h3 style={{ fontSize: "18px", fontWeight: 700 }}>
            Automated Apibara Importer
          </h3>

          <strong style={{ color: healthColor }}>
            {health}
          </strong>
        </div>

        <div style={{ display: "grid", gap: "8px" }}>
          <p>Feed ID: {sync?.feed_id ?? "Unavailable"}</p>

          <p>
            Latest generation:{" "}
            {sync?.last_generation_id ?? "Unavailable"}
          </p>

          <p>
            Last successful import:{" "}
            {formatDate(sync?.last_success_at)}
          </p>

          <p>
            Last feed check:{" "}
            {formatDate(sync?.last_checked_at)}
          </p>

          <p>
            Latest feed generation:{" "}
            {formatDate(sync?.last_generation_at)}
          </p>

          {sync?.last_error && (
            <p style={{ color: "#dc2626" }}>
              Last error: {sync.last_error}
            </p>
          )}

          <p style={{ fontSize: "12px", color: "#6b7280" }}>
            All times displayed in Bulgarian local time.
            Statistics update when the dashboard is refreshed.
          </p>
        </div>
      </div>
    </section>
  );
}