const BASE_URL = process.env.NEXTAUTH_URL ?? "https://dada-house.com";

function header(subtitle: string) {
  return `
  <tr>
    <td style="background:linear-gradient(135deg,#1B3FA8 0%,#0D1D5E 100%);padding:32px 40px;text-align:center;">
      <div>
        <span style="color:#ffffff;font-size:24px;font-weight:900;letter-spacing:-0.5px;">DADA</span><span style="color:#F7921A;font-size:24px;font-weight:900;letter-spacing:-0.5px;"> HOUSE</span>
      </div>
      <p style="color:#93C5FD;margin:12px 0 0;font-size:13px;">${subtitle}</p>
    </td>
  </tr>`;
}

function footer() {
  return `
  <tr>
    <td style="padding:24px 40px;background:#F8FAFC;text-align:center;border-top:1px solid #E2E8F0;">
      <p style="margin:0;color:#94A3B8;font-size:12px;">DADA HOUSE · Premier Home Services · TX · NC · MD</p>
      <p style="margin:6px 0 0;color:#94A3B8;font-size:12px;">
        <a href="${BASE_URL}" style="color:#1B3FA8;text-decoration:none;">${BASE_URL}</a> ·
        <a href="tel:+18449280875" style="color:#1B3FA8;text-decoration:none;">(844) 928-0875</a>
      </p>
    </td>
  </tr>`;
}

function wrapper(rows: string) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
</head>
<body style="margin:0;padding:0;background:#F1F5F9;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#F1F5F9;padding:32px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
        ${rows}
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function ctaButton(href: string, label: string) {
  return `<a href="${href}" style="display:inline-block;background:#1B3FA8;color:#ffffff;text-decoration:none;padding:14px 32px;border-radius:10px;font-size:15px;font-weight:700;margin:8px 0;">${label}</a>`;
}

// ─────────────────────────────────────────────
// 1. INVITE (admin creates ambassador)
// ─────────────────────────────────────────────
export function ambassadorInviteHtml(params: {
  firstName: string;
  lastName?: string | null;
  email: string;
  referralCode: string;
  commissionRate: number;
  activateUrl: string;
  referralUrl: string;
}) {
  const name = `${params.firstName}${params.lastName ? " " + params.lastName : ""}`;
  return wrapper(`
    ${header("Ambassador Program Invitation")}
    <tr><td style="padding:40px;">
      <h2 style="color:#1B3FA8;font-size:22px;font-weight:800;margin:0 0 8px;">Welcome to the Team, ${params.firstName}! 🏠</h2>
      <p style="color:#475569;font-size:14px;line-height:1.6;margin:0 0 24px;">
        You've been selected to join the <strong>DADA HOUSE Brand Ambassador Program</strong>.
        You'll earn <strong>${params.commissionRate}% commission</strong> on every payment made by customers you refer.
      </p>

      <table width="100%" cellpadding="0" cellspacing="0" style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:12px;padding:0;margin-bottom:28px;">
        <tr><td style="padding:20px 24px;">
          <p style="margin:0 0 12px;color:#1E40AF;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;">Your Ambassador Details</p>
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td style="color:#64748B;font-size:13px;padding:6px 0;width:40%;">Name</td>
              <td style="color:#1E293B;font-size:13px;font-weight:600;padding:6px 0;">${name}</td>
            </tr>
            <tr>
              <td style="color:#64748B;font-size:13px;padding:6px 0;">Email</td>
              <td style="color:#1E293B;font-size:13px;font-weight:600;padding:6px 0;">${params.email}</td>
            </tr>
            <tr>
              <td style="color:#64748B;font-size:13px;padding:6px 0;">Referral Code</td>
              <td style="color:#1B3FA8;font-size:15px;font-weight:800;padding:6px 0;letter-spacing:1px;">${params.referralCode}</td>
            </tr>
            <tr>
              <td style="color:#64748B;font-size:13px;padding:6px 0;">Commission Rate</td>
              <td style="color:#059669;font-size:15px;font-weight:800;padding:6px 0;">${params.commissionRate}%</td>
            </tr>
            <tr>
              <td style="color:#64748B;font-size:13px;padding:6px 0;">Your Referral Link</td>
              <td style="padding:6px 0;"><a href="${params.referralUrl}" style="color:#1B3FA8;font-size:12px;word-break:break-all;">${params.referralUrl}</a></td>
            </tr>
          </table>
        </td></tr>
      </table>

      <p style="color:#475569;font-size:14px;line-height:1.6;margin:0 0 20px;">
        Click the button below to activate your Ambassador Portal and set your password.
        <strong>This link expires in 7 days.</strong>
      </p>

      <div style="text-align:center;margin:28px 0;">
        ${ctaButton(params.activateUrl, "Activate My Ambassador Portal →")}
      </div>

      <p style="color:#94A3B8;font-size:12px;margin:0;">
        If the button doesn't work, copy this link: <a href="${params.activateUrl}" style="color:#1B3FA8;">${params.activateUrl}</a>
      </p>
    </td></tr>
    ${footer()}
  `);
}

