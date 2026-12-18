"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { ArrowRight, Eye, EyeOff, ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

const BUSINESS_TYPES = [
  { value: "REAL_ESTATE_AGENCY", label: "Real Estate Agency" },
  { value: "PROPERTY_MANAGEMENT_COMPANY", label: "Property Management Co." },
  { value: "INDEPENDENT_PROPERTY_MANAGER", label: "Independent PM" },
  { value: "LANDLORD", label: "Landlord" },
  { value: "REAL_ESTATE_INVESTOR", label: "Investor" },
];

const inputCls =
  "w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/30 text-sm focus:outline-none focus:border-[#F97316]/60 transition-colors";

export default function PMRegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPw, setShowPw] = useState(false);

  const [form, setForm] = useState({
    businessType: "",
    name: "",
    email: "",
    phone: "",
    password: "",
  });

  const set = (k: keyof typeof form, v: string) =>
    setForm((f) => ({ ...f, [k]: v }));

  const isIndividual =
    form.businessType === "LANDLORD" ||
    form.businessType === "INDEPENDENT_PROPERTY_MANAGER";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.businessType) { setError("Please select a business type."); return; }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/pm/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.error === "ALREADY_EXISTS") {
          await signIn("credentials", { email: form.email, password: form.password, redirect: false });
          router.push("/pm-portal");
          return;
        }
        setError(data.error || "Registration failed.");
        return;
      }
      await signIn("credentials", { email: form.email, password: form.password, redirect: false });
      router.push("/pm-portal");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left — background image */}
      <div className="hidden lg:block relative flex-1">
        <Image
          src="/pm/register-bg.png"
          alt="DADA HOUSE Property Management"
          fill
          className="object-cover object-center"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#0A1628]/60" />
      </div>

      {/* Right — form panel */}
      <div className="w-full lg:w-[480px] bg-[#0A1628] flex flex-col justify-center px-8 py-12 lg:px-12">
        <Link
          href="/property-management"
          className="inline-flex items-center gap-2 text-white/50 hover:text-white text-sm mb-8 transition-colors"
        >
          <ArrowLeft size={14} /> Back
        </Link>

        <Image
          src="/pm/brand/logo-officiel.webp"
          alt="DADA HOUSE"
          width={130}
          height={40}
          className="object-contain mb-8"
        />

        <h1 className="text-3xl font-black text-white mb-1">Create Your Account</h1>
        <p className="text-white/50 text-sm mb-8">Free access to the Property Management Portal.</p>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Business type */}
          <div>
            <label className="block text-white/60 text-xs font-semibold uppercase tracking-wider mb-2">
              Business Type *
            </label>
            <div className="flex flex-wrap gap-2">
              {BUSINESS_TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => set("businessType", t.value)}
                  className={cn(
                    "px-3 py-2 rounded-lg border text-xs font-semibold transition-colors",
                    form.businessType === t.value
                      ? "bg-[#F97316] border-[#F97316] text-white"
                      : "bg-white/5 border-white/10 text-white/60 hover:border-white/30 hover:text-white"
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-white/60 text-xs font-semibold uppercase tracking-wider mb-2">
              {isIndividual ? "Full Name *" : "Company Name *"}
            </label>
            <input
              required
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder={isIndividual ? "John Smith" : "ABC Property Management LLC"}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-white/60 text-xs font-semibold uppercase tracking-wider mb-2">Email *</label>
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              placeholder="you@example.com"
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-white/60 text-xs font-semibold uppercase tracking-wider mb-2">Phone *</label>
            <input
              required
              type="tel"
              value={form.phone}
              onChange={(e) => set("phone", e.target.value)}
              placeholder="(910) 555-0100"
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-white/60 text-xs font-semibold uppercase tracking-wider mb-2">Password *</label>
            <div className="relative">
              <input
                required
                type={showPw ? "text" : "password"}
                value={form.password}
                onChange={(e) => set("password", e.target.value)}
                placeholder="Min. 8 characters"
                minLength={8}
                className={cn(inputCls, "pr-10")}
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70"
              >
                {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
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
            disabled={loading || !form.businessType || !form.name || !form.email || !form.phone || form.password.length < 8}
            className={cn(
              buttonVariants(),
              "w-full bg-[#F97316] hover:bg-[#ea6a0a] disabled:opacity-40 disabled:cursor-not-allowed text-white font-black py-4 rounded-xl justify-center text-base"
            )}
          >
            {loading ? "Creating Account…" : "Create Account & Enter Portal"}
            {!loading && <ArrowRight size={16} className="ml-2" />}
          </button>

          <p className="text-center text-white/40 text-xs">
            Already have an account?{" "}
            <Link href="/property-management/login" className="text-[#F97316] hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
