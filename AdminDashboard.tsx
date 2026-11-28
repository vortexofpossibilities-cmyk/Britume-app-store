
import React from "react";
import AdminStats from "./AdminStats";
import AppReviewPanel, {
  AppSubmission,
} from "./AppReviewPanel";
import UserManagementPanel, {
  ManagedUser,
} from "./UserManagementPanel";

interface AdminDashboardProps {
  totalUsers: number;
  totalDevelopers: number;
  totalApps: number;
  submissions: AppSubmission[];
  users: ManagedUser[];
  onApproveApp: (id: string) => void;
  onRejectApp: (id: string) => void;
  onUserStatusChange: (
    userId: string,
    status: "active" | "suspended"
  ) => void;
}

export default function AdminDashboard({
  totalUsers,
  totalDevelopers,
  totalApps,
  submissions,
  users,
  onApproveApp,
  onRejectApp,
  onUserStatusChange,
}: AdminDashboardProps) {
  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4">
      <header>
        <p className="text-sm font-semibold tracking-widest text-blue-600">
          BRITUME ADMINISTRATION
        </p>

        <h1 className="text-3xl font-bold">
          Admin Dashboard
        </h1>

        <p className="text-sm text-gray-500">
          Monitor the marketplace and manage submissions.
        </p>
      </header>

      <AdminStats
        totalUsers={totalUsers}
        totalDevelopers={totalDevelopers}
        totalApps={totalApps}
        pendingApps={submissions.length}
      />

      <AppReviewPanel
        submissions={submissions}
        onApprove={onApproveApp}
        onReject={onRejectApp}
      />

      <UserManagementPanel
        users={users}
        onStatusChange={onUserStatusChange}
      />
    </main>
  );
}
