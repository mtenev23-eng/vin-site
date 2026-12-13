
"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

const inputClass =
  "w-full rounded-lg border border-[#414650] bg-[#101216] px-4 py-3.5 text-sm text-[#f3f4f6] outline-none transition-colors placeholder:text-[#6b7280] focus:border-[#f5b942]";

const labelClass =
  "mb-2 block text-sm font-semibold text-[#f3f4f6]";

export default function RequestPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#101216] p-10 text-center text-[#9ca3af]">
          Loading...
        </div>
      }
    >
      <RequestForm />
    </Suspense>
  );
}

function RequestForm() {
  const searchParams = useSearchParams();
  const vinFromUrl = searchParams.get("vin") || "";

  const [vin, setVin] = useState(vinFromUrl.toUpperCase());
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [requestType, setRequestType] = useState("correction");
  const [message, setMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setIsSubmitting(true);
    setStatusMessage("");

    try {
      const response = await fetch("/api/requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          vin,
          name,
          contact,
          requestType,
          message,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setStatusMessage(data.error || "Something went wrong.");
        setIsSubmitting(false);
        return;
      }

      setStatusMessage("Your request was submitted successfully.");

      setName("");
      setContact("");
      setRequestType("correction");
      setMessage("");
    } catch (error) {
      setStatusMessage(
        "Something went wrong while submitting the form."
      );
    }

    setIsSubmitting(false);
  }

  return (
    <main className="min-h-screen bg-[#101216] text-[#f3f4f6]">

      {/* HERO */}

      <section className="border-b border-[#2d313a] bg-[#1b1e25]">
        <div className="mx-auto max-w-[1240px] px-6 py-10">

          <div className="mb-3 text-xs font-bold uppercase tracking-wider text-[#f5b942]">
            Vehicle Record Support
          </div>

          <h1 className="mb-3 text-3xl font-bold tracking-tight md:text-[40px]">
            Request Correction or Removal
          </h1>

          <p className="max-w-[720px] text-sm leading-7 text-[#9ca3af]">
            Submit a request to correct, update or review the
            removal of an archived vehicle auction record.
          </p>

        </div>
      </section>

      {/* FORM CONTENT */}

      <div className="mx-auto max-w-[800px] px-6 py-10 md:py-12">

        <div className="rounded-xl border border-[#2d313a] bg-[#1b1e25] p-6 md:p-8">

          <div className="mb-7 border-b border-[#2d313a] pb-6">

            <h2 className="mb-2 text-xl font-bold">
              Vehicle Record Request
            </h2>

            <p className="text-sm leading-6 text-[#9ca3af]">
              Provide the vehicle identification number and
              details of your request below.
            </p>

          </div>

          <form
            onSubmit={handleSubmit}
            className="grid gap-6"
          >

            {/* VIN */}

            <div>
              <label htmlFor="vin" className={labelClass}>
                Vehicle Identification Number (VIN)
              </label>

              <input
                id="vin"
                type="text"
                value={vin}
                onChange={(e) =>
                  setVin(e.target.value.toUpperCase())
                }
                placeholder="Enter 17-character VIN"
                className={`${inputClass} font-mono`}
              />

              <p className="mt-2 text-xs text-[#9ca3af]">
                Enter the VIN associated with the auction record.
              </p>
            </div>

            {/* CONTACT DETAILS */}

            <div className="grid gap-5 md:grid-cols-2">

              <div>
                <label htmlFor="name" className={labelClass}>
                  Your Name
                </label>

                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  autoComplete="name"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="contact" className={labelClass}>
                  Contact Information
                </label>

                <input
                  id="contact"
                  type="text"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="Email, phone, or Telegram"
                  className={inputClass}
                />
              </div>

            </div>

            {/* REQUEST TYPE */}

            <div>
              <label htmlFor="requestType" className={labelClass}>
                Request Type
              </label>

              <select
                id="requestType"
                value={requestType}
                onChange={(e) =>
                  setRequestType(e.target.value)
                }
                className={inputClass}
                style={{ colorScheme: "dark" }}
              >
                <option value="correction">
                  Correction
                </option>

                <option value="update">
                  Update
                </option>

                <option value="removal">
                  Removal Review
                </option>
              </select>
            </div>

            {/* REMOVAL INFORMATION */}

            {requestType === "removal" && (
              <div className="rounded-lg border border-[#414650] bg-[#101216] p-5">

                <h3 className="mb-2 text-sm font-bold text-[#f5b942]">
                  Removal Review Information
                </h3>

                <p className="mb-3 text-sm leading-6 text-[#9ca3af]">
                  Submitting this form does not automatically
                  remove a vehicle record. Removal requests
                  are subject to review and applicable
                  verification requirements.
                </p>

                <Link
                  href="/removal-policy"
                  className="text-sm font-semibold text-[#f5b942] hover:underline"
                >
                  Read our Removal Policy →
                </Link>

              </div>
            )}

            {/* MESSAGE */}

            <div>
              <label htmlFor="message" className={labelClass}>
                Request Details
              </label>

              <textarea
                id="message"
                value={message}
                onChange={(e) =>
                  setMessage(e.target.value)
                }
                placeholder="Describe your request and provide any relevant information..."
                rows={6}
                className={`${inputClass} resize-y`}
              />
            </div>

            {/* SUBMIT */}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full cursor-pointer rounded-lg bg-[#f5b942] px-5 py-4 text-sm font-bold text-[#101216] transition-colors hover:bg-[#ffca60] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting
                ? "Submitting..."
                : "Submit Request →"}
            </button>

            {/* STATUS MESSAGE */}

            {statusMessage && (
              <div
                role="status"
                aria-live="polite"
                className={`rounded-lg border p-4 text-sm leading-6 ${
                  statusMessage
                    .toLowerCase()
                    .includes("successfully")
                    ? "border-[#166534] bg-[#14251c] text-[#86efac]"
                    : "border-[#7f1d1d] bg-[#2b181b] text-[#fca5a5]"
                }`}
              >
                {statusMessage}
              </div>
            )}

          </form>

        </div>

        {/* SUPPORT LINKS */}

        <div className="mt-6 rounded-xl border border-[#2d313a] bg-[#1b1e25] p-6">

          <h2 className="mb-2 text-base font-bold">
            Need more information?
          </h2>

          <p className="mb-4 text-sm leading-6 text-[#9ca3af]">
            Learn more about archived vehicle records,
            removal eligibility and processing requirements.
          </p>

          <div className="flex flex-wrap gap-5">

            <Link
              href="/removal-policy"
              className="text-sm font-semibold text-[#f5b942] hover:underline"
            >
              Removal Policy →
            </Link>

            <Link
              href="/faq"
              className="text-sm font-semibold text-[#f5b942] hover:underline"
            >
              Frequently Asked Questions →
            </Link>

          </div>

        </div>

        <div className="mt-7">
          <Link
            href="/"
            className="text-sm font-semibold text-[#9ca3af] hover:text-[#f5b942]"
          >
            ← Return to AutoAuction
          </Link>
        </div>

      </div>
    </main>
  );
}
