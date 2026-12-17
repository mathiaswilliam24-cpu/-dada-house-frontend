"use client";

import { useEffect, useState } from "react";
import { Building2, User, Phone, Mail, Globe, Save, CheckCircle } from "lucide-react";

const inputCls = "w-full border border-slate-200 rounded-xl px-4 py-3 text-slate-800 placeholder-slate-400 text-sm focus:outline-none focus:border-[#F97316]/60 bg-white";

export default function PMSettingsPage() {
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [company, setCompany] = useState({
    companyName: "", phone: "", email: "", website: "", address: "", city: "", state: "", zipCode: "",
  });

  useEffect(() => {
    fetch("/api/pm/company")
      .then((r) => r.json())
      .then((d) => { if (d.company) setCompany(d.company); });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/pm/company", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(company),
    });
    setLoading(false);
    if (res.ok) { setSaved(true); setTimeout(() => setSaved(false), 3000); }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black text-[#0A1628]">Company Settings</h1>
        <p className="text-slate-400 text-sm">Update your business information.</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-black text-[#0A1628] flex items-center gap-2 text-sm"><Building2 size={16} className="text-[#F97316]" /> Company Information</h2>
          <div>
            <label className="block text-slate-600 text-xs font-bold mb-1.5">Company Name</label>
            <input value={company.companyName} onChange={(e) => setCompany(c => ({ ...c, companyName: e.target.value }))} className={inputCls} />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-600 text-xs font-bold mb-1.5 flex items-center gap-1"><Phone size={11} className="text-slate-400" /> Phone</label>
              <input type="tel" value={company.phone} onChange={(e) => setCompany(c => ({ ...c, phone: e.target.value }))} className={inputCls} />
            </div>
            <div>
              <label className="block text-slate-600 text-xs font-bold mb-1.5 flex items-center gap-1"><Mail size={11} className="text-slate-400" /> Email</label>
              <input type="email" value={company.email} onChange={(e) => setCompany(c => ({ ...c, email: e.target.value }))} className={inputCls} />
            </div>
          </div>
          <div>
            <label className="block text-slate-600 text-xs font-bold mb-1.5 flex items-center gap-1"><Globe size={11} className="text-slate-400" /> Website</label>
            <input type="url" value={company.website} onChange={(e) => setCompany(c => ({ ...c, website: e.target.value }))} placeholder="https://company.com" className={inputCls} />
          </div>
          <div>
            <label className="block text-slate-600 text-xs font-bold mb-1.5">Address</label>
            <input value={company.address} onChange={(e) => setCompany(c => ({ ...c, address: e.target.value }))} className={inputCls} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-1">
              <label className="block text-slate-600 text-xs font-bold mb-1.5">City</label>
              <input value={company.city} onChange={(e) => setCompany(c => ({ ...c, city: e.target.value }))} className={inputCls} />
            </div>
            <div>
              <label className="block text-slate-600 text-xs font-bold mb-1.5">State</label>
              <input maxLength={2} value={company.state} onChange={(e) => setCompany(c => ({ ...c, state: e.target.value.toUpperCase() }))} className={inputCls} />
            </div>
            <div>
              <label className="block text-slate-600 text-xs font-bold mb-1.5">ZIP</label>
              <input value={company.zipCode} onChange={(e) => setCompany(c => ({ ...c, zipCode: e.target.value }))} className={inputCls} />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex items-center gap-2 bg-[#F97316] hover:bg-[#ea6a0a] disabled:opacity-50 text-white font-black px-6 py-3 rounded-xl text-sm transition-colors"
        >
          {saved ? <><CheckCircle size={15} /> Saved!</> : <><Save size={15} /> {loading ? "Saving…" : "Save Changes"}</>}
        </button>
      </form>
    </div>
  );
}
