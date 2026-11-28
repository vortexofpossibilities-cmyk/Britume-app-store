
import React from "react";

interface DeveloperEarningsProps {
  totalSales: number;
  currency?: string;
  platformFeeRate?: number;
}

export default function DeveloperEarnings({
  totalSales,
  currency = "USD",
  platformFeeRate = 0.09,
}: DeveloperEarningsProps) {
  const safeSales = Math.max(0, totalSales);
  const feeRate = Math.min(1, Math.max(0, platformFeeRate));

  const britumeFee = safeSales * feeRate;
  const developerEarnings = safeSales - britumeFee;

  const money = (amount: number) =>
    `${currency} ${amount.toFixed(2)}`;

  return (
    <section className="rounded-2xl border bg-white p-5">
      <h2 className="text-xl font-bold">Developer Earnings</h2>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-gray-50 p-4">
          <p className="text-sm text-gray-500">Total sales</p>
          <p className="text-xl font-bold">{money(safeSales)}</p>
        </div>

        <div className="rounded-xl bg-gray-50 p-4">
          <p className="text-sm text-gray-500">BRITUME fee</p>
          <p className="text-xl font-bold">{money(britumeFee)}</p>
          <p className="text-xs text-gray-500">
            {(feeRate * 100).toFixed(1)}%
          </p>
        </div>

        <div className="rounded-xl bg-blue-50 p-4">
          <p className="text-sm text-gray-500">Developer earnings</p>
          <p className="text-xl font-bold text-blue-700">
            {money(developerEarnings)}
          </p>
        </div>
      </div>

      <p className="mt-4 text-xs text-gray-500">
        These are calculated figures, not confirmed payouts.
        Actual payouts require verified payment records.
      </p>
    </section>
  );
}
