"use client";

import { useEffect, useState } from "react";
import {
  Copy, Check, MessageCircle, Mail, QrCode, Download,
  Share2, Link as LinkIcon, ExternalLink, Smartphone
} from "lucide-react";

type ShareData = {
  referralCode: string;
  referralLink: string;
  qrCodeUrl: string | null;
  firstName: string;
};

function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  async function copy(text: string, key: string) {
    try { await navigator.clipboard.writeText(text); } catch {
      const el = document.createElement("textarea");
      el.value = text; document.body.appendChild(el); el.select();
      document.execCommand("copy"); document.body.removeChild(el);
    }
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  }
  return { copied, copy };
}

export default function AmbassadorSharePage() {
  const [data, setData] = useState<ShareData | null>(null);
  const [loading, setLoading] = useState(true);
  const { copied, copy } = useCopy();

  useEffect(() => {
    fetch("/api/ambassador/share")
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-center text-gray-400">Loading...</div>;
  if (!data?.referralCode) return <div className="p-8 text-center text-gray-500">Ambassador profile not found.</div>;

  const safeData = data as ShareData;
  const link = safeData.referralLink;
  const qrUrl = safeData.qrCodeUrl ?? `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(link)}`;

  const whatsappText = encodeURIComponent(`Hey! 👋 I work with DADA HOUSE — Houston's #1 home-services company. Need plumbing, AC, heating, or remodeling? Use my link and you'll get a special deal! 🏠\n\n${link}`);
  const smsText = encodeURIComponent(`Hi! Need home repairs in Houston? DADA HOUSE does plumbing, AC & more. Book with my link: ${link}`);
  const emailSubject = encodeURIComponent("Get the Best Home Services in Houston");
  const emailBody = encodeURIComponent(`Hi,\n\nI wanted to share DADA HOUSE with you — they're the best home-services company in Houston (plumbing, AC, heating, remodeling).\n\nUse my personal link to book: ${link}\n\nBest regards,\n${safeData.firstName}`);
  const fbText = encodeURIComponent(`Highly recommend DADA HOUSE for all your home services in Houston! 🏠 Check them out: ${link}`);

  const SHARE_BUTTONS = [
    {
      label: "WhatsApp",
      icon: MessageCircle,
      color: "bg-green-500 hover:bg-green-600",
      href: `https://wa.me/?text=${whatsappText}`,
    },
    {
      label: "SMS",
      icon: Smartphone,
      color: "bg-blue-500 hover:bg-blue-600",
      href: `sms:?body=${smsText}`,
    },
    {
      label: "Email",
      icon: Mail,
      color: "bg-purple-500 hover:bg-purple-600",
      href: `mailto:?subject=${emailSubject}&body=${emailBody}`,
    },
    {
      label: "Facebook",
      icon: Share2,
      color: "bg-blue-700 hover:bg-blue-800",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}&quote=${fbText}`,
    },
  ];

  async function handleNativeShare() {
    if (navigator.share) {
      await navigator.share({ title: "DADA HOUSE", text: `Book home services with my link!`, url: link });
    } else {
      copy(link, "native");
    }
  }

  async function downloadQr() {
    try {
      const res = await fetch(qrUrl);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `dada-house-qr-${safeData.referralCode}.png`;
      a.click(); URL.revokeObjectURL(url);
    } catch {
      window.open(qrUrl, "_blank");
    }
  }

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Sharing Center</h1>
        <p className="text-gray-500 mt-1">Share your link and start earning commissions.</p>
      </div>

      {/* Referral link box */}
      <div className="bg-gradient-to-r from-[#0D1D5E] to-[#1B3FA8] rounded-xl p-6 text-white">
        <div className="flex items-center gap-2 mb-2">
          <LinkIcon className="h-4 w-4 text-blue-200" />
          <span className="text-sm text-blue-200">Your Referral Link</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex-1 bg-white/10 rounded-lg px-4 py-2 font-mono text-sm text-blue-100 truncate">
            {link}
          </div>
          <button
            onClick={() => copy(link, "link")}
            className="flex-shrink-0 bg-[#F7921A] hover:bg-orange-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
          >
            {copied === "link" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied === "link" ? "Copied!" : "Copy"}
          </button>
        </div>
        <div className="mt-2 flex items-center gap-2 text-blue-200 text-sm">
          <span>Code:</span>
          <span className="font-bold text-white tracking-widest">{safeData.referralCode}</span>
          <button onClick={() => copy(safeData.referralCode, "code")} className="ml-1 hover:text-white">
            {copied === "code" ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          </button>
        </div>
      </div>

      {/* One-click share buttons */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="font-semibold text-gray-900 mb-4">One-Click Share</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {SHARE_BUTTONS.map(btn => (
            <a
              key={btn.label}
              href={btn.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`${btn.color} text-white rounded-xl p-4 flex flex-col items-center gap-2 transition-colors`}
            >
              <btn.icon className="h-6 w-6" />
              <span className="text-xs font-medium">{btn.label}</span>
            </a>
          ))}
        </div>
        <button
          onClick={handleNativeShare}
          className="mt-3 w-full border border-gray-200 hover:bg-gray-50 rounded-xl p-3 flex items-center justify-center gap-2 text-sm text-gray-600 transition-colors"
        >
          <Share2 className="h-4 w-4" />
          More sharing options…
        </button>
      </div>

      {/* QR Code */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-semibold text-gray-900">Your QR Code</h2>
            <p className="text-sm text-gray-500">Print or display — anyone who scans it uses your link.</p>
          </div>
          <QrCode className="h-5 w-5 text-gray-400" />
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="bg-white border-2 border-gray-100 rounded-xl p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qrUrl} alt="Your QR code" width={180} height={180} className="block" />
          </div>
          <div className="flex flex-col gap-3 w-full sm:w-auto">
            <button
              onClick={downloadQr}
              className="flex items-center gap-2 bg-[#1B3FA8] hover:bg-blue-800 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors"
            >
              <Download className="h-4 w-4" />
              Download PNG
            </button>
            <a
              href={qrUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 border border-gray-200 hover:bg-gray-50 text-gray-600 px-5 py-2.5 rounded-lg text-sm transition-colors"
            >
              <ExternalLink className="h-4 w-4" />
              View Full Size
            </a>
          </div>
        </div>
      </div>

      {/* Quick message templates */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="font-semibold text-gray-900 mb-4">Ready-to-Send Messages</h2>
        <div className="space-y-4">
          {[
            {
              label: "WhatsApp / Text",
              key: "msg1",
              text: `Hey! 👋 I work with DADA HOUSE — Houston's #1 home-services company. Need plumbing, AC, heating, or remodeling? Use my link: ${link}`,
            },
            {
              label: "Professional / Email",
              key: "msg2",
              text: `Hi,\n\nI wanted to share DADA HOUSE with you — they provide expert plumbing, AC, heating, and remodeling services in Houston.\n\nBook a service using my personal link: ${link}\n\nBest regards`,
            },
          ].map(msg => (
            <div key={msg.key} className="border border-gray-100 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">{msg.label}</span>
                <button
                  onClick={() => copy(msg.text, msg.key)}
                  className="flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-800"
                >
                  {copied === msg.key ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copied === msg.key ? "Copied!" : "Copy"}
                </button>
              </div>
              <p className="text-sm text-gray-500 whitespace-pre-wrap leading-relaxed">{msg.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
