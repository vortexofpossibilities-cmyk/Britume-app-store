
import React from "react";

interface AdminStatsProps {
  totalUsers: number;
  totalDevelopers: number;
  totalApps: number;
  pendingApps: number;
}

export default function AdminStats({
  totalUsers,
  totalDevelopers,
  totalApps,
  pendingApps,
}: AdminStatsProps) {
  const stats = [
    { label: "Total users", value: totalUsers },
    { label: "Developers", value: totalDevelopers },
    { label: "Published apps", value: totalApps },
    { label: "Pending reviews", value: pendingApps },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="rounded-2xl border bg-white p-4"
        >
          <p className="text-sm text-gray-500">{stat.label}</p>
          <p className="mt-2 text-2xl font-bold">
            {stat.value}
          </p>
        </div>
      ))}
    </div>
  );
}
