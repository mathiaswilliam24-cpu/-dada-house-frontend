"use client";

import { useEffect, useState } from "react";
import { Users, Mail, Shield } from "lucide-react";

type Member = {
  id: string;
  isOwner: boolean;
  jobTitle: string | null;
  user: { name: string | null; email: string };
};

export default function TeamPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/pm/team")
      .then((r) => r.json())
      .then((d) => { setMembers(d.members ?? []); setLoading(false); });
  }, []);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black text-[#0A1628]">Team Members</h1>
        <p className="text-slate-400 text-sm">People with access to your company portal.</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
        {loading ? (
          <div className="p-6 text-center text-slate-400 text-sm">Loading…</div>
        ) : members.length === 0 ? (
          <div className="p-10 text-center">
            <Users size={32} className="mx-auto text-slate-200 mb-3" />
            <p className="text-slate-400 text-sm">No team members yet.</p>
          </div>
        ) : members.map((m) => (
          <div key={m.id} className="flex items-center gap-4 p-4">
            <div className="w-10 h-10 rounded-full bg-[#F97316]/10 flex items-center justify-center font-black text-[#F97316] text-sm">
              {(m.user.name ?? m.user.email)[0].toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-slate-800 text-sm truncate">{m.user.name ?? "—"}</p>
              <p className="text-slate-400 text-xs flex items-center gap-1 truncate"><Mail size={10} /> {m.user.email}</p>
            </div>
            <div className="flex items-center gap-1.5">
              {m.isOwner && <Shield size={12} className="text-[#F97316]" />}
              <span className="text-xs font-bold bg-slate-100 text-slate-600 px-2 py-1 rounded-lg">
                {m.isOwner ? "Owner" : (m.jobTitle ?? "Member")}
              </span>
            </div>
          </div>
        ))}
      </div>

      <p className="text-slate-400 text-xs text-center">
        To invite new members or manage roles, contact DADA HOUSE support.
      </p>
    </div>
  );
}
