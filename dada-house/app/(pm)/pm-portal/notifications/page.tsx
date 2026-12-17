"use client";

import { useEffect, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";

type Notification = {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/pm/notifications")
      .then((r) => r.json())
      .then((d) => { setNotifications(d.notifications ?? []); setLoading(false); });
  }, []);

  async function markAllRead() {
    await fetch("/api/pm/notifications", { method: "PATCH" });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  const unread = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-[#0A1628]">Notifications</h1>
          {unread > 0 && <p className="text-slate-400 text-sm">{unread} unread</p>}
        </div>
        {unread > 0 && (
          <button onClick={markAllRead} className="flex items-center gap-1.5 text-xs font-bold text-[#F97316] hover:underline">
            <CheckCheck size={14} /> Mark all read
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
        {loading ? (
          <div className="p-6 text-center text-slate-400 text-sm">Loading…</div>
        ) : notifications.length === 0 ? (
          <div className="p-10 text-center">
            <Bell size={32} className="mx-auto text-slate-200 mb-3" />
            <p className="text-slate-400 text-sm">No notifications yet.</p>
          </div>
        ) : notifications.map((n) => (
          <div key={n.id} className={`flex items-start gap-3 p-4 ${!n.isRead ? "bg-orange-50/40" : ""}`}>
            {!n.isRead && <div className="mt-1.5 w-2 h-2 rounded-full bg-[#F97316] shrink-0" />}
            {n.isRead && <div className="mt-1.5 w-2 h-2 rounded-full bg-transparent shrink-0" />}
            <div className="flex-1 min-w-0">
              <p className="font-bold text-slate-800 text-sm">{n.title}</p>
              <p className="text-slate-500 text-xs mt-0.5">{n.message}</p>
              <p className="text-slate-300 text-xs mt-1">{new Date(n.createdAt).toLocaleString()}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
