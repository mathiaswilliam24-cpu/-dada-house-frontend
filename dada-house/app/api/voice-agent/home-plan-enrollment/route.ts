import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { voiceAuthError, toolArgs, digits10, alertOffice, vapiTool } from "@/lib/voice-agent";
import { sendOutboundSms, DoNotContactError } from "@/lib/messaging";
import { sendTrackedEmail } from "@/lib/customer-email";

export const dynamic = "force-dynamic";

const schema = z.object({
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().min(1).max(60),
  phone: z.string().trim().min(10).max(20),
  email: z.string().trim().email().max(120),
  address: z.string().trim().min(3).max(150).optional().nullable(),
  city: z.string().trim().min(1).max(80).optional().nullable(),
  state: z.string().trim().max(2).optional().nullable(),
  zipCode: z.string().trim().max(10).optional().nullable(),
  language: z.enum(["en", "fr", "es"]).default("en"),
  vapiCallId: z.string().max(100).optional().nullable(),
});

const MSG = {
  en: {
    sms: (n: string, l: string) =>
      `DADA HOUSE: Hi ${n}, here is your secure link to enroll in the Home Maintenance Plan (from $389/year — 2 exterior service visits). Enter your home details to see your exact price: ${l}. Your plan becomes active once payment is confirmed.`,
    subj: "Complete your DADA HOUSE Home Maintenance Plan enrollment",
    hello: (n: string) => `Hi ${n},`,
    body: () =>
      `Thank you for choosing the DADA HOUSE Home Maintenance Plan. Use the secure link below to enter your home details, see your exact price, and complete enrollment. Your plan includes 2 complete exterior service visits per year (house washing, AC condenser coil cleaning, gutter cleaning, driveway cleaning, and preventive exterior inspection). Pricing starts at $389/year and is based on your home's size. Your plan becomes active once your payment is confirmed.`,
    btn: "See my price & enroll",
  },
  fr: {
    sms: (n: string, l: string) =>
      `DADA HOUSE : Bonjour ${n}, voici votre lien sécurisé pour vous inscrire au Plan de Maintenance Résidentielle (à partir de 389 $/an — 2 visites d'entretien extérieur). Renseignez les caractéristiques de votre maison pour voir votre tarif exact : ${l}. Votre plan sera actif dès que le paiement sera confirmé.`,
    subj: "Finalisez votre inscription au Plan de Maintenance Résidentielle DADA HOUSE",
    hello: (n: string) => `Bonjour ${n},`,
    body: () =>
      `Merci d'avoir choisi le Plan de Maintenance Résidentielle DADA HOUSE. Utilisez le lien sécurisé ci-dessous pour renseigner les caractéristiques de votre maison, voir votre tarif exact et finaliser votre inscription. Le plan comprend 2 visites d'entretien extérieur complètes par an. Le tarif démarre à 389 $/an selon la taille de votre maison. Votre plan sera actif dès que le paiement sera confirmé.`,
    btn: "Voir mon tarif et m'inscrire",
  },
  es: {
    sms: (n: string, l: string) =>
      `DADA HOUSE: Hola ${n}, este es su enlace seguro para inscribirse en el Plan de Mantenimiento del Hogar (desde $389/año — 2 visitas de servicio exterior). Ingrese los detalles de su hogar para ver su precio exacto: ${l}. Su plan se activa cuando se confirme el pago.`,
    subj: "Complete su inscripción al Plan de Mantenimiento del Hogar DADA HOUSE",
    hello: (n: string) => `Hola ${n},`,
    body: () =>
      `Gracias por elegir el Plan de Mantenimiento del Hogar de DADA HOUSE. Use el enlace seguro para ingresar los detalles de su hogar, ver su precio exacto y completar la inscripción. El plan incluye 2 visitas de servicio exterior completas al año. El precio comienza en $389/año según el tamaño de su hogar. Su plan se activa cuando se confirme el pago.`,
    btn: "Ver mi precio e inscribirme",
  },
};

