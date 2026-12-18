"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle, Loader2, MailX } from "lucide-react";
import Link from "next/link";

function UnsubscribeForm() {
  const params = useSearchParams();
  const emailParam = params.get("email") ?? "";
  const [email, setEmail] = useState(emailParam);
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit() {
    setStatus("loading");
    try {
      const res = await fetch("/api/mkt/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok) { setStatus("done"); setMessage(data.message ?? "You have been unsubscribed."); }
      else { setStatus("error"); setMessage(data.error ?? "Something went wrong."); }
    } catch {
      setStatus("error");
      setMessage("Network error. Please try again.");
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-md w-full text-center shadow-sm">
        {status === "done" ? (
          <>
            <CheckCircle size={48} className="text-green-500 mx-auto mb-4" />
            <h1 className="text-2xl font-black text-[#0A1628] mb-2">Unsubscribed</h1>
            <p className="text-slate-500 text-sm">{message}</p>
            <p className="text-xs text-slate-400 mt-4">You will no longer receive marketing emails from DADA HOUSE. This may take up to 24 hours to take effect across all systems.</p>
            <Link href="/" className="mt-6 inline-block text-sm text-[#F97316] hover:underline">Return to homepage</Link>
          </>
        ) : (
          <>
            <MailX size={48} className="text-[#F97316] mx-auto mb-4" />
            <h1 className="text-2xl font-black text-[#0A1628] mb-2">Unsubscribe</h1>
            <p className="text-slate-500 text-sm mb-6">Enter your email address to unsubscribe from all DADA HOUSE marketing emails.</p>
            {status === "error" && (
              <p className="text-red-500 text-sm mb-3 bg-red-50 border border-red-100 rounded-xl px-3 py-2">{message}</p>
            )}
            <input value={email} onChange={e => setEmail(e.target.value)}
              type="email" placeholder="your@email.com"
              className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm mb-3 focus:outline-none focus:border-[#F97316]" />
            <button onClick={submit} disabled={status === "loading" || !email}
              className="w-full bg-[#0A1628] hover:bg-[#0d1f38] disabled:opacity-40 text-white font-bold py-3 rounded-xl text-sm flex items-center justify-center gap-2">
              {status === "loading" ? <Loader2 size={16} className="animate-spin" /> : <MailX size={16} />}
              Unsubscribe me
            </button>
            <p className="text-xs text-slate-400 mt-4">In compliance with CAN-SPAM. You can re-subscribe at any time by contacting us.</p>
          </>
        )}
      </div>
    </div>
  );
}

export default function UnsubscribePage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin w-6 h-6 text-[#F97316]" /></div>}>
      <UnsubscribeForm />
    </Suspense>
  );
}
