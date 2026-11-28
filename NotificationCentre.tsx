
import React, { useState } from "react";

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  date: string;
  read: boolean;
  type: "update" | "purchase" | "system" | "developer";
}

interface Props {
  notifications: AppNotification[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}

export default function NotificationCentre({
  notifications,
  onMarkRead,
  onMarkAllRead,
}: Props) {
  const [filter, setFilter] = useState("all");

  const visible = notifications.filter((item) => {
    if (filter === "unread") return !item.read;
    return true;
  });

  const unreadCount = notifications.filter((item) => !item.read).length;

  return (
    <section className="rounded-2xl border bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Notifications</h2>
          <p className="text-sm text-gray-500">
            {unreadCount} unread notifications
          </p>
        </div>

        <button
          type="button"
          onClick={onMarkAllRead}
          className="text-sm font-semibold text-blue-600"
        >
          Mark all as read
        </button>
      </div>

      <div className="my-4 flex gap-2">
        {["all", "unread"].map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            className={`rounded-full px-4 py-2 text-sm ${
              filter === item ? "bg-blue-600 text-white" : "bg-gray-100"
            }`}
          >
            {item === "all" ? "All" : "Unread"}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {visible.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onMarkRead(item.id)}
            className={`block w-full rounded-xl border p-4 text-left ${
              item.read ? "bg-white" : "border-blue-200 bg-blue-50"
            }`}
          >
            <div className="flex justify-between gap-3">
              <p className="font-semibold">{item.title}</p>
              {!item.read && (
                <span className="text-xs font-semibold text-blue-600">NEW</span>
              )}
            </div>
            <p className="mt-1 text-sm text-gray-600">{item.message}</p>
            <p className="mt-2 text-xs text-gray-400">
              {item.type} · {item.date}
            </p>
          </button>
        ))}

        {visible.length === 0 && (
          <p className="py-5 text-center text-sm text-gray-500">
            No notifications here.
          </p>
        )}
      </div>
    </section>
  );
}
