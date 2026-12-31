"use client";
import { useEffect, useState } from "react";
import { Copy, Check, MousePointerClick, Users } from "lucide-react";

type Link = { id: string; code: string; label: string | null; status: string; totalClicks: number; totalRegistrations: number; createdAt: string };

export default function AmbassadorLinksPage() {
  const [links, setLinks] = useState<Link[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/ambassador/portal?section=links")
      .then(r => r.json())
      .then(d => { if (d.error) setError(d.error); else setLinks(d.links); })
      .catch(() => setError("Failed to load links"))
      .finally(() => setLoading(false));
  }, []);

  function copyLink(id: string, url: string) {
    navigator.clipboard.writeText(url).catch(() => {});
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  }

  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";

  if (loading) return <div className="animate-pulse text-gray-500 text-sm p-4">Loading…</div>;
  if (error) return <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl">{error}</div>;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">My Referral Links</h1>
        <p className="text-sm text-gray-500 mt-0.5">Share these links to refer new DADA HOUSE customers</p>
      </div>

      {links.length === 0 ? (
        <div className="bg-white rounded-xl border p-8 text-center text-gray-500">
          No referral links yet. Contact your program manager to get started.
        </div>
      ) : (
        <div className="space-y-3">
          {links.map(link => {
            const url = `${baseUrl}/rewards/${link.code}`;
            return (
              <div key={link.id} className={`bg-white rounded-xl border p-5 ${link.status !== "ACTIVE" ? "opacity-60" : ""}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-sm font-semibold text-orange-700 bg-orange-50 px-2 py-0.5 rounded">{link.code}</span>
                      {link.status !== "ACTIVE" && <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded">Inactive</span>}
                    </div>
                    <p className="text-xs text-gray-500 truncate break-all">{url}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                      <span className="flex items-center gap-1"><MousePointerClick className="w-3.5 h-3.5" />{link.totalClicks} clicks</span>
                      <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" />{link.totalRegistrations} registrations</span>
                      <span>Created {new Date(link.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => copyLink(link.id, url)}
                    className="shrink-0 flex items-center gap-1.5 px-3 py-2 bg-orange-600 text-white rounded-lg text-sm hover:bg-orange-700 transition-colors"
                  >
                    {copied === link.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copied === link.id ? "Copied!" : "Copy Link"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
