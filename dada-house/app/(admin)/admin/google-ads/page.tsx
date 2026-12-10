import { ExternalLink, BarChart2, ArrowRight, Info } from "lucide-react";

export const dynamic = "force-dynamic";

const LOOKER_URL = process.env.LOOKER_STUDIO_URL ?? "";

export default function GoogleAdsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Google Ads</h1>
          <p className="text-gray-500 text-sm mt-0.5">Campaign performance via Looker Studio</p>
        </div>
        <a
          href="https://ads.google.com"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 px-4 py-2 bg-[#1B3FA8] text-white rounded-lg text-sm font-medium hover:bg-[#163490] transition-colors"
        >
          <ExternalLink size={15} />
          Open Google Ads
        </a>
      </div>

      {LOOKER_URL ? (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="border-b border-gray-100 px-5 py-3 flex items-center gap-2">
            <BarChart2 size={16} className="text-[#1B3FA8]" />
            <span className="text-sm font-medium text-gray-700">Looker Studio Report</span>
          </div>
          <div className="relative w-full" style={{ paddingBottom: "75%" }}>
            <iframe
              src={LOOKER_URL}
              className="absolute inset-0 w-full h-full"
              frameBorder={0}
              allowFullScreen
              sandbox="allow-storage-access-by-user-activation allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
            />
          </div>
        </div>
      ) : (
        <SetupGuide />
      )}
    </div>
  );
}

function SetupGuide() {
  const steps = [
    {
      num: 1,
      title: "Create a Looker Studio account",
      desc: 'Go to lookerstudio.google.com and sign in with your Google Ads account.',
      link: { label: "Open Looker Studio →", href: "https://lookerstudio.google.com" },
    },
    {
      num: 2,
      title: "Create a new report",
      desc: 'Click "+ Create" → "Report". Choose "Google Ads" as data source, then select your DADA HOUSE account.',
    },
    {
      num: 3,
      title: "Build your dashboard",
      desc: "Add charts: Impressions, Clicks, Cost, Conversions. Filter by your campaign (DADA HOUSE Services — Jacksonville NC).",
    },
    {
      num: 4,
      title: "Get the embed URL",
      desc: 'Click "Share" (top right) → "Embed report" → Copy the src URL from the iframe code shown.',
    },
    {
      num: 5,
      title: "Add to your environment",
      desc: 'Open your .env file and add: LOOKER_STUDIO_URL=<paste the URL here>  Then redeploy.',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex gap-3">
        <Info size={18} className="text-blue-600 mt-0.5 shrink-0" />
        <div>
          <p className="text-sm font-medium text-blue-900">Setup required</p>
          <p className="text-sm text-blue-700 mt-0.5">
            Follow the steps below to connect your Google Ads account to Looker Studio, then add the embed URL to your environment variables.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="font-semibold text-gray-900 mb-5">How to connect Google Ads (5 steps)</h2>
        <div className="space-y-5">
          {steps.map((s, i) => (
            <div key={s.num} className="flex gap-4">
              <div className="flex-shrink-0 w-7 h-7 rounded-full bg-[#1B3FA8] text-white flex items-center justify-center text-xs font-bold">
                {s.num}
              </div>
              <div className="flex-1 pt-0.5">
                <p className="text-sm font-semibold text-gray-900">{s.title}</p>
                <p className="text-sm text-gray-500 mt-0.5">{s.desc}</p>
                {s.link && (
                  <a
                    href={s.link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm text-[#1B3FA8] font-medium mt-1 hover:underline"
                  >
                    {s.link.label} <ArrowRight size={13} />
                  </a>
                )}
                {s.num === 5 && (
                  <div className="mt-2 bg-gray-900 rounded-lg px-4 py-2.5 font-mono text-xs text-green-400">
                    LOOKER_STUDIO_URL=https://lookerstudio.google.com/embed/reporting/...
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3">
        <Info size={18} className="text-amber-600 mt-0.5 shrink-0" />
        <p className="text-sm text-amber-800">
          <strong>Alternative:</strong> You can also view your results directly at{" "}
          <a
            href="https://ads.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-medium"
          >
            ads.google.com
          </a>{" "}
          while Looker Studio is being configured.
        </p>
      </div>
    </div>
  );
}
