
import React from "react";
import PurchaseHistory, { Purchase } from "./PurchaseHistory";
import DeveloperEarnings from "./DeveloperEarnings";

interface PaymentDashboardProps {
  purchases: Purchase[];
  totalSales: number;
  currency?: string;
}

export default function PaymentDashboard({
  purchases,
  totalSales,
  currency = "USD",
}: PaymentDashboardProps) {
  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4">
      <header>
        <p className="text-sm font-semibold text-blue-600">
          BRITUME
        </p>
        <h1 className="text-3xl font-bold">Payments Centre</h1>
        <p className="text-sm text-gray-500">
          Track purchases and developer earnings.
        </p>
      </header>

      <DeveloperEarnings
        totalSales={totalSales}
        currency={currency}
      />

      <PurchaseHistory purchases={purchases} />
    </main>
  );
}
