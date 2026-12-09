import { getVinSpecifications } from "../../utils/nhtsa-vin";

export default async function VinSpecifications({
  vin,
}: {
  vin: string;
}) {
  const vinSpecifications = await getVinSpecifications(vin);

  if (vinSpecifications.length === 0) {
    return null;
  }

  return (
    <section
      style={{
        marginTop: "48px",
        marginBottom: "48px",
        borderTop: "1px solid var(--border)",
        paddingTop: "34px",
      }}
    >
      <h2
        style={{
          fontSize: "26px",
          fontWeight: 700,
          color: "var(--text-primary)",
          margin: "0 0 8px",
        }}
      >
        Additional Vehicle Specifications
      </h2>

      <p
        style={{
          color: "var(--text-secondary)",
          fontSize: "14px",
          margin: "0 0 24px",
          lineHeight: 1.6,
        }}
      >
        Additional technical specifications decoded from the VIN.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[14px]">
        {vinSpecifications.map((spec) => (
          <div
            key={spec.label}
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-md)",
              padding: "20px",
              minWidth: 0,
            }}
          >
            <div
              style={{
                fontSize: "12px",
                color: "var(--text-secondary)",
                textTransform: "uppercase",
                marginBottom: "8px",
                fontWeight: 600,
                letterSpacing: "0.5px",
              }}
            >
              {spec.label}
            </div>

            <div
              style={{
                fontSize: "16px",
                fontWeight: 600,
                color: "var(--text-primary)",
                overflowWrap: "anywhere",
              }}
            >
              {spec.value}
            </div>
          </div>
        ))}
      </div>

      <p
        style={{
          fontSize: "12px",
          color: "var(--text-secondary)",
          marginTop: "22px",
          lineHeight: 1.6,
        }}
      >
        Source: NHTSA VIN Decoder. Specifications are manufacturer-reported
        and may vary by vehicle.
      </p>
    </section>
  );
}