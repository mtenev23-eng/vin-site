
"use client";

import { useEffect, useState } from "react";

type CountdownProps = {
  auctionDate: string | null;
  auctionStatus?: string | null;
  compact?: boolean;
};

export default function AuctionCountdown({
  auctionDate,
  auctionStatus,
  compact = false,
}: CountdownProps) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());

    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  const target = auctionDate
    ? new Date(auctionDate).getTime()
    : null;

  const containerClass = compact
    ? "mt-3 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2"
    : "mb-6 rounded-xl border border-[var(--border)] bg-[var(--background)] p-4";

  if (auctionStatus === "live") {
    return (
      <div className={containerClass}>
        <div className="flex items-center gap-2 text-sm font-bold text-emerald-400">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
          Live auction (reported)
        </div>
      </div>
    );
  }

  if (target === null || !Number.isFinite(target)) {
    return (
      <div className={containerClass}>
        <p className="text-xs font-semibold text-[var(--text-secondary)]">
          Auction date pending
        </p>
      </div>
    );
  }

  if (now === null) {
    return (
      <div className={containerClass}>
        <p className="text-xs text-[var(--text-secondary)]">
          Auction starts in
        </p>
        <p className="mt-1 font-bold text-[var(--accent)]">
          -- : -- : -- : --
        </p>
      </div>
    );
  }

  const remaining = Math.max(
    0,
    Math.ceil((target - now) / 1000)
  );

  if (remaining === 0) {
    return (
      <div className={containerClass}>
        <p className="text-xs font-bold text-[var(--accent)]">
          Auction time passed
        </p>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Awaiting status update
        </p>
      </div>
    );
  }

  const days = Math.floor(remaining / 86400);
  const hours = Math.floor((remaining % 86400) / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);
  const seconds = remaining % 60;

  const pad = (value: number) =>
    String(value).padStart(2, "0");

  const urgent = remaining < 3600;

  const numberClass = urgent
    ? "font-bold tabular-nums text-red-400"
    : "font-bold tabular-nums text-[var(--accent)]";

  if (compact) {
    return (
      <div className={containerClass}>
        <p className="mb-1 text-xs text-[var(--text-secondary)]">
          Auction starts in
        </p>

        <p className={`text-sm ${numberClass}`}>
          {days}d {pad(hours)}h {pad(minutes)}m {pad(seconds)}s
        </p>
      </div>
    );
  }

  const units = [
    { label: "Days", value: days },
    { label: "Hours", value: hours },
    { label: "Min", value: minutes },
    { label: "Sec", value: seconds },
  ];

  return (
    <div className={containerClass}>
      <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
        Auction starts in
      </p>

      <div className="grid grid-cols-4 gap-2">
        {units.map((unit) => (
          <div
            key={unit.label}
            className="min-w-0 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-1 py-3 text-center"
          >
            <div className={`text-xl sm:text-2xl ${numberClass}`}>
              {pad(unit.value)}
            </div>

            <div className="mt-1 text-[10px] uppercase tracking-wide text-[var(--text-secondary)]">
              {unit.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
