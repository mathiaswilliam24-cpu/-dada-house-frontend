import { resend, FROM_EMAIL } from "@/lib/resend";
import { sendSMS } from "@/lib/twilio";

export interface PMEmailData {
  to: string;
  companyName: string;
  bookingNumber?: string;
  workOrderNumber?: string;
  invoiceNumber?: string;
  amount?: number;
  propertyAddress?: string;
  scheduledDate?: string;
  reportUrl?: string;
  invoiceUrl?: string;
}

export async function sendPMBookingConfirmed(data: PMEmailData) {
  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: data.to,
      subject: `✅ Booking Confirmed — ${data.bookingNumber}`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 32px; background: #f9fafb; border-radius: 12px;">
          <h1 style="color: #f97316; margin: 0 0 8px;">DADA HOUSE</h1>
          <h2 style="color: #111827; margin: 0 0 24px;">Your booking is confirmed!</h2>
          <p style="color: #374151;">Hello <strong>${data.companyName}</strong>,</p>
          <p style="color: #374151;">We've confirmed your cleaning service booking.</p>
          <div style="background: white; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <p style="margin: 4px 0;"><strong>Booking #:</strong> ${data.bookingNumber}</p>
            ${data.propertyAddress ? `<p style="margin: 4px 0;"><strong>Property:</strong> ${data.propertyAddress}</p>` : ""}
            ${data.scheduledDate ? `<p style="margin: 4px 0;"><strong>Scheduled:</strong> ${data.scheduledDate}</p>` : ""}
          </div>
          <p style="color: #374151;">Our team will be in touch before the appointment. You can track the status anytime in your PM portal.</p>
          <p style="color: #6b7280; font-size: 14px; margin-top: 32px;">DADA HOUSE Property Management Services<br>North Carolina</p>
        </div>`,
    });
  } catch (err) {
    console.error("PM booking confirmed email failed:", err);
  }
}

export async function sendPMTeamEnRoute(data: PMEmailData & { phone?: string }) {
  const msg = `DADA HOUSE: Our cleaning team is on the way to ${data.propertyAddress ?? "your property"}. Work order: ${data.workOrderNumber}. Questions? Call us anytime.`;
  if (data.phone) {
    try { await sendSMS(data.phone, msg); } catch (err) { console.error("PM SMS team en route failed:", err); }
  }
  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: data.to,
      subject: `🚐 Team En Route — ${data.workOrderNumber}`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 32px; background: #f9fafb; border-radius: 12px;">
          <h1 style="color: #f97316;">DADA HOUSE</h1>
          <h2 style="color: #111827;">Your cleaning team is on the way!</h2>
          <p style="color: #374151;">Hello <strong>${data.companyName}</strong>,</p>
          <p style="color: #374151;">Our team has checked in and is heading to <strong>${data.propertyAddress ?? "your property"}</strong>.</p>
          <div style="background: white; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <p style="margin: 4px 0;"><strong>Work Order:</strong> ${data.workOrderNumber}</p>
          </div>
          <p style="color: #6b7280; font-size: 14px; margin-top: 32px;">DADA HOUSE Property Management Services</p>
        </div>`,
    });
  } catch (err) {
    console.error("PM team en route email failed:", err);
  }
}

export async function sendPMReportReady(data: PMEmailData & { phone?: string }) {
  const msg = `DADA HOUSE: Your completion report for ${data.workOrderNumber} is ready. Log in to your PM portal to view it.`;
  if (data.phone) {
    try { await sendSMS(data.phone, msg); } catch (err) { console.error("PM SMS report ready failed:", err); }
  }
  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: data.to,
      subject: `📋 Completion Report Ready — ${data.workOrderNumber}`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 32px; background: #f9fafb; border-radius: 12px;">
          <h1 style="color: #f97316;">DADA HOUSE</h1>
          <h2 style="color: #111827;">Your completion report is ready</h2>
          <p style="color: #374151;">Hello <strong>${data.companyName}</strong>,</p>
          <p style="color: #374151;">We've completed the service and your report is now available in your PM portal.</p>
          <div style="background: white; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <p style="margin: 4px 0;"><strong>Work Order:</strong> ${data.workOrderNumber}</p>
            ${data.propertyAddress ? `<p style="margin: 4px 0;"><strong>Property:</strong> ${data.propertyAddress}</p>` : ""}
          </div>
          <p style="color: #374151;">Log in to your PM portal to view before/after photos, task completion details, and recommendations.</p>
          <p style="color: #6b7280; font-size: 14px; margin-top: 32px;">DADA HOUSE Property Management Services</p>
        </div>`,
    });
  } catch (err) {
    console.error("PM report ready email failed:", err);
  }
}

export async function sendPMInvoiceReady(data: PMEmailData & { phone?: string }) {
  const msg = `DADA HOUSE: Invoice ${data.invoiceNumber} for $${data.amount?.toFixed(2)} is ready. Log in to your PM portal to pay.`;
  if (data.phone) {
    try { await sendSMS(data.phone, msg); } catch (err) { console.error("PM SMS invoice ready failed:", err); }
  }
  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: data.to,
      subject: `💳 Invoice ${data.invoiceNumber} — $${data.amount?.toFixed(2)}`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 32px; background: #f9fafb; border-radius: 12px;">
          <h1 style="color: #f97316;">DADA HOUSE</h1>
          <h2 style="color: #111827;">Your invoice is ready</h2>
          <p style="color: #374151;">Hello <strong>${data.companyName}</strong>,</p>
          <div style="background: white; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <p style="margin: 4px 0;"><strong>Invoice:</strong> ${data.invoiceNumber}</p>
            ${data.propertyAddress ? `<p style="margin: 4px 0;"><strong>Property:</strong> ${data.propertyAddress}</p>` : ""}
            <p style="margin: 12px 0 4px; font-size: 20px; font-weight: bold; color: #f97316;">Total Due: $${data.amount?.toFixed(2)}</p>
          </div>
          <p style="color: #374151;">Log in to your PM portal to pay securely via Stripe.</p>
          <p style="color: #6b7280; font-size: 14px; margin-top: 32px;">DADA HOUSE Property Management Services</p>
        </div>`,
    });
  } catch (err) {
    console.error("PM invoice ready email failed:", err);
  }
}

export async function sendPMPaymentConfirmed(data: PMEmailData & { phone?: string }) {
  const msg = `DADA HOUSE: Payment of $${data.amount?.toFixed(2)} received for invoice ${data.invoiceNumber}. Thank you!`;
  if (data.phone) {
    try { await sendSMS(data.phone, msg); } catch (err) { console.error("PM SMS payment confirmed failed:", err); }
  }
  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: data.to,
      subject: `✅ Payment Received — ${data.invoiceNumber}`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 32px; background: #f9fafb; border-radius: 12px;">
          <h1 style="color: #f97316;">DADA HOUSE</h1>
          <h2 style="color: #111827;">Payment received — Thank you!</h2>
          <p style="color: #374151;">Hello <strong>${data.companyName}</strong>,</p>
          <p style="color: #374151;">We've received your payment. Here's your receipt:</p>
          <div style="background: white; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <p style="margin: 4px 0;"><strong>Invoice:</strong> ${data.invoiceNumber}</p>
            <p style="margin: 4px 0; font-size: 18px; font-weight: bold; color: #16a34a;">Amount Paid: $${data.amount?.toFixed(2)}</p>
          </div>
          <p style="color: #6b7280; font-size: 14px; margin-top: 32px;">DADA HOUSE Property Management Services</p>
        </div>`,
    });
  } catch (err) {
    console.error("PM payment confirmed email failed:", err);
  }
}
