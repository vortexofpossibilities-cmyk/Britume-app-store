
import React from "react";

interface Props {
  downloads: number;
  appViews: number;
  sales: number;
  rating: number;
  currency?: string;
}

export default function DeveloperAnalytics({
  downloads,
  appViews,
  sales,
  rating,
  currency = "USD",
}: Props) {
  const stats = [
    { label: "Downloads", value: downloads.toLocaleString() },
    { label: "App views", value: appViews.toLocaleString() },
    { label: "Sales", value: `${currency} ${sales.toFixed(2)}` },
    { label: "Average rating", value: `${rating.toFixed(1)} / 5` },
  ];

  return (
    <section className="rounded-2xl border bg-white p-5">
      <h2 className="mb-4 text-xl font-bold">App Performance</h2>

      <div className="grid grid-cols-2 gap-3">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-xl bg-gray-50 p-4">
            <p className="text-sm text-gray-500">{stat.label}</p>
            <p className="mt-2 text-xl font-bold">{stat.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
