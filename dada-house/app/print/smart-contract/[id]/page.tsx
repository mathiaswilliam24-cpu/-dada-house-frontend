import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { PrintToolbar } from "@/components/print/print-toolbar";

export const dynamic = "force-dynamic";

function mdToHtml(text: string): string {
  return text
    // Collapse 3+ consecutive newlines → 2
    .replace(/\n{3,}/g, "\n\n")
    // Horizontal rules
    .replace(/^---+$/gm, '<hr style="border:none;border-top:1px solid #e5e7eb;margin:12px 0;">')
    // Bold
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    // Section headers: numbered "1. TITLE"
    .replace(/^(\d{1,2})\.\s+([A-Z][A-Z0-9 &,()/-]+)$/gm, '<h2 style="font-size:12.5px;font-weight:700;color:#1B3FA8;text-transform:uppercase;letter-spacing:.5px;margin:18px 0 6px;padding-bottom:3px;border-bottom:1.5px solid #1B3FA8;">$1. $2</h2>')
    // Bullet items starting with -
    .replace(/^- (.+)$/gm, '<li style="margin-bottom:3px;">$1</li>')
    // Wrap consecutive <li> in <ul>
    .replace(/(<li[^>]*>.*<\/li>\n?)+/g, (match) => `<ul style="padding-left:18px;margin:4px 0;">${match}</ul>`)
    // Double newlines → paragraph break (tight)
    .replace(/\n\n/g, '</p><p style="margin:0 0 5px;line-height:1.55;">')
    // Single newlines → <br>
    .replace(/\n/g, "<br>")
    // Wrap in opening paragraph
    .replace(/^/, '<p style="margin:0 0 5px;line-height:1.55;">')
    .replace(/$/, "</p>");
}

type Params = { params: Promise<{ id: string }> };

