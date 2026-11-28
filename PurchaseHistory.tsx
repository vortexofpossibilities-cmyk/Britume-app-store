
import React from "react";

export interface Purchase {
  id: string;
  appName: string;
  amount: number;
  currency: string;
  date: string;
  status: "completed" | "pending" | "failed" | "refunded";
}

interface PurchaseHistoryProps {
  purchases: Purchase[];
}

export default function PurchaseHistory({
  purchases,
}: PurchaseHistoryProps) {
  return (
    <section className="rounded-2xl border bg-white p-5">
      <h2 className="mb-4 text-xl font-bold">Purchase History</h2>

      {purchases.length === 0 ? (
        <p className="text-sm text-gray-500">
          You haven't made any purchases yet.
        </p>
      ) : (
        <div className="space-y-3">
          {purchases.map((purchase) => (
            <div
              key={purchase.id}
              className="flex flex-wrap items-center justify-between gap-3 border-b pb-3"
            >
              <div>
                <p className="font-semibold">{purchase.appName}</p>
                <p className="text-xs text-gray-500">
                  {purchase.date}
                </p>
                <p className="text-sm">
                  {purchase.currency} {purchase.amount.toFixed(2)}
                </p>
              </div>

              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  purchase.status === "completed"
                    ? "bg-green-100 text-green-700"
                    : purchase.status === "failed"
                    ? "bg-red-100 text-red-700"
                    : "bg-yellow-100 text-yellow-700"
                }`}
              >
                {purchase.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
