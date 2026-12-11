import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { resend, FROM_EMAIL } from "@/lib/resend";

export const dynamic = "force-dynamic";

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

const fmtPct = (n: number) => `${n.toFixed(1)}%`;

function buildEmail(r: {
  year: number;
  totalRevenue: number;
  invoiceRevenue: number;
  fieldRevenue: number;
  materialCosts: number;
  grossProfit: number;
  grossMarginPct: number;
  totalPayroll: number;
  totalOverhead: number;
  processingFees: number;
  totalOpex: number;
  netIncome: number;
  netMarginPct: number;
  totalJobs: number;
  totalInvoices: number;
  avgRevenuePerJob: number;
  annualTarget: number;
  pctOfTarget: number;
  monthlyBreakdown: unknown;
  expensesByCategory: unknown;
  payrollByEmployee: unknown;
}): string {
  const months = r.monthlyBreakdown as Array<{ monthLabel: string; revenue: number; grossProfit: number; netProfit: number; jobs: number }>;
  const expenses = r.expensesByCategory as Array<{ category: string; amount: number }>;
  const payroll = r.payrollByEmployee as Array<{ name: string; gross: number; tax: number; net: number }>;

  const methodLabels: Record<string, string> = {
    CREDIT_CARD: "Credit / Debit Card", CASH: "Cash", CHECK: "Check",
    ZELLE: "Zelle / Venmo", FINANCING: "Financing", UNKNOWN: "Other",
  };
  const catLabels: Record<string, string> = {
    RENT: "Rent / Mortgage", INSURANCE: "Insurance", UTILITIES: "Utilities",
    VEHICLE: "Vehicle", EQUIPMENT: "Equipment", SOFTWARE: "Software & Subscriptions",
    MARKETING: "Marketing", SUPPLIES: "Supplies", OTHER: "Other",
  };

  const monthRows = months.map(m => `
    <tr>
      <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;color:#374151">${m.monthLabel}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;text-align:right;font-family:monospace">${fmt(m.revenue)}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;text-align:right;font-family:monospace">${fmt(m.grossProfit)}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;text-align:right;font-family:monospace;color:${m.netProfit >= 0 ? "#059669" : "#dc2626"}">${fmt(m.netProfit)}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;text-align:right;color:#6b7280">${m.jobs}</td>
    </tr>`).join("");

  const expenseRows = expenses.map(e => `
    <tr>
      <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;color:#374151">${catLabels[e.category] ?? e.category}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;text-align:right;font-family:monospace">${fmt(e.amount)}</td>
    </tr>`).join("");

  const payrollRows = payroll.map(p => `
    <tr>
      <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;color:#374151">${p.name}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;text-align:right;font-family:monospace">${fmt(p.gross)}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;text-align:right;font-family:monospace;color:#dc2626">-${fmt(p.tax)}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;text-align:right;font-family:monospace;color:#059669">${fmt(p.net)}</td>
    </tr>`).join("");

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>DADA HOUSE — Annual Tax Report ${r.year}</title></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:32px 0">
    <tr><td align="center">
      <table width="640" cellpadding="0" cellspacing="0" style="max-width:640px;width:100%">

        <!-- Header -->
        <tr><td style="background:#0A1628;border-radius:12px 12px 0 0;padding:32px 40px">
          <table width="100%"><tr>
            <td>
              <div style="color:#F97316;font-size:22px;font-weight:800;letter-spacing:-0.5px">DADA HOUSE</div>
              <div style="color:#ffffff;font-size:14px;margin-top:4px;opacity:0.7">Annual Financial Report — Tax Year ${r.year}</div>
            </td>
            <td align="right">
              <div style="background:#F97316;border-radius:8px;padding:8px 16px;display:inline-block">
                <span style="color:#ffffff;font-size:28px;font-weight:900">${r.year}</span>
              </div>
            </td>
          </tr></table>
        </td></tr>

        <!-- Warning banner if net negative -->
        ${r.netIncome < 0 ? `<tr><td style="background:#fef2f2;border-left:4px solid #dc2626;padding:12px 40px">
          <span style="color:#dc2626;font-size:13px;font-weight:600">⚠ Net loss of ${fmt(Math.abs(r.netIncome))} for ${r.year}. Review operating expenses.</span>
        </td></tr>` : ""}

        <!-- KPI Summary -->
        <tr><td style="background:#ffffff;padding:32px 40px 24px">
          <div style="font-size:11px;font-weight:700;letter-spacing:1.5px;color:#9ca3af;text-transform:uppercase;margin-bottom:16px">Executive Summary</div>
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td width="25%" style="text-align:center;background:#f8fafc;border-radius:8px;padding:16px 8px;border:1px solid #e5e7eb">
                <div style="font-size:22px;font-weight:800;color:#111827">${fmt(r.totalRevenue)}</div>
                <div style="font-size:11px;color:#6b7280;margin-top:4px">Total Revenue</div>
              </td>
              <td width="4%"></td>
              <td width="25%" style="text-align:center;background:#f8fafc;border-radius:8px;padding:16px 8px;border:1px solid #e5e7eb">
                <div style="font-size:22px;font-weight:800;color:#111827">${fmt(r.grossProfit)}</div>
                <div style="font-size:11px;color:#6b7280;margin-top:4px">Gross Profit (${fmtPct(r.grossMarginPct)})</div>
              </td>
              <td width="4%"></td>
              <td width="25%" style="text-align:center;background:#f8fafc;border-radius:8px;padding:16px 8px;border:1px solid #e5e7eb">
                <div style="font-size:22px;font-weight:800;color:${r.netIncome >= 0 ? "#059669" : "#dc2626"}">${fmt(r.netIncome)}</div>
                <div style="font-size:11px;color:#6b7280;margin-top:4px">Net Income (${fmtPct(r.netMarginPct)})</div>
              </td>
              <td width="4%"></td>
              <td width="13%" style="text-align:center;background:#f8fafc;border-radius:8px;padding:16px 8px;border:1px solid #e5e7eb">
                <div style="font-size:22px;font-weight:800;color:#111827">${r.totalJobs}</div>
                <div style="font-size:11px;color:#6b7280;margin-top:4px">Jobs Done</div>
              </td>
            </tr>
          </table>
        </td></tr>

        <!-- Income Statement -->
        <tr><td style="background:#ffffff;padding:0 40px 32px;border-bottom:1px solid #f0f0f0">
          <div style="font-size:11px;font-weight:700;letter-spacing:1.5px;color:#9ca3af;text-transform:uppercase;margin-bottom:16px">Income Statement</div>
          <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e5e7eb;border-radius:8px;overflow:hidden">
            <tr style="background:#f8fafc">
              <td colspan="2" style="padding:10px 16px;font-size:12px;font-weight:700;color:#374151;border-bottom:1px solid #e5e7eb">REVENUE</td>
            </tr>
            <tr><td style="padding:8px 16px 4px 24px;color:#6b7280;font-size:13px">Invoice Payments</td><td style="padding:8px 16px 4px;text-align:right;font-family:monospace;font-size:13px">${fmt(r.invoiceRevenue)}</td></tr>
            <tr><td style="padding:4px 16px 8px 24px;color:#6b7280;font-size:13px">Field Payments</td><td style="padding:4px 16px 8px;text-align:right;font-family:monospace;font-size:13px">${fmt(r.fieldRevenue)}</td></tr>
            <tr style="background:#fffbf5;border-top:2px solid #e5e7eb">
              <td style="padding:10px 16px;font-weight:700;font-size:13px">Total Revenue</td>
              <td style="padding:10px 16px;text-align:right;font-weight:700;font-family:monospace;font-size:14px">${fmt(r.totalRevenue)}</td>
            </tr>
            <tr style="background:#f8fafc">
              <td colspan="2" style="padding:10px 16px;font-size:12px;font-weight:700;color:#374151;border-top:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb">COST OF GOODS SOLD</td>
            </tr>
            <tr><td style="padding:8px 16px 8px 24px;color:#6b7280;font-size:13px">Parts &amp; Materials</td><td style="padding:8px 16px;text-align:right;font-family:monospace;font-size:13px;color:#dc2626">-${fmt(r.materialCosts)}</td></tr>
            <tr style="background:#fffbf5;border-top:2px solid #e5e7eb">
              <td style="padding:10px 16px;font-weight:700;font-size:13px">Gross Profit <span style="font-weight:400;color:#6b7280">(${fmtPct(r.grossMarginPct)} margin)</span></td>
              <td style="padding:10px 16px;text-align:right;font-weight:700;font-family:monospace;font-size:14px">${fmt(r.grossProfit)}</td>
            </tr>
            <tr style="background:#f8fafc">
              <td colspan="2" style="padding:10px 16px;font-size:12px;font-weight:700;color:#374151;border-top:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb">OPERATING EXPENSES</td>
            </tr>
            <tr><td style="padding:8px 16px 4px 24px;color:#6b7280;font-size:13px">Payroll (gross)</td><td style="padding:8px 16px 4px;text-align:right;font-family:monospace;font-size:13px;color:#dc2626">-${fmt(r.totalPayroll)}</td></tr>
            <tr><td style="padding:4px 16px 4px 24px;color:#6b7280;font-size:13px">Fixed Overhead</td><td style="padding:4px 16px;text-align:right;font-family:monospace;font-size:13px;color:#dc2626">-${fmt(r.totalOverhead)}</td></tr>
            <tr><td style="padding:4px 16px 8px 24px;color:#6b7280;font-size:13px">Payment Processing Fees</td><td style="padding:4px 16px 8px;text-align:right;font-family:monospace;font-size:13px;color:#dc2626">-${fmt(r.processingFees)}</td></tr>
            <tr style="background:#fffbf5;border-top:2px solid #e5e7eb">
              <td style="padding:10px 16px;font-weight:700;font-size:13px">Total Operating Expenses</td>
              <td style="padding:10px 16px;text-align:right;font-weight:700;font-family:monospace;font-size:13px;color:#dc2626">-${fmt(r.totalOpex)}</td>
            </tr>
            <tr style="background:${r.netIncome >= 0 ? "#ecfdf5" : "#fef2f2"};border-top:3px solid ${r.netIncome >= 0 ? "#059669" : "#dc2626"}">
              <td style="padding:14px 16px;font-weight:800;font-size:15px">NET INCOME</td>
              <td style="padding:14px 16px;text-align:right;font-weight:900;font-family:monospace;font-size:16px;color:${r.netIncome >= 0 ? "#059669" : "#dc2626"}">${fmt(r.netIncome)}</td>
            </tr>
          </table>
        </td></tr>

        <!-- Monthly Breakdown -->
        <tr><td style="background:#ffffff;padding:32px 40px;border-bottom:1px solid #f0f0f0">
          <div style="font-size:11px;font-weight:700;letter-spacing:1.5px;color:#9ca3af;text-transform:uppercase;margin-bottom:16px">Monthly Breakdown</div>
          <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;font-size:13px">
            <tr style="background:#f8fafc">
              <th style="padding:10px 12px;text-align:left;font-weight:600;color:#374151;border-bottom:1px solid #e5e7eb">Month</th>
              <th style="padding:10px 12px;text-align:right;font-weight:600;color:#374151;border-bottom:1px solid #e5e7eb">Revenue</th>
              <th style="padding:10px 12px;text-align:right;font-weight:600;color:#374151;border-bottom:1px solid #e5e7eb">Gross Profit</th>
              <th style="padding:10px 12px;text-align:right;font-weight:600;color:#374151;border-bottom:1px solid #e5e7eb">Net Profit</th>
              <th style="padding:10px 12px;text-align:right;font-weight:600;color:#374151;border-bottom:1px solid #e5e7eb">Jobs</th>
            </tr>
            ${monthRows}
          </table>
        </td></tr>

        <!-- Payroll Detail -->
        ${payroll.length > 0 ? `<tr><td style="background:#ffffff;padding:32px 40px;border-bottom:1px solid #f0f0f0">
          <div style="font-size:11px;font-weight:700;letter-spacing:1.5px;color:#9ca3af;text-transform:uppercase;margin-bottom:16px">Payroll Detail by Employee</div>
          <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;font-size:13px">
            <tr style="background:#f8fafc">
              <th style="padding:10px 12px;text-align:left;font-weight:600;color:#374151;border-bottom:1px solid #e5e7eb">Employee</th>
              <th style="padding:10px 12px;text-align:right;font-weight:600;color:#374151;border-bottom:1px solid #e5e7eb">Gross Pay</th>
              <th style="padding:10px 12px;text-align:right;font-weight:600;color:#374151;border-bottom:1px solid #e5e7eb">Tax Withheld</th>
              <th style="padding:10px 12px;text-align:right;font-weight:600;color:#374151;border-bottom:1px solid #e5e7eb">Net Pay</th>
            </tr>
            ${payrollRows}
          </table>
        </td></tr>` : ""}

        <!-- Expense Detail -->
        ${expenses.length > 0 ? `<tr><td style="background:#ffffff;padding:32px 40px;border-bottom:1px solid #f0f0f0">
          <div style="font-size:11px;font-weight:700;letter-spacing:1.5px;color:#9ca3af;text-transform:uppercase;margin-bottom:16px">Operating Expenses by Category</div>
          <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;font-size:13px">
            <tr style="background:#f8fafc">
              <th style="padding:10px 12px;text-align:left;font-weight:600;color:#374151;border-bottom:1px solid #e5e7eb">Category</th>
              <th style="padding:10px 12px;text-align:right;font-weight:600;color:#374151;border-bottom:1px solid #e5e7eb">Annual Amount</th>
            </tr>
            ${expenseRows}
          </table>
        </td></tr>` : ""}

        <!-- Key Metrics -->
        <tr><td style="background:#ffffff;padding:32px 40px">
          <div style="font-size:11px;font-weight:700;letter-spacing:1.5px;color:#9ca3af;text-transform:uppercase;margin-bottom:16px">Key Metrics</div>
          <table width="100%">
            <tr>
              <td style="padding:6px 0;color:#6b7280;font-size:13px">Jobs Completed</td>
              <td style="padding:6px 0;text-align:right;font-weight:600;font-size:13px">${r.totalJobs}</td>
            </tr>
            <tr>
              <td style="padding:6px 0;color:#6b7280;font-size:13px">Invoices Issued</td>
              <td style="padding:6px 0;text-align:right;font-weight:600;font-size:13px">${r.totalInvoices}</td>
            </tr>
            <tr>
              <td style="padding:6px 0;color:#6b7280;font-size:13px">Average Revenue per Job</td>
              <td style="padding:6px 0;text-align:right;font-weight:600;font-size:13px">${fmt(r.avgRevenuePerJob)}</td>
            </tr>
            <tr>
              <td style="padding:6px 0;color:#6b7280;font-size:13px">Annual Target</td>
              <td style="padding:6px 0;text-align:right;font-weight:600;font-size:13px">${fmt(r.annualTarget)}</td>
            </tr>
            <tr>
              <td style="padding:6px 0;color:#6b7280;font-size:13px">% of Target Achieved</td>
              <td style="padding:6px 0;text-align:right;font-weight:600;font-size:13px;color:${r.pctOfTarget >= 100 ? "#059669" : "#f97316"}">${r.pctOfTarget}%</td>
            </tr>
          </table>
        </td></tr>

        <!-- Footer -->
        <tr><td style="background:#0A1628;border-radius:0 0 12px 12px;padding:24px 40px">
          <div style="color:rgba(255,255,255,0.5);font-size:11px;line-height:1.6">
            This report was generated by DADA HOUSE Financial Dashboard for tax year ${r.year}.
            All figures are computed from the company's operational database and are provided for reference.
            Please verify all figures with your accountant. This is not an official tax document.
          </div>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ year: string }> }) {
  const auth = await requireAdmin(req);
  if (auth instanceof NextResponse) return auth;

  const { year: yearStr } = await params;
  const year = parseInt(yearStr);
  const body = await req.json().catch(() => ({}));
  const taxEmail = body.taxEmail as string | undefined;

  if (!taxEmail) return NextResponse.json({ error: "taxEmail required" }, { status: 400 });

  const report = await db.yearEndReport.findUnique({ where: { year } });
  if (!report) return NextResponse.json({ error: "Report not found. Generate it first." }, { status: 404 });

  await resend.emails.send({
    from: FROM_EMAIL,
    to: taxEmail,
    subject: `DADA HOUSE — Annual Tax Report ${year}`,
    html: buildEmail(report as Parameters<typeof buildEmail>[0]),
  });

  await db.yearEndReport.update({
    where: { year },
    data: { taxEmail, sentAt: new Date(), status: "SENT" },
  });

  return NextResponse.json({ ok: true, sentAt: new Date().toISOString() });
}