// ─────────────────────────────────────────────
// 2. WELCOME (after portal activation)
// ─────────────────────────────────────────────
export function ambassadorWelcomeHtml(params: {
  firstName: string;
  referralCode: string;
  referralUrl: string;
  portalUrl: string;
}) {
  return wrapper(`
    ${header("Your Ambassador Portal is Ready")}
    <tr><td style="padding:40px;">
      <div style="background:#F0FDF4;border:1px solid #BBF7D0;border-radius:12px;padding:20px;margin-bottom:28px;text-align:center;">
        <p style="margin:0;color:#15803D;font-size:18px;font-weight:700;">✓ Account Activated Successfully</p>
        <p style="margin:8px 0 0;color:#16A34A;font-size:14px;">You can now log in and access your Ambassador Portal.</p>
      </div>

      <h2 style="color:#1B3FA8;font-size:20px;font-weight:800;margin:0 0 16px;">You're all set, ${params.firstName}!</h2>
      <p style="color:#475569;font-size:14px;line-height:1.6;margin:0 0 24px;">
        Start sharing your referral link. Every time a referred customer completes a payment,
        you earn commission — automatically tracked in your portal.
      </p>

      <table width="100%" cellpadding="0" cellspacing="0" style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;margin-bottom:28px;">
        <tr style="background:#EFF6FF;">
          <td style="padding:16px 20px;color:#1E40AF;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;" colspan="2">Quick Reference</td>
        </tr>
        <tr>
          <td style="padding:14px 20px;color:#64748B;font-size:13px;border-top:1px solid #E2E8F0;width:40%;">Referral Code</td>
          <td style="padding:14px 20px;color:#1B3FA8;font-size:15px;font-weight:800;border-top:1px solid #E2E8F0;letter-spacing:1px;">${params.referralCode}</td>
        </tr>
        <tr style="background:#F8FAFC;">
          <td style="padding:14px 20px;color:#64748B;font-size:13px;border-top:1px solid #E2E8F0;">Your Link</td>
          <td style="padding:14px 20px;border-top:1px solid #E2E8F0;"><a href="${params.referralUrl}" style="color:#1B3FA8;font-size:12px;word-break:break-all;">${params.referralUrl}</a></td>
        </tr>
      </table>

      <div style="text-align:center;margin:28px 0;">
        ${ctaButton(params.portalUrl, "Go to My Ambassador Portal →")}
      </div>
    </td></tr>
    ${footer()}
  `);
}

// ─────────────────────────────────────────────
// 3. COMMISSION EARNED
// ─────────────────────────────────────────────
export function commissionEarnedHtml(params: {
  firstName: string;
  commissionAmount: number;
  eligibleAmount: number;
  commissionRate: number;
  paymentType: string;
  pendingBalance: number;
  validationDays: number;
  portalUrl: string;
}) {
  const usd = (n: number) => `$${n.toFixed(2)}`;
  return wrapper(`
    ${header("New Commission Earned")}
    <tr><td style="padding:40px;">
      <div style="background:#FFF7ED;border:1px solid #FED7AA;border-radius:12px;padding:20px;margin-bottom:28px;text-align:center;">
        <p style="margin:0;color:#9A3412;font-size:14px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;">Commission Earned 🎉</p>
        <p style="color:#C2410C;font-size:36px;font-weight:900;margin:8px 0 0;">${usd(params.commissionAmount)}</p>
        <p style="color:#9A3412;font-size:13px;margin:4px 0 0;">Added to your pending balance</p>
      </div>

      <h2 style="color:#1B3FA8;font-size:18px;font-weight:800;margin:0 0 20px;">Great work, ${params.firstName}!</h2>
      <p style="color:#475569;font-size:14px;line-height:1.6;margin:0 0 24px;">
        A customer you referred just completed a payment. Here are the details:
      </p>

      <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;margin-bottom:24px;">
        <tr style="background:#EFF6FF;">
          <td style="padding:14px 20px;color:#64748B;font-size:13px;font-weight:600;border-bottom:1px solid #E2E8F0;width:50%;">Payment Amount</td>
          <td style="padding:14px 20px;color:#1E293B;font-size:13px;font-weight:700;border-bottom:1px solid #E2E8F0;">${usd(params.eligibleAmount)}</td>
        </tr>
        <tr>
          <td style="padding:14px 20px;color:#64748B;font-size:13px;font-weight:600;border-bottom:1px solid #E2E8F0;">Your Commission Rate</td>
          <td style="padding:14px 20px;color:#1E293B;font-size:13px;font-weight:700;border-bottom:1px solid #E2E8F0;">${params.commissionRate}%</td>
        </tr>
        <tr style="background:#F0FDF4;">
          <td style="padding:14px 20px;color:#15803D;font-size:13px;font-weight:700;border-bottom:1px solid #E2E8F0;">Commission Earned</td>
          <td style="padding:14px 20px;color:#15803D;font-size:16px;font-weight:900;border-bottom:1px solid #E2E8F0;">${usd(params.commissionAmount)}</td>
        </tr>
        <tr>
          <td style="padding:14px 20px;color:#64748B;font-size:13px;font-weight:600;">Payment Type</td>
          <td style="padding:14px 20px;color:#1E293B;font-size:13px;font-weight:700;text-transform:capitalize;">${params.paymentType.replace("_", " ")}</td>
        </tr>
      </table>

      <div style="background:#F1F5F9;border-radius:10px;padding:16px 20px;margin-bottom:28px;">
        <p style="margin:0;color:#475569;font-size:13px;">
          ⏱ This commission enters a <strong>${params.validationDays}-day validation period</strong> before becoming available for payout.
          Your current pending balance is <strong style="color:#1B3FA8;">${usd(params.pendingBalance)}</strong>.
        </p>
      </div>

      <div style="text-align:center;margin:20px 0;">
        ${ctaButton(params.portalUrl, "View My Commissions →")}
      </div>
    </td></tr>
    ${footer()}
  `);
}

