
import React from "react";

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: "user" | "developer" | "admin";
  status: "active" | "suspended";
}

interface UserManagementPanelProps {
  users: ManagedUser[];
  onStatusChange: (
    userId: string,
    status: "active" | "suspended"
  ) => void;
}

export default function UserManagementPanel({
  users,
  onStatusChange,
}: UserManagementPanelProps) {
  return (
    <section className="rounded-2xl border bg-white p-5">
      <h2 className="mb-4 text-xl font-bold">User Management</h2>

      {users.length === 0 ? (
        <p className="text-sm text-gray-500">
          No users available.
        </p>
      ) : (
        <div className="space-y-3">
          {users.map((user) => (
            <div
              key={user.id}
              className="flex flex-wrap items-center justify-between gap-3 border-b pb-3"
            >
              <div>
                <p className="font-semibold">{user.name}</p>
                <p className="text-sm text-gray-500">
                  {user.email}
                </p>
                <p className="text-xs text-gray-400">
                  {user.role} · {user.status}
                </p>
              </div>

              {user.role !== "admin" && (
                <button
                  type="button"
                  onClick={() =>
                    onStatusChange(
                      user.id,
                      user.status === "active"
                        ? "suspended"
                        : "active"
                    )
                  }
                  className="rounded-lg border px-3 py-2 text-sm font-semibold"
                >
                  {user.status === "active"
                    ? "Suspend"
                    : "Reactivate"}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
