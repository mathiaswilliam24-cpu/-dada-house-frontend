"use client";

import { useState, useRef, Suspense, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { appointmentSchema, type AppointmentInput } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import {
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  Calendar,
  Phone,
  Clock,
  AlertCircle,
  Loader2,
  Paperclip,
  X,
  Video,
  ImageIcon,
} from "lucide-react";
import { ALL_SLOTS } from "@/lib/slots";
import { useUploadThing } from "@/lib/uploadthing-components";

const services = [
  { label: "Air Conditioning", emoji: "❄️", color: "border-cyan-500/40 hover:border-cyan-400" },
  { label: "Heating", emoji: "🔥", color: "border-orange-500/40 hover:border-orange-400" },
  { label: "Remodeling", emoji: "🏠", color: "border-purple-500/40 hover:border-purple-400" },
  { label: "Painting", emoji: "🎨", color: "border-pink-500/40 hover:border-pink-400" },
  { label: "HVAC Maintenance Plan", emoji: "🛡️", color: "border-cyan-500/40 hover:border-cyan-400", badge: "$199/yr" },
  { label: "Home Maintenance Plan", emoji: "🏡", color: "border-green-500/40 hover:border-green-400", badge: "$389/yr" },
  { label: "Exterior Cleaning Plan", emoji: "🚿", color: "border-orange-500/40 hover:border-orange-400", badge: "$199 flat" },
  { label: "Rental Make-Ready", emoji: "🏠", color: "border-teal-500/40 hover:border-teal-400", badge: "$879 flat" },
  { label: "Handyman", emoji: "🔨", color: "border-yellow-500/40 hover:border-yellow-400" },
  { label: "Air Duct Cleaning", emoji: "💨", color: "border-slate-500/40 hover:border-slate-400" },
  { label: "Gutter Cleaning", emoji: "🍂", color: "border-green-500/40 hover:border-green-400" },
  { label: "Driveway Cleaning", emoji: "🚗", color: "border-gray-500/40 hover:border-gray-400" },
];

function StepIndicator({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-2 mb-8">
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} className="flex items-center gap-2">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black transition-all ${
              i < current
                ? "bg-[#F7921A] text-white"
                : i === current
                ? "bg-[#F7921A] text-white ring-4 ring-[#F7921A]/20"
                : "bg-[#1A3490] text-slate-500"
            }`}
          >
            {i < current ? <CheckCircle size={14} /> : i + 1}
          </div>
          {i < total - 1 && (
            <div
              className={`flex-1 h-0.5 w-8 transition-colors ${
                i < current ? "bg-[#F7921A]" : "bg-[#1A3490]"
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );
}

function BookingFormInner() {
  const searchParams = useSearchParams();
  const [step, setStep] = useState(0);
  const [isDiagnostic, setIsDiagnostic] = useState(false);
  const [success, setSuccess] = useState<{ number: string; diagnosticPaymentUrl?: string } | null>(null);
  const [submitError, setSubmitError] = useState("");
  const [smsConsent, setSmsConsent] = useState(false);
  const [confirmReady, setConfirmReady] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const submitLockedUntil = useRef(0);

  // Referral code: from URL ?ref= param, persisted in localStorage
  const referralCode = useRef<string | null>(null);
  useEffect(() => {
    const fromUrl = searchParams.get("ref");
    if (fromUrl) {
      localStorage.setItem("dada_ref", fromUrl);
      referralCode.current = fromUrl;
    } else {
      referralCode.current = localStorage.getItem("dada_ref");
    }
  }, [searchParams]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    getValues,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<AppointmentInput>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: {
      service: "",
      city: "Houston",
      zipCode: "",
      photos: [],
    },
  });

  // Availability state
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [slotUnavailable, setSlotUnavailable] = useState(false);
  const [availableSlots, setAvailableSlots] = useState<string[]>(ALL_SLOTS);
  const [slotsLoaded, setSlotsLoaded] = useState(false);

  // Media upload state
  const [uploadedFiles, setUploadedFiles] = useState<{ url: string; name: string; type: string }[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { startUpload } = useUploadThing("appointmentPhotos", {
    onClientUploadComplete: (res) => {
      const newFiles = res.map((f) => ({ url: f.url, name: f.name, type: f.type }));
      setUploadedFiles((prev) => {
        const updated = [...prev, ...newFiles];
        setValue("photos", updated.map((f) => f.url));
        return updated;
      });
      setIsUploading(false);
    },
    onUploadError: () => {
      setIsUploading(false);
    },
  });

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setIsUploading(true);
    await startUpload(files);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeFile = (url: string) => {
    setUploadedFiles((prev) => {
      const updated = prev.filter((f) => f.url !== url);
      setValue("photos", updated.map((f) => f.url));
      return updated;
    });
  };

  const selectedService = watch("service");
  const selectedTime = watch("preferredTime");
  const selectedDate = watch("preferredDate");

  // Load available slots whenever date changes (passes service + address so dispatch uses correct zone + job type)
  const loadSlots = useCallback(async (date: string, service: string, address?: string, city?: string) => {
    if (!date) return;
    setSlotsLoaded(false);
    setAvailableSlots(ALL_SLOTS);
    try {
      const params = new URLSearchParams({ date });
      if (service) params.set("service", service);
      if (address) params.set("address", address);
      if (city) params.set("city", city);
      const res = await fetch(`/api/availability?${params}`);
      const data = await res.json();
      setAvailableSlots(data.availableSlots ?? ALL_SLOTS);
    } catch {
      setAvailableSlots(ALL_SLOTS);
    } finally {
      setSlotsLoaded(true);
    }
  }, []);

  // Reset diagnostic flag when service changes to a non-HVAC service
  useEffect(() => {
    if (!["Air Conditioning", "Heating"].includes(selectedService)) {
      setIsDiagnostic(false);
    }
  }, [selectedService]);

  useEffect(() => {
    if (selectedDate) {
      loadSlots(selectedDate, selectedService, getValues("address"), getValues("city"));
      // Reset time if date changes
      setValue("preferredTime", "");
      setSlotUnavailable(false);
    }
  }, [selectedDate, selectedService, loadSlots, setValue, getValues]);

  // Check specific slot when user selects one
  const handleSlotSelect = async (slot: string) => {
    setSlotUnavailable(false);
    if (!selectedDate) {
      setValue("preferredTime", slot);
      return;
    }
    setCheckingAvailability(true);
    try {
      const params = new URLSearchParams({ date: selectedDate, slot });
      if (selectedService) params.set("service", selectedService);
      const addr = getValues("address");
      const city = getValues("city");
      if (addr) params.set("address", addr);
      if (city) params.set("city", city);
      const res = await fetch(`/api/availability?${params}`);
      const data = await res.json();
      if (data.available === false) {
        setSlotUnavailable(true);
        setAvailableSlots(data.availableSlots ?? []);
        setValue("preferredTime", "");
      } else {
        setValue("preferredTime", slot);
        setSlotUnavailable(false);
      }
    } catch {
      setValue("preferredTime", slot);
    } finally {
      setCheckingAvailability(false);
    }
  };

  const nextStep = async () => {
    let valid = false;
    if (step === 0) {
      valid = await trigger("service");
    } else if (step === 1) {
      valid = await trigger(["name", "phone", "email", "address", "city", "zipCode"]);
    } else if (step === 2) {
      valid = true;
    }
    if (valid) {
      const next = step + 1;
      setStep(next);
      setConfirmReady(false);
      setCountdown(0);
      window.scrollTo(0, 0); // instant — no scroll animation to delay ghost clicks
      if (next === 3) {
        const DELAY = 4000;
        submitLockedUntil.current = Date.now() + DELAY;
        let remaining = 4;
        setCountdown(remaining);
        const iv = setInterval(() => {
          remaining -= 1;
          if (remaining <= 0) {
            clearInterval(iv);
            setCountdown(0);
            setConfirmReady(true);
          } else {
            setCountdown(remaining);
          }
        }, 1000);
      }
    }
  };

  const onSubmit = async (data: AppointmentInput) => {
    if (Date.now() < submitLockedUntil.current) return;
    setSubmitError("");
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, smsConsent, ...(isDiagnostic ? { diagnosticFee: 89 } : {}), leadSource: (await import("@/components/analytics/UTMCapture")).getLeadSource(), ...(referralCode.current ? { referralCode: referralCode.current } : {}) }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Failed to submit");
      setSuccess({ number: body.appointmentNumber, diagnosticPaymentUrl: body.diagnosticPaymentUrl });
      // Google Ads conversion — replace CONVERSION_LABEL with the label from Google Ads → Goals → Conversions → Purchase → Tag setup
      if (typeof window !== "undefined" && typeof (window as any).gtag === "function") {
        (window as any).gtag("event", "conversion", {
          send_to: "AW-18616736500/9GjlCKHIiMYdEPS1k61F",
          value: 0,
          currency: "USD",
          transaction_id: body.appointmentNumber,
        });
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Submission failed. Please try again."
      );
    }
  };

  // Direct submit — bypasses handleSubmit entirely
  const directSubmit = async () => {
    if (Date.now() < submitLockedUntil.current) return;
    if (isConfirming) return;
    setIsConfirming(true);
    await onSubmit(getValues() as AppointmentInput);
    setIsConfirming(false);
  };

  if (success) {
    if (success.diagnosticPaymentUrl) {
      return (
        <div className="bg-[#0D1D5E] border border-[#F7921A]/40 rounded-2xl p-10 text-center">
          <div className="w-20 h-20 bg-amber-900/20 border border-amber-700/30 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertCircle size={40} className="text-[#F7921A]" />
          </div>
          <h2 className="text-3xl font-black text-white mb-3">One More Step!</h2>
          <p className="text-slate-400 mb-1 text-sm">Appointment #{success.number}</p>
          <p className="text-slate-300 text-sm mb-6 leading-relaxed">
            Pay the <span className="text-[#F7921A] font-black">$89 diagnostic fee</span> to confirm your appointment.
            <br />A technician will be dispatched once payment is received.
          </p>
          <a
            href={success.diagnosticPaymentUrl}
            className="flex items-center justify-center gap-2 w-full bg-[#F7921A] hover:bg-[#E07F10] text-white font-black py-4 rounded-xl text-lg mb-3 transition-all"
          >
            Pay $89 Now →
          </a>
          <p className="text-slate-500 text-xs mb-6">Payment must be received at least 8 hours before your appointment.</p>
          <div className="grid grid-cols-2 gap-3">
            <a
              href="tel:+18449280875"
              className="flex items-center justify-center gap-2 px-4 py-3 border border-[#1A3490] hover:border-[#F7921A] text-blue-200 hover:text-white rounded-xl text-sm font-semibold transition-all"
            >
              <Phone size={14} />
              Call Us
            </a>
            <a
              href="/"
              className="flex items-center justify-center gap-2 px-4 py-3 bg-[#1B3FA8] hover:bg-[#1A3490] text-white rounded-xl text-sm font-bold transition-all"
            >
              Back to Home
            </a>
          </div>
        </div>
      );
    }

    return (
      <div className="bg-[#0D1D5E] border border-[#1A3490] rounded-2xl p-10 text-center">
        <div className="w-20 h-20 bg-green-900/20 border border-green-700/30 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle size={40} className="text-green-400" />
        </div>
        <h2 className="text-3xl font-black text-white mb-3">Appointment Requested!</h2>
        <p className="text-slate-400 mb-2">Confirmation number:</p>
        <div className="text-2xl font-black text-[#F7921A] mb-6">{success.number}</div>
        <p className="text-slate-400 text-sm mb-8">
          We&apos;ll send a confirmation to your email and contact you within 30 minutes.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <a
            href="tel:+18449280875"
            className="flex items-center justify-center gap-2 px-4 py-3 border border-[#1A3490] hover:border-[#F7921A] text-blue-200 hover:text-white rounded-xl text-sm font-semibold transition-all"
          >
            <Phone size={14} />
            Call Us
          </a>
          <a
            href="/"
            className="flex items-center justify-center gap-2 px-4 py-3 bg-[#F7921A] hover:bg-[#E07F10] text-white rounded-xl text-sm font-bold transition-all"
          >
            Back to Home
          </a>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="bg-[#0D1D5E] border border-[#1A3490] rounded-2xl p-6 sm:p-8">
        <StepIndicator current={step} total={4} />

        {/* STEP 0: Service Selection */}
        {step === 0 && (
          <div>
            <h2 className="text-2xl font-black text-white mb-2">Select a Service</h2>
            <p className="text-slate-400 text-sm mb-6">Which service do you need?</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {services.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => setValue("service", s.label)}
                  className={`flex items-center gap-4 p-5 bg-[#1B3FA8] border-2 rounded-xl text-left transition-all ${
                    selectedService === s.label
                      ? "border-[#F7921A] bg-[#F7921A]/5"
                      : `border-[#1A3490] ${s.color}`
                  }`}
                >
                  <span className="text-3xl">{s.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-bold">{s.label}</p>
                    {"badge" in s && s.badge
                      ? <p className="text-[#F7921A] text-xs font-bold">{s.badge}</p>
                      : <p className="text-slate-400 text-xs">Tap to select</p>
                    }
                  </div>
                  {selectedService === s.label && (
                    <CheckCircle size={18} className="text-[#F7921A] ml-auto shrink-0" />
                  )}
                </button>
              ))}
            </div>
            {errors.service && (
              <p className="text-red-400 text-xs mt-3">{errors.service.message}</p>
            )}

            {/* HVAC partnership notice */}
            {["Air Conditioning", "Heating", "HVAC Maintenance Plan"].includes(selectedService) && (
              <div className="mt-5 p-4 bg-blue-900/30 border border-blue-700/40 rounded-xl flex items-start gap-3">
                <span className="text-blue-400 mt-0.5 shrink-0 text-base">ℹ️</span>
                <p className="text-blue-200 text-xs leading-relaxed">
                  For AC and heating specifically, we work in partnership with a licensed HVAC contractor who handles the contract and the work.{" "}
                  <strong className="text-white">DADA HOUSE coordinates everything for you, so your experience is seamless.</strong>
                </p>
              </div>
            )}

            {/* Visit type — shown once a service is selected */}
            {selectedService && (
              <div className="mt-6">
                <p className="text-sm font-semibold text-white mb-3">What type of visit?</p>

                {/* Non-HVAC: free diagnostic/estimate */}
                {!["Air Conditioning", "Heating"].includes(selectedService) && (
                  <div className="p-4 rounded-xl border-2 border-green-600/40 bg-green-900/10 flex items-start gap-3">
                    <CheckCircle size={16} className="text-green-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-white font-bold">🎉 Free Diagnostic &amp; Estimate</p>
                      <p className="text-slate-400 text-xs mt-1">No diagnostic fee — your estimate is included at no charge.</p>
                    </div>
                  </div>
                )}

                {/* HVAC only: Standard Job OR Diagnostic $89 */}
                {["Air Conditioning", "Heating"].includes(selectedService) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setIsDiagnostic(false)}
                    className={`p-4 rounded-xl border-2 text-left transition-all ${
                      !isDiagnostic
                        ? "border-[#F7921A] bg-[#F7921A]/5"
                        : "border-[#1A3490] bg-[#1B3FA8] hover:border-[#F7921A]/40"
                    }`}
                  >
                    <p className="text-white font-bold">🔧 Standard Job</p>
                    <p className="text-slate-400 text-xs mt-1">I know what&apos;s needed — just come fix it.</p>
                    {!isDiagnostic && <CheckCircle size={14} className="text-[#F7921A] mt-2" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsDiagnostic(true)}
                    className={`p-4 rounded-xl border-2 text-left transition-all ${
                      isDiagnostic
                        ? "border-[#F7921A] bg-[#F7921A]/5"
                        : "border-[#1A3490] bg-[#1B3FA8] hover:border-[#F7921A]/40"
                    }`}
                  >
                    <p className="text-white font-bold">🔍 Diagnostic <span className="text-[#F7921A] font-black text-sm">$89</span></p>
                    <p className="text-slate-400 text-xs mt-1">Not sure what&apos;s wrong? We&apos;ll diagnose first.</p>
                    {isDiagnostic && <CheckCircle size={14} className="text-[#F7921A] mt-2" />}
                  </button>
                </div>
                )}
                {isDiagnostic && (
                  <div className="mt-3 p-3 bg-amber-900/20 border border-amber-700/30 rounded-xl">
                    <p className="text-amber-300 text-xs leading-snug">
                      ⚠️ A $89 diagnostic fee is required to confirm your appointment. You&apos;ll receive a secure payment link after booking. Your appointment is only confirmed once payment is received — at least 8 hours before the scheduled time.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* STEP 1: Contact Info */}
        {step === 1 && (
          <div>
            <h2 className="text-2xl font-black text-white mb-2">Contact Information</h2>
            <p className="text-slate-400 text-sm mb-6">How should we reach you?</p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-white mb-1.5">Full Name *</label>
                <input {...register("name")} placeholder="John Smith" className="form-input" />
                {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name.message}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-white mb-1.5">Phone</label>
                  <input {...register("phone")} type="tel" placeholder="+1 (555) 000-0000" className="form-input" />
                  {errors.phone && <p className="text-red-400 text-xs mt-1">{errors.phone.message}</p>}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-white mb-1.5">Email *</label>
                  <input {...register("email")} type="email" placeholder="you@example.com" className="form-input" />
                  {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email.message}</p>}
                </div>
              </div>

              {/* SMS opt-in */}
              <div className="rounded-xl border-2 border-[#F7921A]/40 bg-[#F7921A]/5 p-4">
                <p className="text-[#F7921A] text-xs font-bold uppercase tracking-wide mb-2">📱 SMS Updates (Optional)</p>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={smsConsent}
                    onChange={e => setSmsConsent(e.target.checked)}
                    className="mt-0.5 w-5 h-5 accent-[#F7921A] shrink-0 cursor-pointer"
                  />
                  <span className="text-slate-200 text-[13px] leading-snug select-none">
                    I agree to receive SMS text messages from DADA HOUSE about my appointment status, reminders, and updates. Msg & data rates may apply. Reply <strong>STOP</strong> to opt out.{" "}
                    <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-[#F7921A] hover:underline">Privacy Policy</a>{" "}|{" "}
                    <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-[#F7921A] hover:underline">Terms</a>
                  </span>
                </label>
              </div>

              <div>
                <label className="block text-sm font-semibold text-white mb-1.5">Service Address *</label>
                <input {...register("address")} placeholder="123 Main Street" className="form-input" />
                {errors.address && <p className="text-red-400 text-xs mt-1">{errors.address.message}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-white mb-1.5">City *</label>
                  <input {...register("city")} placeholder="Houston" className="form-input" />
                  {errors.city && <p className="text-red-400 text-xs mt-1">{errors.city.message}</p>}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-white mb-1.5">Zip Code *</label>
                  <input {...register("zipCode")} placeholder="77001" className="form-input" maxLength={10} />
                  {errors.zipCode && <p className="text-red-400 text-xs mt-1">{errors.zipCode.message}</p>}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Appointment Details */}
        {step === 2 && (
          <div>
            <h2 className="text-2xl font-black text-white mb-2">Appointment Details</h2>
            <p className="text-slate-400 text-sm mb-6">Help us prepare for your visit.</p>
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-white mb-1.5">Describe Your Issue</label>
                <textarea
                  {...register("description")}
                  rows={3}
                  placeholder="Briefly describe the problem or work needed..."
                  className="form-input"
                  style={{ resize: "none" }}
                />
              </div>

              {/* Photo / Video upload */}
              <div>
                <label className="block text-sm font-semibold text-white mb-1.5">
                  <span className="flex items-center gap-2">
                    <Paperclip size={14} className="text-[#F7921A]" />
                    Photos or Videos (Optional)
                  </span>
                </label>
                <p className="text-slate-400 text-xs mb-3">
                  Upload photos or a short video of the issue — this helps us prepare. Up to 8 photos (16 MB each) or 2 videos (128 MB each).
                </p>

                {/* Hidden file input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,video/*"
                  multiple
                  className="hidden"
                  onChange={handleFileChange}
                />

                {/* Upload button */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading || uploadedFiles.length >= 10}
                  className="flex items-center gap-2 px-4 py-2.5 bg-[#1B3FA8] border border-[#1A3490] hover:border-[#F7921A]/60 text-slate-300 hover:text-white rounded-xl text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isUploading ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      Uploading…
                    </>
                  ) : (
                    <>
                      <Paperclip size={14} />
                      Add Photos / Video
                    </>
                  )}
                </button>

                {/* Preview grid */}
                {uploadedFiles.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mt-3">
                    {uploadedFiles.map((f) => (
                      <div key={f.url} className="relative group aspect-square rounded-lg overflow-hidden bg-[#0D1D5E] border border-[#1A3490]">
                        {f.type.startsWith("video/") ? (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-1">
                            <Video size={22} className="text-[#F7921A]" />
                            <p className="text-slate-400 text-[10px] text-center px-1 truncate w-full text-center leading-tight">{f.name}</p>
                          </div>
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={f.url} alt={f.name} className="w-full h-full object-cover" />
                        )}
                        <button
                          type="button"
                          onClick={() => removeFile(f.url)}
                          className="absolute top-1 right-1 w-5 h-5 bg-black/70 hover:bg-red-600 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X size={10} className="text-white" />
                        </button>
                        {f.type.startsWith("image/") && (
                          <div className="absolute bottom-1 left-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <ImageIcon size={10} className="text-white/70" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-white mb-1.5">
                  <span className="flex items-center gap-2">
                    <Calendar size={14} className="text-[#F7921A]" />
                    Preferred Date
                  </span>
                </label>
                <input
                  {...register("preferredDate")}
                  type="date"
                  min={new Date().toISOString().split("T")[0]}
                  className="form-input"
                />
              </div>

              {/* Time slot picker */}
              <div>
                <label className="block text-sm font-semibold text-white mb-1.5">
                  <span className="flex items-center gap-2">
                    <Clock size={14} className="text-[#F7921A]" />
                    Preferred Time
                    {selectedDate && !slotsLoaded && (
                      <Loader2 size={12} className="animate-spin text-slate-400" />
                    )}
                    {selectedDate && slotsLoaded && (
                      <span className="text-xs text-green-400 font-normal">
                        ✓ Availability checked
                      </span>
                    )}
                  </span>
                </label>

                {!selectedDate && (
                  <p className="text-slate-500 text-xs mb-2">
                    Select a date first to see real-time availability.
                  </p>
                )}

                {/* Slot unavailable warning */}
                {slotUnavailable && (
                  <div className="flex items-start gap-2 p-3 bg-red-900/20 border border-red-700/40 rounded-xl mb-3">
                    <AlertCircle size={16} className="text-red-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-red-300 text-sm font-semibold">
                        This time slot is no longer available.
                      </p>
                      <p className="text-red-400/70 text-xs mt-0.5">
                        Please choose from the available slots below.
                      </p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {ALL_SLOTS.map((slot) => {
                    const isAvailable = !selectedDate || availableSlots.includes(slot);
                    const isSelected = selectedTime === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={!isAvailable || checkingAvailability}
                        onClick={() => handleSlotSelect(slot)}
                        className={`relative px-2 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                          isSelected
                            ? "bg-[#F7921A] text-white shadow-lg shadow-orange-900/30"
                            : isAvailable
                            ? "bg-[#1B3FA8] border border-[#1A3490] text-slate-300 hover:border-[#F7921A]/60 hover:text-white"
                            : "bg-[#0D1D5E] border border-red-900/20 text-slate-600 cursor-not-allowed line-through"
                        }`}
                      >
                        {checkingAvailability && isSelected ? (
                          <Loader2 size={12} className="animate-spin mx-auto" />
                        ) : (
                          slot
                        )}
                        {!isAvailable && (
                          <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border border-[#0D1D5E]" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-4 mt-3">
                  <span className="flex items-center gap-1.5 text-xs text-slate-400">
                    <span className="w-3 h-3 rounded bg-[#F7921A] inline-block" /> Selected
                  </span>
                  <span className="flex items-center gap-1.5 text-xs text-slate-400">
                    <span className="w-3 h-3 rounded bg-[#1B3FA8] border border-[#1A3490] inline-block" /> Available
                  </span>
                  <span className="flex items-center gap-1.5 text-xs text-slate-400">
                    <span className="w-3 h-3 rounded bg-[#0D1D5E] border border-red-900/20 inline-block" /> Unavailable
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Review & Submit */}
        {step === 3 && (
          <div>
            <h2 className="text-2xl font-black text-white mb-2">Review & Submit</h2>
            <p className="text-slate-400 text-sm mb-4">Please review your details before submitting.</p>

            {/* Confirm button lives HERE — far from where Continue was (bottom-right) */}
            <div className="flex items-center justify-between mb-6 p-4 bg-white/5 border border-white/10 rounded-xl">
              <Button type="button" variant="ghost" size="sm" onClick={() => { setStep(2); setConfirmReady(false); }}>
                <ArrowLeft size={14} />
                Edit
              </Button>
              {confirmReady ? (
                <Button
                  type="button"
                  onClick={directSubmit}
                  disabled={isConfirming}
                  size="lg"
                  className="font-black"
                >
                  <Calendar size={16} />
                  {isConfirming ? "Submitting…" : "Confirm Appointment"}
                </Button>
              ) : (
                <span className="text-slate-400 text-sm px-4">
                  {countdown > 0 ? `Reviewing… (${countdown}s)` : "Preparing…"}
                </span>
              )}
            </div>

            <div className="bg-[#1B3FA8] border border-[#1A3490] rounded-xl overflow-hidden mb-6">
              {[
                { label: "Service", value: getValues("service") },
                { label: "Visit Type", value: isDiagnostic ? "🔍 Diagnostic ($89 fee required)" : "🔧 Standard Job" },
                { label: "Name", value: getValues("name") },
                { label: "Phone", value: getValues("phone") },
                { label: "Email", value: getValues("email") },
                {
                  label: "Address",
                  value: `${getValues("address")}, ${getValues("city")}, TX ${getValues("zipCode")}`,
                },
                {
                  label: "Appointment",
                  value: getValues("preferredDate")
                    ? `${getValues("preferredDate")}${getValues("preferredTime") ? ` at ${getValues("preferredTime")}` : ""}`
                    : "Flexible",
                },
                { label: "Description", value: getValues("description") || "—" },
                ...(uploadedFiles.length > 0 ? [{ label: "Media", value: `${uploadedFiles.length} file${uploadedFiles.length > 1 ? "s" : ""} attached` }] : []),
              ].map((row, i) => (
                <div
                  key={row.label}
                  className={`flex gap-4 px-5 py-3 ${i % 2 === 0 ? "bg-white/3" : ""} border-b border-[#1A3490] last:border-0`}
                >
                  <span className="text-slate-400 text-sm w-28 flex-shrink-0">{row.label}</span>
                  <span className="text-white text-sm font-medium">{row.value}</span>
                </div>
              ))}
            </div>

            {submitError && (
              <div className="p-4 bg-red-900/20 border border-red-700/30 rounded-xl text-red-300 text-sm mb-4">
                {submitError}
              </div>
            )}

            <p className="text-slate-500 text-[11px] leading-snug mt-2">
              SMS updates: {smsConsent ? <span className="text-green-400 font-semibold">Opted in ✓</span> : <span className="text-slate-400">Not opted in (you can enable this on the first step)</span>}
            </p>
          </div>
        )}

        {/* Navigation — hidden on step 3 (Confirm is at top of that step) */}
        {step < 3 && (
          <div className="flex items-center justify-between mt-8 pt-6 border-t border-[#1A3490]">
            <div>
              {step > 0 && (
                <Button type="button" variant="ghost" onClick={() => setStep((s) => s - 1)}>
                  <ArrowLeft size={16} />
                  Back
                </Button>
              )}
            </div>
            <div>
              <Button
                key="continue"
                type="button"
                onTouchEnd={(e) => { e.preventDefault(); void nextStep(); }}
                onClick={nextStep}
                size="lg"
                className="font-black"
              >
                Continue
                <ArrowRight size={16} />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function BookingForm() {
  return (
    <Suspense
      fallback={
        <div className="bg-[#0D1D5E] border border-[#1A3490] rounded-2xl p-8">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-white/10 rounded w-48" />
            <div className="h-4 bg-white/5 rounded w-64" />
            <div className="grid grid-cols-2 gap-4">
              <div className="h-24 bg-white/5 rounded-xl" />
              <div className="h-24 bg-white/5 rounded-xl" />
            </div>
          </div>
        </div>
      }
    >
      <BookingFormInner />
    </Suspense>
  );
}
