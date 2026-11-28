
import React from "react";

export interface BillingRecord {
  id: string;
  description: string;
  amount: number;
  currency: string;
  date: string;
  status: "paid" | "pending" | "failed" | "refunded";
}

interface Props {
  records: BillingRecord[];
}

export default function BillingHistory({ records }: Props) {
  return (
    <section className="rounded-2xl border bg-white p-5">
      <h2 className="mb-4 text-xl font-bold">Billing History</h2>

      {records.length === 0 ? (
        <p className="text-sm text-gray-500">
          No billing records yet.
        </p>
      ) : (
        <div className="space-y-3">
          {records.map((record) => (
            <div
              key={record.id}
              className="flex flex-wrap items-center justify-between gap-3 border-b pb-3"
            >
              <div>
                <p className="font-semibold">{record.description}</p>
                <p className="text-xs text-gray-500">{record.date}</p>
                <p className="mt-1 text-sm">
                  {record.currency} {record.amount.toFixed(2)}
                </p>
              </div>

              <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold">
                {record.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
