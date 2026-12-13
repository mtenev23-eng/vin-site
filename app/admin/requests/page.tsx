import { getSupabaseAdmin } from "../../../lib/auth/supabase-admin";
import ApproveRemovalButton from "./ApproveRemovalButton";
import AdminLogoutButton from "./AdminLogoutButton";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import InventoryOverview from "./InventoryOverview";
import {
  ADMIN_COOKIE_NAME,
  verifyAdminSession,
} from "../../../lib/auth/session";

export default async function AdminRequestsPage() {
  const cookieStore = await cookies();
  const session = cookieStore.get(ADMIN_COOKIE_NAME)?.value;

  if (!verifyAdminSession(session)) {
    redirect("/admin/login");
  }

  const { data: paidRemovals, error: paidRemovalsError } =
    await getSupabaseAdmin()
      .from("removal_requests")
      .select(
        "id, vin, auction_source, lot_number, payment_provider, amount_paid, currency, payment_status, removal_status, created_at"
      )
      .order("created_at", { ascending: false });

  if (paidRemovalsError) {
    throw new Error(
      `Failed to load paid removals: ${paidRemovalsError.message}`
    );
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        backgroundColor: "#f8f9fb",
        color: "#171717",
        padding: "40px",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "16px",
            marginBottom: "28px",
          }}
        >
          <h1 style={{ fontSize: "32px", fontWeight: 700 }}>
            AutoAuctionBase Admin Dashboard
          </h1>
          <AdminLogoutButton />
        </div>
<InventoryOverview />
        <section>
          <h2 style={{ marginBottom: "16px" }}>
            Paid Listing Removal Requests
          </h2>

          {!paidRemovals?.length ? (
            <p>No paid removal requests found.</p>
          ) : (
            <div style={{ display: "grid", gap: "12px" }}>
              {paidRemovals.map((request) => (
                <div
                  key={request.id}
                  style={{
                    padding: "20px",
                    background: "white",
                    borderRadius: "12px",
                  }}
                >
                  <strong>VIN: {request.vin}</strong>

                  <p>
                    {request.auction_source} — Lot {request.lot_number}
                  </p>

                  <p>
                    Payment: {request.payment_provider || "stripe"} —{" "}
                    {request.amount_paid != null
                      ? (request.amount_paid / 100).toFixed(2)
                      : "Unknown"}{" "}
                    {request.currency?.toUpperCase()}
                  </p>

                  <p>Payment status: {request.payment_status}</p>
                  <p>Removal status: {request.removal_status}</p>

                  {request.removal_status === "pending_review" &&
                    (request.payment_status === "paid" ||
                      request.payment_status === "finished") && (
                      <ApproveRemovalButton
  id={request.id}
  vin={request.vin}
  auctionSource={request.auction_source}
  lotNumber={String(request.lot_number)}
/>
                    )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}