// ─────────────────────────────────────────────
// 4. PAYOUT STATUS UPDATE
// ─────────────────────────────────────────────
const PAYOUT_STATUS_CONFIG: Record<string, { emoji: string; color: string; bg: string; border: string; title: string; body: (p: PayoutStatusParams) => string }> = {
  UNDER_REVIEW: {
    emoji: "🔍", color: "#1E40AF", bg: "#EFF6FF", border: "#BFDBFE",
    title: "Payout Under Review",
    body: (p) => `Your payout request of <strong>$${p.amount.toFixed(2)}</strong> is under review. We'll process it within 1–3 business days.`,
  },
  APPROVED: {
    emoji: "✅", color: "#15803D", bg: "#F0FDF4", border: "#BBF7D0",
    title: "Payout Approved!",
    body: (p) => `Your payout of <strong>$${p.amount.toFixed(2)}</strong> has been approved via <strong>${p.method}</strong>. Payment will be sent shortly.`,
  },
  PROCESSING: {
    emoji: "⚙️", color: "#92400E", bg: "#FFFBEB", border: "#FDE68A",
    title: "Payout Processing",
    body: (p) => `Your payout of <strong>$${p.amount.toFixed(2)}</strong> is being processed via <strong>${p.method}</strong>. It should arrive within 1–2 business days.`,
  },
  PAID: {
    emoji: "💸", color: "#064E3B", bg: "#ECFDF5", border: "#A7F3D0",
    title: "Payout Sent!",
    body: (p) => `Your payout of <strong>$${p.amount.toFixed(2)}</strong> has been sent via <strong>${p.method}</strong>. Keep referring customers to earn more!`,
  },
  REJECTED: {
    emoji: "❌", color: "#991B1B", bg: "#FEF2F2", border: "#FECACA",
    title: "Payout Not Processed",
    body: (p) => `Your payout request of <strong>$${p.amount.toFixed(2)}</strong> could not be processed.${p.adminNotes ? ` Reason: ${p.adminNotes}` : " Please contact us for details."}`,
  },
  CANCELLED: {
    emoji: "🚫", color: "#374151", bg: "#F9FAFB", border: "#E5E7EB",
    title: "Payout Cancelled",
    body: (p) => `Your payout request of <strong>$${p.amount.toFixed(2)}</strong> was cancelled.${p.adminNotes ? ` Note: ${p.adminNotes}` : ""}`,
  },
};

interface PayoutStatusParams {
  firstName: string;
  amount: number;
  method: string;
  status: string;
  adminNotes?: string | null;
  portalUrl: string;
}

