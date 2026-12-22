export const ONE_TIME_SERVICE_CONTRACT_HTML = `
<div style="font-family:Georgia,'Times New Roman',serif;font-size:13px;line-height:1.7;color:#1a1a2e;max-width:720px;">

<h1 style="font-size:17px;font-weight:700;text-align:center;text-transform:uppercase;letter-spacing:1px;margin:0 0 4px;">DADA HOUSE LLC</h1>
<h2 style="font-size:14px;font-weight:600;text-align:center;margin:0 0 16px;">One-Time Exterior Cleaning Service Agreement</h2>
<div style="text-align:center;font-size:12px;color:#555;margin-bottom:20px;">
  Agreement No.: {{AGREEMENT_NUMBER}} &nbsp;|&nbsp; Date: {{AGREEMENT_DATE}}
</div>
<hr style="border:none;border-top:2px solid #1B3FA8;margin-bottom:20px;" />

<table style="width:100%;font-size:12px;margin-bottom:20px;border-collapse:collapse;">
  <tr>
    <td style="width:50%;vertical-align:top;padding-right:16px;">
      <strong>Service Provider:</strong><br/>
      DADA HOUSE LLC<br/>
      Texas &amp; North Carolina<br/>
      (844) 928-0875<br/>
      customerservice@dada-house.com
    </td>
    <td style="width:50%;vertical-align:top;">
      <strong>Client:</strong><br/>
      {{CUSTOMER_NAME}}<br/>
      {{CUSTOMER_EMAIL}}<br/>
      {{CUSTOMER_PHONE}}
    </td>
  </tr>
</table>

<h3 style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;border-bottom:1px solid #ddd;padding-bottom:4px;margin-top:24px;">Section 1 — Service Details</h3>
<p><strong>Service Address:</strong> {{PROPERTY_ADDRESS}}</p>
<p><strong>Home Profile:</strong> {{HOME_PROFILE}}</p>
<p><strong>Tier:</strong> {{PLAN_TIER}}</p>
<p><strong>Number of Visits:</strong> 1 (one-time, no annual commitment)</p>
<p><strong>Services Included in This Visit:</strong></p>
<ol style="margin:4px 0 12px 20px;padding:0;">
  <li>Exterior House Washing — pressure washing of siding and façade</li>
  <li>AC Condenser Coil Cleaning — outdoor unit cleaning</li>
  <li>Gutter Cleaning — full clear-out of gutters and downspouts</li>
  <li>Driveway Pressure Washing — high-pressure cleaning of driveway surface</li>
  <li>Preventive Exterior Inspection — visual inspection with written report</li>
</ol>
<p>Scheduling will be coordinated by DADA HOUSE within 3–5 business days of payment confirmation. The client will receive an SMS and/or email to confirm the appointment date and time.</p>

<h3 style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;border-bottom:1px solid #ddd;padding-bottom:4px;margin-top:24px;">Section 2 — Pricing &amp; Payment</h3>
<p><strong>Service Fee:</strong> <span style="font-size:16px;font-weight:700;">{{SERVICE_PRICE}}</span> (one-time, flat rate)</p>
<p>Payment is collected at the time of booking via Stripe secure checkout. The fee covers all five (5) services listed above for one (1) visit. No additional charges will be billed unless the client requests extra services at the time of the visit and explicitly agrees to the additional cost in writing or verbally with the technician.</p>
<p><strong>Promotional Codes:</strong> If a valid promotional code is applied at checkout, the discounted amount is the final charge.</p>

<h3 style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;border-bottom:1px solid #ddd;padding-bottom:4px;margin-top:24px;">Section 3 — Terms &amp; Conditions</h3>
<p><strong>3.1 Scheduling &amp; Access.</strong> The client agrees to provide safe, unobstructed access to the property on the scheduled date. If the technician cannot access the property at the agreed time for reasons outside DADA HOUSE's control (locked gate, aggressive animals, no-show), the visit will be rescheduled once at no charge. A second failed access attempt may result in forfeiture of the service fee.</p>
<p><strong>3.2 Cancellation &amp; Rescheduling.</strong> The client may cancel or reschedule at no charge up to 24 hours before the scheduled visit. Cancellations within 24 hours of the visit forfeit 50% of the service fee. Full refunds are issued if DADA HOUSE cancels the visit.</p>
<p><strong>3.3 Satisfaction Guarantee.</strong> If the client is not satisfied with any portion of the service, DADA HOUSE will return within 5 business days to address the issue at no additional charge, provided the concern is reported within 48 hours of the visit.</p>
<p><strong>3.4 Limitation of Liability.</strong> DADA HOUSE's liability for any claim arising out of this agreement is limited to the amount paid for this service. DADA HOUSE is not liable for pre-existing damage, deterioration, or conditions present before the service was performed.</p>
<p><strong>3.5 Electronic Signature.</strong> This agreement is governed by the Electronic Signatures in Global and National Commerce Act (E-SIGN Act, 15 U.S.C. § 7001) and, where applicable, the Texas Uniform Electronic Transactions Act (Tex. Bus. &amp; Com. Code § 322) and North Carolina Uniform Electronic Transactions Act (N.C. Gen. Stat. § 66-311). The client's electronic signature below carries the same legal weight as a handwritten signature.</p>
<p><strong>3.6 Governing Law.</strong> This agreement is governed by the laws of the State of Texas, United States of America.</p>

<div style="margin-top:28px;padding-top:16px;border-top:1px solid #ddd;">
  <p style="font-size:12px;color:#555;margin-bottom:16px;">By signing below, the client acknowledges reading and agreeing to this One-Time Exterior Cleaning Service Agreement in its entirety.</p>
  <table style="width:100%;font-size:12px;">
    <tr>
      <td style="width:60%;padding-right:20px;">
        <strong>Client Signature:</strong><br/>
        <div style="border-bottom:1px solid #333;min-height:40px;margin-top:4px;"></div>
      </td>
      <td style="width:40%;">
        <strong>Date:</strong><br/>
        <div style="border-bottom:1px solid #333;min-height:40px;margin-top:4px;">{{AGREEMENT_DATE}}</div>
      </td>
    </tr>
  </table>
  <p style="margin-top:12px;font-size:12px;"><strong>Printed Name:</strong> {{CUSTOMER_NAME}}</p>
</div>

</div>
`;