/**
 * AI receptionist tool — send the Premium Home Maintenance Plan enrollment link by SMS + email.
 * POST { firstName, lastName, phone, email, address?, city?, state?, zipCode?, language, vapiCallId? }
 * Checks for an existing active home plan, then texts + emails the enrollment link.
 * Activation happens only after Stripe confirms payment.
 */
export const POST = vapiTool(async (req: NextRequest) => {
  const denied = voiceAuthError(req);
  if (denied) return denied;

  const parsed = schema.safeParse(await toolArgs(req));
  if (!parsed.success)
    return NextResponse.json(
      {
        ok: false,
        error: "missing_or_invalid",
        fields: parsed.error.issues.map((i) => i.path.join(".")),
        message: "Some information is missing or invalid — confirm these fields with the caller and try again.",
      },
      { status: 400 }
    );
  const d = parsed.data;

  // Check for an existing active home plan (planType.annualPrice >= 300 distinguishes from HVAC plans)
  const existing = await db.customer.findFirst({
    where: { phone: { contains: digits10(d.phone) } },
    select: {
      id: true,
      maintenanceContracts: {
        where: {
          status: { in: ["ACTIVE", "PAID", "PAST_DUE"] },
          planType: { annualPrice: { gte: 300 } },
        },
        select: { id: true },
      },
    },
  });
  if (existing?.maintenanceContracts.length) {
    return NextResponse.json({
      ok: false,
      error: "already_member",
      message:
        "This phone number already has an active Premium Home Maintenance Plan. Offer to transfer the caller to the office if they need help managing their plan.",
    });
  }

  const base = (process.env.NEXT_PUBLIC_APP_URL || "https://dada-house.com").replace(/\/$/, "");
  const link = `${base}/home-maintenance-plan/enroll`;
  const m = MSG[d.language];

  let sms: "sent" | "failed" | "opted_out" = "failed";
  let email: "sent" | "failed" = "failed";

  try {
    await sendOutboundSms(d.phone, m.sms(d.firstName, link));
    sms = "sent";
  } catch (e) {
    sms = e instanceof DoNotContactError ? "opted_out" : "failed";
    if (!(e instanceof DoNotContactError)) console.error("home-plan sms", e);
  }

  try {
    const r = await sendTrackedEmail({
      to: d.email,
      subject: m.subj,
      customerId: existing?.id ?? null,
      html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#111"><h2 style="color:#1B3FA8">DADA HOUSE</h2><p>${m.hello(d.firstName)}</p><p>${m.body()}</p><p><a href="${link}" style="display:inline-block;background:#F7921A;color:#fff;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:bold">${m.btn}</a></p><p style="color:#666;font-size:12px">${link}</p></div>`,
      text: `${m.hello(d.firstName)}\n\n${m.body()}\n\n${link}`,
    });
    email = r.error ? "failed" : "sent";
  } catch (e) {
    console.error("home-plan email", e);
  }

  const addressLine = d.address
    ? `${d.address}, ${d.city ?? ""} ${d.state ?? ""} ${d.zipCode ?? ""}`.trim()
    : "address not provided";

  await alertOffice({
    title: "Home Maintenance Plan interest (AI receptionist) — link sent",
    url: "/admin/maintenance-plans",
    tag: `home-plan-${digits10(d.phone).slice(-6)}`,
    text: `${d.firstName} ${d.lastName} — ${d.phone}\n${d.email}\n${addressLine}\nLink sent: SMS ${sms}, email ${email}.`,
  }).catch(console.error);

  const delivered = sms === "sent" || email === "sent";
  return NextResponse.json({
    ok: delivered,
    delivery: { sms, email },
    message: delivered
      ? `Secure enrollment link sent by ${[sms === "sent" ? "text" : null, email === "sent" ? "email" : null].filter(Boolean).join(" and ")}. Tell the caller the link will show their exact price based on their home profile (from $389/year for 1-story homes up to 1,500 sq ft, $589 for 2-story homes up to 2,500 sq ft, $789 for larger 2-story homes). Their plan becomes active once payment is completed online.`
      : "The enrollment link could not be delivered by text or email. Do not say it was sent; confirm the phone number and email address or offer a callback.",
  });
});