export function payoutStatusHtml(params: PayoutStatusParams) {
  const cfg = PAYOUT_STATUS_CONFIG[params.status] ?? PAYOUT_STATUS_CONFIG["UNDER_REVIEW"];
  return wrapper(`
    ${header("Payout Update")}
    <tr><td style="padding:40px;">
      <div style="background:${cfg.bg};border:1px solid ${cfg.border};border-radius:12px;padding:20px;margin-bottom:28px;text-align:center;">
        <p style="margin:0;font-size:28px;">${cfg.emoji}</p>
        <p style="margin:8px 0 0;color:${cfg.color};font-size:17px;font-weight:800;">${cfg.title}</p>
      </div>

      <h2 style="color:#1B3FA8;font-size:18px;font-weight:800;margin:0 0 16px;">Hi ${params.firstName},</h2>
      <p style="color:#475569;font-size:14px;line-height:1.6;margin:0 0 24px;">
        ${cfg.body(params)}
      </p>

      <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;margin-bottom:28px;">
        <tr>
          <td style="padding:14px 20px;color:#64748B;font-size:13px;font-weight:600;border-bottom:1px solid #E2E8F0;width:40%;">Amount</td>
          <td style="padding:14px 20px;color:#1E293B;font-size:14px;font-weight:800;border-bottom:1px solid #E2E8F0;">$${params.amount.toFixed(2)}</td>
        </tr>
        <tr style="background:#F8FAFC;">
          <td style="padding:14px 20px;color:#64748B;font-size:13px;font-weight:600;border-bottom:1px solid #E2E8F0;">Payment Method</td>
          <td style="padding:14px 20px;color:#1E293B;font-size:13px;border-bottom:1px solid #E2E8F0;">${params.method}</td>
        </tr>
        <tr>
          <td style="padding:14px 20px;color:#64748B;font-size:13px;font-weight:600;">Status</td>
          <td style="padding:14px 20px;color:${cfg.color};font-size:13px;font-weight:800;">${params.status}</td>
        </tr>
        ${params.adminNotes ? `<tr style="background:#F8FAFC;"><td style="padding:14px 20px;color:#64748B;font-size:13px;font-weight:600;border-top:1px solid #E2E8F0;">Note</td><td style="padding:14px 20px;color:#475569;font-size:13px;border-top:1px solid #E2E8F0;">${params.adminNotes}</td></tr>` : ""}
      </table>

      <div style="text-align:center;margin:20px 0;">
        ${ctaButton(params.portalUrl, "View My Payout History →")}
      </div>
    </td></tr>
    ${footer()}
  `);
}

// ─────────────────────────────────────────────
// 5. COMMISSION RATE CHANGED
// ─────────────────────────────────────────────
export function commissionRateChangedHtml(params: {
  firstName: string;
  oldRate: number;
  newRate: number;
  portalUrl: string;
}) {
  const isIncrease = params.newRate > params.oldRate;
  return wrapper(`
    ${header("Commission Rate Update")}
    <tr><td style="padding:40px;">
      <div style="background:${isIncrease ? "#F0FDF4" : "#F1F5F9"};border:1px solid ${isIncrease ? "#BBF7D0" : "#E2E8F0"};border-radius:12px;padding:20px;margin-bottom:28px;text-align:center;">
        <p style="margin:0;font-size:24px;">${isIncrease ? "🚀" : "📋"}</p>
        <p style="margin:8px 0 0;color:${isIncrease ? "#15803D" : "#1E293B"};font-size:17px;font-weight:800;">
          ${isIncrease ? "Your commission rate increased!" : "Commission rate updated"}
        </p>
      </div>

      <h2 style="color:#1B3FA8;font-size:18px;font-weight:800;margin:0 0 16px;">Hi ${params.firstName},</h2>
      <p style="color:#475569;font-size:14px;line-height:1.6;margin:0 0 24px;">
        ${isIncrease
          ? `Great news! Your DADA HOUSE ambassador commission rate has been <strong>increased</strong>. This applies to all future customer payments.`
          : `Your DADA HOUSE ambassador commission rate has been updated. This applies to future customer payments only — previously earned commissions remain unchanged.`
        }
      </p>

      <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;margin-bottom:28px;">
        <tr style="background:#F8FAFC;">
          <td style="padding:16px 24px;color:#64748B;font-size:13px;font-weight:600;border-bottom:1px solid #E2E8F0;width:50%;text-align:center;">Previous Rate</td>
          <td style="padding:16px 24px;color:#64748B;font-size:13px;font-weight:600;border-bottom:1px solid #E2E8F0;text-align:center;">New Rate</td>
        </tr>
        <tr>
          <td style="padding:20px 24px;color:#94A3B8;font-size:28px;font-weight:900;text-align:center;text-decoration:line-through;">${params.oldRate}%</td>
          <td style="padding:20px 24px;color:${isIncrease ? "#15803D" : "#1B3FA8"};font-size:28px;font-weight:900;text-align:center;">${params.newRate}%</td>
        </tr>
      </table>

      <div style="text-align:center;margin:20px 0;">
        ${ctaButton(params.portalUrl, "View My Ambassador Portal →")}
      </div>
    </td></tr>
    ${footer()}
  `);
}

export function getPortalUrl() {
  return `${BASE_URL}/ambassador/dashboard`;
}
