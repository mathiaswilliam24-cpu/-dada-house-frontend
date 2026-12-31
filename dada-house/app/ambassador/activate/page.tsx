"use client";
import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function ActivateForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [info, setInfo] = useState<{ firstName: string; lastName: string; email: string } | null>(null);
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!token) { setError("Missing activation token"); return; }
    fetch(`/api/ambassador/activate?token=${encodeURIComponent(token)}`)
      .then(r => r.json())
      .then(d => { if (d.error) setError(d.error); else setInfo(d); })
      .catch(() => setError("Failed to load activation info"));
  }, [token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) { setError("Password must be at least 8 characters"); return; }
    if (password !== confirm) { setError("Passwords do not match"); return; }
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/ambassador/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Activation failed"); return; }
      setDone(true);
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="text-center space-y-4">
        <div className="text-5xl">🎉</div>
        <h2 className="text-xl font-bold text-gray-800">Account Activated!</h2>
        <p className="text-gray-600">Your ambassador account is ready. Log in to access your portal.</p>
        <Link href="/auth/login" className="inline-block bg-orange-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-orange-700">
          Go to Login
        </Link>
      </div>
    );
  }

  if (!token) {
    return <p className="text-red-600">No activation token. Check your invitation link.</p>;
  }

  if (!info && !error) {
    return <p className="text-gray-500 animate-pulse">Verifying your invitation…</p>;
  }

  return (
    <>
      {error && <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm">{error}</div>}
      {info && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
            <input value={`${info.firstName} ${info.lastName ?? ""}`.trim()} readOnly
              className="w-full border rounded-lg px-3 py-2 bg-gray-50 text-gray-500 cursor-not-allowed" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input value={info.email} readOnly
              className="w-full border rounded-lg px-3 py-2 bg-gray-50 text-gray-500 cursor-not-allowed" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Create Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={8}
              placeholder="At least 8 characters"
              className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
            <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} required
              placeholder="Re-enter your password"
              className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400" />
          </div>
          <button type="submit" disabled={loading}
            className="w-full bg-orange-600 text-white py-2.5 rounded-lg font-medium hover:bg-orange-700 disabled:opacity-60">
            {loading ? "Activating…" : "Activate My Account"}
          </button>
        </form>
      )}
    </>
  );
}

export default function ActivatePage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="text-3xl font-bold text-orange-600 mb-1">DADA HOUSE</div>
          <h1 className="text-xl font-semibold text-gray-800">Activate Your Ambassador Account</h1>
          <p className="text-sm text-gray-500 mt-1">Create a password to access your ambassador portal</p>
        </div>
        <Suspense fallback={<p className="text-gray-500 text-sm animate-pulse">Loading…</p>}>
          <ActivateForm />
        </Suspense>
      </div>
    </div>
  );
}
