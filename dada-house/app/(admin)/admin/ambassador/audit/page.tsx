"use client";
import { useEffect, useState } from "react";
import { History, Loader2 } from "lucide-react";

type Log = {
  id: string; ambassadorId: string | null; actorId: string | null;
  action: string; reason: string | null; createdAt: string;
  ambassador: { firstName: string; lastName: string } | null;
};

export const dynamic = "force-dynamic";

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/ambassador/audit").then(r => r.json()).then(d => setLogs(d.logs ?? [])).finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2 mb-6">
        <History className="w-5 h-5 text-[#1B3FA8]" /> Audit Logs
      </h1>
      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-[#1B3FA8]" /></div>
      ) : (
        <div className="space-y-2">
          {logs.map(l => (
            <div key={l.id} className="bg-white border border-gray-200 rounded-xl px-5 py-3 flex items-center gap-4">
              <div className="flex-1">
                <span className="font-mono text-xs font-bold text-[#1B3FA8]">{l.action}</span>
                {l.ambassador && <span className="text-sm text-gray-700 ml-2">— {l.ambassador.firstName} {l.ambassador.lastName}</span>}
                {l.reason && <p className="text-xs text-gray-500 mt-0.5">{l.reason}</p>}
              </div>
              <span className="text-xs text-gray-400">
                {new Date(l.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>
          ))}
          {logs.length === 0 && <p className="text-center text-gray-400 py-16 text-sm">No audit logs yet.</p>}
        </div>
      )}
    </div>
  );
}
