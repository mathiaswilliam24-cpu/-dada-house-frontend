"use client";

import { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Mail, Lock, Eye, EyeOff, ArrowRight, ArrowLeft, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

function LoginForm() {
  const router = useRouter();
  const callbackUrl = useSearchParams().get("callbackUrl") || "/pm-portal";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
      callbackUrl,
    });
    if (result?.error) {
      setError("Invalid email or password.");
      setLoading(false);
    } else {
      router.push(callbackUrl);
    }
  }

  return (
    <div className="min-h-screen bg-[#0A1628] flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-[420px] flex-col justify-between p-10 relative overflow-hidden flex-shrink-0">
        <div className="absolute inset-0">
          <Image src="/pm/workflow-concept.webp" alt="" fill className="object-cover opacity-20" />
          <div className="absolute inset-0 bg-[#0A1628]/70" />
        </div>
        <div className="relative">
          <Link href="/property-management" className="inline-flex items-center gap-2 text-white/60 hover:text-white text-sm mb-10 transition-colors">
            <ArrowLeft size={14} /> Back to Property Management
          </Link>
          <Image src="/pm/brand/logo-officiel.webp" alt="DADA HOUSE" width={160} height={48} className="object-contain mb-8" />
          <h2 className="text-3xl font-black text-white mb-3">Property Manager Portal</h2>
          <p className="text-white/60 leading-relaxed">
            Sign in to manage your properties, track jobs, and access your documents.
          </p>
        </div>
        <div className="relative space-y-3">
          {["Manage unlimited properties", "Track jobs in real time", "Access photos & reports", "Download invoices anytime"].map((f) => (
            <div key={f} className="flex items-center gap-2 text-white/70 text-sm">
              <CheckCircle size={14} className="text-[#F97316]" /> {f}
            </div>
          ))}
        </div>
        <div className="relative">
          <Image src="/pm/technicians/technicien-blanc.webp" alt="Technician" width={200} height={300} className="object-contain mx-auto" />
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-md">
          {/* Mobile back */}
          <Link href="/property-management" className="lg:hidden inline-flex items-center gap-2 text-white/60 hover:text-white text-sm mb-8">
            <ArrowLeft size={14} /> Back
          </Link>

          <Image src="/pm/brand/logo-officiel.webp" alt="DADA HOUSE" width={140} height={42} className="object-contain lg:hidden mb-8" />

          <h1 className="text-3xl font-black text-white mb-2">Welcome back</h1>
          <p className="text-white/50 text-sm mb-8">Sign in to your Property Management Portal</p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-white/70 text-sm font-semibold mb-2 flex items-center gap-1.5">
                <Mail size={14} className="text-[#F97316]" /> Email Address
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="john@company.com"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 text-white placeholder-white/30 text-sm focus:outline-none focus:border-[#F97316]/60 transition-colors"
              />
            </div>

            <div>
              <label className="block text-white/70 text-sm font-semibold mb-2 flex items-center gap-1.5">
                <Lock size={14} className="text-[#F97316]" /> Password
              </label>
              <div className="relative">
                <input
                  required
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Your password"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 pr-11 text-white placeholder-white/30 text-sm focus:outline-none focus:border-[#F97316]/60 transition-colors"
                />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70">
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-red-400 text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className={cn(buttonVariants(), "w-full bg-[#F97316] hover:bg-[#ea6a0a] disabled:opacity-50 text-white font-black py-4 rounded-xl justify-center text-base")}
            >
              {loading ? "Signing in…" : "Sign In to Portal"}
              {!loading && <ArrowRight size={16} className="ml-2" />}
            </button>
          </form>

          <p className="text-center text-white/40 text-xs mt-6">
            Don&apos;t have an account?{" "}
            <Link href="/property-management/register" className="text-[#F97316] hover:underline font-semibold">
              Create a free business account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function PMLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0A1628]" />}>
      <LoginForm />
    </Suspense>
  );
}
