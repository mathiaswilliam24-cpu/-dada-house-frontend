"use client";

import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle, XCircle, Mail, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

function VerifyContent() {
  const params = useSearchParams();
  const success = params.get("success") === "1";
  const error = params.get("error");
  const email = params.get("email");

  return (
    <div className="min-h-screen bg-[#0A1628] flex items-center justify-center px-4 py-20">
      <div className="max-w-md w-full text-center">
        <Image src="/pm/brand/logo-officiel.webp" alt="DADA HOUSE" width={160} height={48} className="object-contain mx-auto mb-10" />

        {success ? (
          <>
            <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle size={40} className="text-green-400" />
            </div>
            <h1 className="text-3xl font-black text-white mb-3">Email Verified!</h1>
            <p className="text-white/60 mb-8 leading-relaxed">
              Your DADA HOUSE Property Management account is now active. You can sign in to your portal.
            </p>
            <Link href="/property-management/login" className={cn(buttonVariants(), "bg-[#F97316] hover:bg-[#ea6a0a] text-white font-black px-8 py-4 rounded-xl")}>
              Sign In to Your Portal
              <ArrowRight size={16} className="ml-2" />
            </Link>
          </>
        ) : error === "expired" ? (
          <>
            <div className="w-20 h-20 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <XCircle size={40} className="text-amber-400" />
            </div>
            <h1 className="text-3xl font-black text-white mb-3">Link Expired</h1>
            <p className="text-white/60 mb-8">
              This verification link has expired. Please register again to receive a new link.
            </p>
            <Link href="/property-management/register" className={cn(buttonVariants(), "bg-[#F97316] hover:bg-[#ea6a0a] text-white font-black px-8 py-4 rounded-xl")}>
              Register Again
            </Link>
          </>
        ) : error === "invalid" ? (
          <>
            <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <XCircle size={40} className="text-red-400" />
            </div>
            <h1 className="text-3xl font-black text-white mb-3">Invalid Link</h1>
            <p className="text-white/60 mb-8">
              This verification link is invalid. Please check your email or register again.
            </p>
            <Link href="/property-management/register" className={cn(buttonVariants(), "bg-[#F97316] hover:bg-[#ea6a0a] text-white font-black px-8 py-4 rounded-xl")}>
              Go to Registration
            </Link>
          </>
        ) : (
          <>
            <div className="w-20 h-20 bg-[#F97316]/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Mail size={40} className="text-[#F97316]" />
            </div>
            <h1 className="text-3xl font-black text-white mb-3">Check Your Email</h1>
            <p className="text-white/60 mb-4 leading-relaxed">
              We sent a verification link to{" "}
              {email ? <strong className="text-white">{email}</strong> : "your email address"}.
            </p>
            <p className="text-white/40 text-sm mb-8">
              Click the link in the email to activate your account. The link expires in 24 hours.
            </p>
            <p className="text-white/40 text-xs">
              Didn&apos;t receive the email? Check your spam folder or{" "}
              <Link href="/property-management/register" className="text-[#F97316] hover:underline">register again</Link>.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0A1628]" />}>
      <VerifyContent />
    </Suspense>
  );
}