export default async function PrintSmartContractPage({ params }: Params) {
  const { id } = await params;

  const contract = await db.smartContract.findUnique({
    where: { id },
    select: {
      id: true,
      contractNumber: true,
      status: true,
      customerName: true,
      customerEmail: true,
      customerPhone: true,
      projectName: true,
      projectAddress: true,
      categories: true,
      total: true,
      contractText: true,
      contractHtml: true,
      createdAt: true,
      signedAt: true,
      sentAt: true,
      signingTokens: {
        where: { usedAt: { not: null } },
        select: { typedName: true, signerName: true, signerRole: true, usedAt: true },
        orderBy: { usedAt: "asc" },
      },
    },
  });

  if (!contract) notFound();

  // Find the customer's signature (first used token for Customer role)
  const customerSig = contract.signingTokens.find((t) => t.signerRole === "Customer" || !t.signerRole) ?? contract.signingTokens[0] ?? null;

  const bodyHtml = contract.contractHtml
    ? contract.contractHtml
    : contract.contractText
    ? mdToHtml(contract.contractText)
    : "<p style='color:#9ca3af;font-style:italic;'>Contract text not yet generated.</p>";

  const fmtDate = (d: Date | null | undefined) =>
    d ? new Date(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "—";
  const fmtDateTime = (d: Date | null | undefined) =>
    d ? new Date(d).toLocaleString("en-US", { month: "long", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";

  return (
    <>
      <style>{`
        @page { size: letter portrait; margin: 0; }
        @media print {
          .no-print { display: none !important; }
          body { background: white !important; margin: 0 !important; }
          .dh-sheet { box-shadow: none !important; border-radius: 0 !important; margin: 0 !important; max-width: 100% !important; }
          .dh-top-bar { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
        }
        * { font-family: Arial, Helvetica, sans-serif; box-sizing: border-box; }
        body { background: #f3f4f6; margin: 0; }
        strong { font-weight: 700; }
      `}</style>

      <PrintToolbar invoiceNum={contract.contractNumber} label="Contract" />

      <div style={{ paddingTop: "64px", paddingBottom: "48px" }}>
        <div
          className="dh-sheet"
          style={{
            maxWidth: "820px",
            margin: "24px auto",
            background: "white",
            boxShadow: "0 4px 32px rgba(0,0,0,0.12)",
            borderRadius: "4px",
            overflow: "hidden",
          }}
        >
          {/* Top accent bar */}
          <div className="dh-top-bar" style={{ height: "10px", background: "linear-gradient(90deg,#1B3FA8 70%,#F97316 100%)" }} />

          {/* ── LETTERHEAD ── */}
          <div style={{ padding: "28px 44px 20px", borderBottom: "2px solid #1B3FA8", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "16px" }}>
            <div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo dada house.png" alt="DADA HOUSE" style={{ width: "120px", height: "auto", display: "block" }} />
              <div style={{ fontSize: "11px", color: "#374151", marginTop: "10px", lineHeight: "1.7" }}>
                <div><strong>TX:</strong> 7001 South Texas 6 STE 246, Houston, TX 77083</div>
                <div><strong>NC:</strong> 106 Thompson Street, Jacksonville, NC 28540</div>
                <div>☎ (844) 928-0875 &nbsp;·&nbsp; www.dada-house.com</div>
              </div>
            </div>

            <div style={{ textAlign: "right" as const }}>
              <div style={{ fontSize: "22px", fontWeight: "800", color: "#0A1628", letterSpacing: "2px", lineHeight: 1 }}>
                SERVICE CONTRACT
              </div>
              <div style={{ fontWeight: "700", fontSize: "15px", color: "#1B3FA8", marginTop: "8px" }}>
                {contract.contractNumber}
              </div>
              <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "6px" }}>
                Date: <strong style={{ color: "#111827" }}>{fmtDate(contract.createdAt)}</strong>
              </div>
            </div>
          </div>

          {/* ── PROJECT SUMMARY STRIP ── */}
          <div style={{ background: "#f8f9ff", padding: "14px 44px", borderBottom: "1px solid #e5e7eb", display: "flex", gap: "32px", flexWrap: "wrap", fontSize: "12px" }}>
            <div>
              <span style={{ color: "#6b7280", display: "block", marginBottom: "2px", textTransform: "uppercase" as const, fontSize: "10px", letterSpacing: "0.5px" }}>Customer</span>
              <strong style={{ color: "#111827" }}>{contract.customerName}</strong>
              {contract.customerEmail && <span style={{ color: "#6b7280" }}> · {contract.customerEmail}</span>}
              {contract.customerPhone && <span style={{ color: "#6b7280" }}> · {contract.customerPhone}</span>}
            </div>
            <div>
              <span style={{ color: "#6b7280", display: "block", marginBottom: "2px", textTransform: "uppercase" as const, fontSize: "10px", letterSpacing: "0.5px" }}>Project</span>
              <strong style={{ color: "#111827" }}>{contract.projectName}</strong>
              <span style={{ color: "#6b7280" }}> · {contract.projectAddress}</span>
            </div>
            <div>
              <span style={{ color: "#6b7280", display: "block", marginBottom: "2px", textTransform: "uppercase" as const, fontSize: "10px", letterSpacing: "0.5px" }}>Total</span>
              <strong style={{ color: "#F97316", fontSize: "14px" }}>${Number(contract.total).toLocaleString("en-US", { minimumFractionDigits: 2 })}</strong>
            </div>
          </div>

          {/* ── CONTRACT BODY ── */}
          <div
            style={{ padding: "28px 44px 24px", fontSize: "12.5px", color: "#1f2937", lineHeight: "1.65" }}
            dangerouslySetInnerHTML={{ __html: bodyHtml }}
          />

          {/* ── SIGNATURE BLOCKS ── */}
          <div style={{ padding: "24px 44px", borderTop: "2px solid #1B3FA8", display: "flex", gap: "40px", flexWrap: "wrap" }}>
            {/* Customer */}
            <div style={{ flex: 1, minWidth: "240px" }}>
              <div style={{ fontSize: "10px", fontWeight: "700", color: "#6b7280", letterSpacing: "1px", textTransform: "uppercase" as const, marginBottom: "8px" }}>
                Customer / Property Owner
              </div>
              {customerSig?.usedAt ? (
                <>
                  <div style={{ fontSize: "15px", fontStyle: "italic", color: "#111827", borderBottom: "1px solid #111", paddingBottom: "4px", width: "220px" }}>
                    {customerSig.typedName || customerSig.signerName}
                  </div>
                  <div style={{ fontSize: "11px", color: "#059669", fontWeight: "700", marginTop: "6px" }}>
                    ✓ Electronically Signed
                  </div>
                  <div style={{ fontSize: "10px", color: "#6b7280", marginTop: "2px" }}>
                    {fmtDateTime(customerSig.usedAt)}
                  </div>
                  <div style={{ fontSize: "10px", color: "#9ca3af", marginTop: "2px" }}>
                    Valid under the U.S. ESIGN Act
                  </div>
                </>
              ) : (
                <>
                  <div style={{ borderBottom: "1px solid #111", width: "220px", height: "36px" }} />
                  <div style={{ fontSize: "11px", color: "#374151", marginTop: "4px" }}>
                    {contract.customerName} &nbsp;&nbsp;&nbsp; Date: _______________
                  </div>
                </>
              )}
            </div>

            {/* DADA HOUSE */}
            <div style={{ flex: 1, minWidth: "240px" }}>
              <div style={{ fontSize: "10px", fontWeight: "700", color: "#6b7280", letterSpacing: "1px", textTransform: "uppercase" as const, marginBottom: "8px" }}>
                DADA HOUSE LLC
              </div>
              {contract.sentAt ? (
                <>
                  <div style={{ fontSize: "15px", fontWeight: "800", color: "#1B3FA8", fontStyle: "italic", borderBottom: "1px solid #1B3FA8", paddingBottom: "4px", width: "220px" }}>
                    DADA HOUSE LLC
                  </div>
                  <div style={{ fontSize: "11px", color: "#059669", fontWeight: "700", marginTop: "6px" }}>
                    ✓ Signed &amp; Authorized
                  </div>
                  <div style={{ fontSize: "10px", color: "#6b7280", marginTop: "2px" }}>
                    {fmtDateTime(contract.sentAt)}
                  </div>
                  <div style={{ fontSize: "10px", color: "#9ca3af", marginTop: "2px" }}>
                    Authorized Representative, DADA HOUSE LLC
                  </div>
                </>
              ) : (
                <>
                  <div style={{ fontSize: "15px", fontWeight: "800", color: "#1B3FA8", fontStyle: "italic" }}>DADA HOUSE LLC</div>
                  <div style={{ fontSize: "11px", color: "#374151", marginTop: "6px" }}>
                    Date: _______________
                  </div>
                </>
              )}
            </div>
          </div>

          {/* ── FOOTER ── */}
          <div style={{ background: "#0A1628", padding: "14px 44px", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
            <div style={{ fontSize: "11px", color: "#9ca3af" }}>
              DADA HOUSE LLC &nbsp;·&nbsp; Licensed & Insured &nbsp;·&nbsp; (844) 928-0875
            </div>
            <div style={{ fontSize: "11px", color: "#9ca3af" }}>
              {contract.contractNumber} &nbsp;·&nbsp; www.dada-house.com
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
