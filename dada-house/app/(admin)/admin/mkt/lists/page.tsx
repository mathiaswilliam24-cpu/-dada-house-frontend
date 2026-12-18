"use client";
import { useEffect, useState, useCallback } from "react";
import { Layers, Plus, X, Loader2, Users2 } from "lucide-react";

type List = { id: string; name: string; description?: string; createdAt: string; _count: { members: number } };

export default function ListsPage() {
  const [lists, setLists] = useState<List[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/admin/mkt/lists");
    const d = await res.json();
    setLists(d.lists ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function create() {
    if (!name.trim()) return;
    setSaving(true);
    await fetch("/api/admin/mkt/lists", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
    setName(""); setShowNew(false);
    await load();
    setSaving(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-[#0A1628]">Contact Lists</h1>
          <p className="text-slate-400 text-sm mt-0.5">Static lists — created automatically on import or manually here</p>
        </div>
        <button onClick={() => setShowNew(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#F97316] text-white text-sm font-black rounded-xl hover:bg-orange-600">
          <Plus size={16} /> New List
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-5 h-5 animate-spin text-[#F97316]" /></div>
      ) : lists.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center">
          <Layers className="w-10 h-10 text-slate-200 mx-auto mb-3" />
          <p className="font-bold text-slate-500">No lists yet</p>
          <p className="text-sm text-slate-400 mt-1">Lists are created automatically when you import contacts</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          {lists.map((l, i) => (
            <div key={l.id} className={`flex items-center justify-between p-5 ${i < lists.length - 1 ? "border-b border-slate-100" : ""}`}>
              <div>
                <p className="font-semibold text-[#0A1628]">{l.name}</p>
                {l.description && <p className="text-xs text-slate-400 mt-0.5">{l.description}</p>}
              </div>
              <div className="flex items-center gap-2 text-slate-500">
                <Users2 size={14} />
                <span className="font-bold text-[#0A1628]">{l._count.members.toLocaleString()}</span>
                <span className="text-xs text-slate-400">contacts</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showNew && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-black text-[#0A1628]">New Contact List</h2>
              <button onClick={() => setShowNew(false)} className="p-2 hover:bg-slate-100 rounded-lg"><X size={18} className="text-slate-400" /></button>
            </div>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="List name"
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#F97316]" />
            <div className="flex gap-3">
              <button onClick={() => setShowNew(false)} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
              <button onClick={create} disabled={saving || !name.trim()}
                className="flex-1 py-2.5 bg-[#F97316] text-white rounded-xl text-sm font-black hover:bg-orange-600 disabled:opacity-50">
                {saving ? <Loader2 size={15} className="animate-spin mx-auto" /> : "Create List"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
