
import React from "react";

interface Props {
  usedGB: number;
  totalGB: number;
}

export default function StorageDashboard({ usedGB, totalGB }: Props) {
  const safeTotal = Math.max(0, totalGB);
  const safeUsed = Math.max(0, usedGB);
  const percentage = safeTotal > 0
    ? Math.min(100, (safeUsed / safeTotal) * 100)
    : 0;

  const remaining = Math.max(0, safeTotal - safeUsed);

  return (
    <section className="rounded-2xl border bg-white p-5">
      <h2 className="text-xl font-bold">Storage Management</h2>

      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <p className="text-sm text-gray-500">Storage used</p>
          <p className="text-2xl font-bold">{safeUsed.toFixed(2)} GB</p>
        </div>
        <p className="text-sm text-gray-500">
          of {safeTotal.toFixed(2)} GB
        </p>
      </div>

      <div
        className="mt-4 h-4 overflow-hidden rounded-full bg-gray-100"
        role="progressbar"
        aria-valuenow={Math.round(percentage)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Storage used"
      >
        <div
          className="h-full rounded-full bg-blue-600"
          style={{ width: `${percentage}%` }}
        />
      </div>

      <div className="mt-3 flex justify-between text-sm">
        <span className="text-gray-500">{percentage.toFixed(1)}% used</span>
        <span className="font-semibold">{remaining.toFixed(2)} GB free</span>
      </div>

      {percentage >= 90 && (
        <p className="mt-4 rounded-xl bg-yellow-50 p-3 text-sm text-yellow-800">
          Your storage is almost full. Consider upgrading your plan.
        </p>
      )}
    </section>
  );
}
