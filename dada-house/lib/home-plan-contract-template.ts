/**
 * HTML template for the Annual Home Maintenance Plan Agreement.
 * Stored in MaintenancePlanType.contractHtml.
 * {{PLACEHOLDER}} tokens are replaced at runtime by fillContractHtml().
 *
 * Tokens:
 *   {{AGREEMENT_NUMBER}}   — HMP-XXXXXX
 *   {{AGREEMENT_DATE}}     — date the agreement was created
 *   {{CUSTOMER_NAME}}      — full name
 *   {{CUSTOMER_EMAIL}}
 *   {{CUSTOMER_PHONE}}
 *   {{PROPERTY_ADDRESS}}   — covered property address
 *   {{PLAN_TIER}}          — Standard | Medium | Large
 *   {{HOME_PROFILE}}       — "1-story · up to 1,500 sq ft · 1-car driveway"
 *   {{ANNUAL_PRICE}}       — $389.00 / $589.00 / $789.00
 *   {{MEMBERSHIP_NUMBER}}  — membership number
 *   {{START_DATE}}         — membership start date
 *   {{END_DATE}}           — membership end date (1 year)
 */
export const HOME_PLAN_CONTRACT_HTML = `
<div style="font-family:Georgia,'Times New Roman',serif;color:#1a1a2e;line-height:1.7;max-width:780px;margin:0 auto;">

  <!-- Header -->
  <div style="text-align:center;border-bottom:3px solid #1B3FA8;padding-bottom:20px;margin-bottom:28px;">
    <div style="font-size:11px;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:#F7921A;margin-bottom:4px;">DADA HOUSE</div>
    <h1 style="margin:0;font-size:22px;font-weight:700;color:#1B3FA8;letter-spacing:1px;">Annual Home Maintenance Plan</h1>
    <h2 style="margin:4px 0 0;font-size:16px;font-weight:400;color:#374151;letter-spacing:0.5px;">Service Agreement</h2>
  </div>

  <!-- Agreement Info Bar -->
  <table style="width:100%;border-collapse:collapse;background:#F8FAFF;border:1px solid #dbeafe;border-radius:6px;margin-bottom:28px;">
    <tr>
      <td style="padding:10px 16px;font-size:12px;color:#6b7280;width:50%;border-right:1px solid #dbeafe;">
        <span style="font-weight:700;text-transform:uppercase;letter-spacing:1px;">Agreement No.</span><br>
        <span style="font-size:14px;color:#1B3FA8;font-weight:700;">{{AGREEMENT_NUMBER}}</span>
      </td>
      <td style="padding:10px 16px;font-size:12px;color:#6b7280;">
        <span style="font-weight:700;text-transform:uppercase;letter-spacing:1px;">Date</span><br>
        <span style="font-size:14px;color:#111827;">{{AGREEMENT_DATE}}</span>
      </td>
    </tr>
  </table>

  <!-- Section 1: Parties -->
  <h3 style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:2px;color:#1B3FA8;border-bottom:1px solid #e2e8f0;padding-bottom:6px;margin-top:0;">1. Parties to this Agreement</h3>
  <p style="margin:0 0 8px;">
    <strong>Service Provider:</strong> DADA HOUSE LLC, a Texas limited liability company, with business addresses at
    7001 South Texas 6 STE 246, Houston, TX 77083 (Texas operations) and
    106 Thompson St, Jacksonville, NC 28540 (North Carolina operations).
    Phone: (844) 928-0875 — Email: customerservice@dada-house.com
  </p>
  <p style="margin:0 0 20px;">
    <strong>Client:</strong> {{CUSTOMER_NAME}} — {{CUSTOMER_EMAIL}} — {{CUSTOMER_PHONE}}
  </p>

  <!-- Section 2: Covered Property -->
  <h3 style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:2px;color:#1B3FA8;border-bottom:1px solid #e2e8f0;padding-bottom:6px;">2. Covered Property</h3>
  <table style="width:100%;border-collapse:collapse;background:#fafafa;border:1px solid #e2e8f0;border-radius:6px;margin-bottom:20px;">
    <tr>
      <td style="padding:9px 14px;font-size:13px;color:#6b7280;width:40%;border-bottom:1px solid #e2e8f0;">Service Address</td>
      <td style="padding:9px 14px;font-size:13px;color:#111827;font-weight:600;border-bottom:1px solid #e2e8f0;">{{PROPERTY_ADDRESS}}</td>
    </tr>
    <tr>
      <td style="padding:9px 14px;font-size:13px;color:#6b7280;border-bottom:1px solid #e2e8f0;">Plan Tier</td>
      <td style="padding:9px 14px;font-size:13px;color:#111827;font-weight:600;border-bottom:1px solid #e2e8f0;">{{PLAN_TIER}}</td>
    </tr>
    <tr>
      <td style="padding:9px 14px;font-size:13px;color:#6b7280;border-bottom:1px solid #e2e8f0;">Home Profile</td>
      <td style="padding:9px 14px;font-size:13px;color:#111827;border-bottom:1px solid #e2e8f0;">{{HOME_PROFILE}}</td>
    </tr>
    <tr>
      <td style="padding:9px 14px;font-size:13px;color:#6b7280;">Membership No.</td>
      <td style="padding:9px 14px;font-size:13px;color:#1B3FA8;font-weight:700;">{{MEMBERSHIP_NUMBER}}</td>
    </tr>
  </table>

  <!-- Section 3: Membership Period -->
  <h3 style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:2px;color:#1B3FA8;border-bottom:1px solid #e2e8f0;padding-bottom:6px;">3. Membership Period</h3>
  <p style="margin:0 0 8px;">This Agreement is effective for one (1) year:</p>
  <table style="width:100%;border-collapse:collapse;background:#fafafa;border:1px solid #e2e8f0;border-radius:6px;margin-bottom:20px;">
    <tr>
      <td style="padding:9px 14px;font-size:13px;color:#6b7280;width:40%;border-bottom:1px solid #e2e8f0;">Start Date</td>
      <td style="padding:9px 14px;font-size:13px;color:#111827;font-weight:600;border-bottom:1px solid #e2e8f0;">{{START_DATE}}</td>
    </tr>
    <tr>
      <td style="padding:9px 14px;font-size:13px;color:#6b7280;">End Date</td>
      <td style="padding:9px 14px;font-size:13px;color:#111827;font-weight:600;">{{END_DATE}}</td>
    </tr>
  </table>

  <!-- Section 4: Services -->
  <h3 style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:2px;color:#1B3FA8;border-bottom:1px solid #e2e8f0;padding-bottom:6px;">4. Included Services</h3>
  <p style="margin:0 0 10px;">
    The Client is entitled to <strong>two (2) complete exterior service visits</strong> per membership year,
    scheduled approximately six (6) months apart (spring and fall).
    Each visit includes all of the following:
  </p>

  <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:6px;margin-bottom:8px;">
    <thead>
      <tr style="background:#1B3FA8;color:white;">
        <th style="padding:10px 14px;text-align:left;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1px;width:5%;">#</th>
        <th style="padding:10px 14px;text-align:left;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1px;width:30%;">Service</th>
        <th style="padding:10px 14px;text-align:left;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1px;">What Is Included</th>
      </tr>
    </thead>
    <tbody>
      <tr style="background:#fff;border-bottom:1px solid #e2e8f0;">
        <td style="padding:10px 14px;font-size:13px;color:#6b7280;">1</td>
        <td style="padding:10px 14px;font-size:13px;font-weight:600;color:#1B3FA8;">Exterior House Washing</td>
        <td style="padding:10px 14px;font-size:13px;color:#374151;">
          Soft-wash or low-pressure cleaning of all exterior siding, façade, shutters, and trim.
          Removal of dirt, mold, mildew, algae, bird droppings, and airborne buildup.
          Does not include windows, roof, or interior surfaces.
        </td>
      </tr>
      <tr style="background:#F8FAFF;border-bottom:1px solid #e2e8f0;">
        <td style="padding:10px 14px;font-size:13px;color:#6b7280;">2</td>
        <td style="padding:10px 14px;font-size:13px;font-weight:600;color:#1B3FA8;">AC Condenser Coil Cleaning</td>
        <td style="padding:10px 14px;font-size:13px;color:#374151;">
          Exterior coil fin cleaning of all outdoor AC condenser unit(s) on the property using
          appropriate cleaning solution and water rinse. Improves efficiency and prevents premature failure.
          Does not include refrigerant service, electrical work, or repairs.
        </td>
      </tr>
      <tr style="background:#fff;border-bottom:1px solid #e2e8f0;">
        <td style="padding:10px 14px;font-size:13px;color:#6b7280;">3</td>
        <td style="padding:10px 14px;font-size:13px;font-weight:600;color:#1B3FA8;">Gutter Cleaning</td>
        <td style="padding:10px 14px;font-size:13px;color:#374151;">
          Complete removal of leaves, debris, and blockages from all standard roof gutters and downspouts.
          Includes a water-flow test for all accessible downspouts.
          Does not include gutter repair, guard installation, underground drainage, or gutters not safely accessible.
        </td>
      </tr>
      <tr style="background:#F8FAFF;border-bottom:1px solid #e2e8f0;">
        <td style="padding:10px 14px;font-size:13px;color:#6b7280;">4</td>
        <td style="padding:10px 14px;font-size:13px;font-weight:600;color:#1B3FA8;">Driveway Cleaning</td>
        <td style="padding:10px 14px;font-size:13px;color:#374151;">
          High-pressure washing of the driveway surface (concrete, pavers, or asphalt).
          Includes pre-treatment of oil, grease, and mold stains.
          Does not include sealing, crack repair, or driveways exceeding the size covered by the selected tier.
        </td>
      </tr>
      <tr style="background:#fff;">
        <td style="padding:10px 14px;font-size:13px;color:#6b7280;">5</td>
        <td style="padding:10px 14px;font-size:13px;font-weight:600;color:#1B3FA8;">Preventive Exterior Inspection</td>
        <td style="padding:10px 14px;font-size:13px;color:#374151;">
          Visual inspection of the exterior envelope: roof (from ground), siding, gutters, downspouts,
          fascia, soffit, windows, doors, driveway, walkways, and outdoor AC unit.
          A written inspection report is provided following each visit. No repairs are included.
        </td>
      </tr>
    </tbody>
  </table>
  <p style="font-size:12px;color:#6b7280;font-style:italic;margin:0 0 20px;">
    All five services are performed during each of the two (2) visits included in this membership year.
    Services not completed during a scheduled visit due to weather or property access issues will be rescheduled
    at no additional cost within thirty (30) days.
  </p>

  <!-- Section 5: What Is NOT Included -->
  <h3 style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:2px;color:#1B3FA8;border-bottom:1px solid #e2e8f0;padding-bottom:6px;">5. Services Not Included</h3>
  <p style="margin:0 0 8px;">This Agreement does not cover, and DADA HOUSE is not responsible for:</p>
  <ul style="margin:0 0 20px;padding-left:20px;font-size:13px;color:#374151;line-height:2;">
    <li>HVAC repairs, refrigerant, electrical, or plumbing work of any kind</li>
    <li>Roof repairs, roof washing, or gutter guard installation</li>
    <li>Interior cleaning or interior surfaces of any kind</li>
    <li>Window washing</li>
    <li>Driveway sealing, resurfacing, crack filling, or repair</li>
    <li>Structural repairs, painting, or remodeling</li>
    <li>Removal of standing water, pest control, or landscaping</li>
    <li>Areas of the property that are unsafe, obstructed, or inaccessible at the time of service</li>
    <li>Equipment not located at the covered property address</li>
    <li>Properties exceeding the size limits of the selected tier</li>
  </ul>
  <p style="font-size:12px;color:#6b7280;font-style:italic;margin:0 0 20px;">
    Any service not listed in Section 4 as included requires a separate estimate and service agreement.
    Call (844) 928-0875 or visit dada-house.com/booking to request a quote for additional services.
  </p>

  <!-- Section 6: Pricing and Payment -->
  <h3 style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:2px;color:#1B3FA8;border-bottom:1px solid #e2e8f0;padding-bottom:6px;">6. Membership Price and Payment Terms</h3>
  <table style="width:100%;border-collapse:collapse;background:#fafafa;border:1px solid #e2e8f0;border-radius:6px;margin-bottom:12px;">
    <tr>
      <td style="padding:9px 14px;font-size:13px;color:#6b7280;width:40%;border-bottom:1px solid #e2e8f0;">Annual Membership Price</td>
      <td style="padding:9px 14px;font-size:16px;color:#1B3FA8;font-weight:700;border-bottom:1px solid #e2e8f0;">{{ANNUAL_PRICE}}</td>
    </tr>
    <tr>
      <td style="padding:9px 14px;font-size:13px;color:#6b7280;border-bottom:1px solid #e2e8f0;">Billing Frequency</td>
      <td style="padding:9px 14px;font-size:13px;color:#111827;font-weight:600;border-bottom:1px solid #e2e8f0;">Annual — billed once per membership year</td>
    </tr>
    <tr>
      <td style="padding:9px 14px;font-size:13px;color:#6b7280;border-bottom:1px solid #e2e8f0;">Payment Method</td>
      <td style="padding:9px 14px;font-size:13px;color:#374151;border-bottom:1px solid #e2e8f0;">Secure online payment via Stripe (Visa, Mastercard, Amex, Discover, Apple Pay, Google Pay)</td>
    </tr>
    <tr>
      <td style="padding:9px 14px;font-size:13px;color:#6b7280;">Taxes</td>
      <td style="padding:9px 14px;font-size:13px;color:#374151;">Applicable sales tax may be added at checkout based on the service address jurisdiction</td>
    </tr>
  </table>
  <p style="font-size:13px;color:#374151;margin:0 0 8px;">
    <strong>Automatic Renewal:</strong> Unless the Client cancels at least thirty (30) days before the end of the membership year,
    this Agreement will automatically renew for a successive one-year term at the then-current price for the same tier.
    DADA HOUSE will notify the Client by email at least forty-five (45) days before automatic renewal with the renewal price and
    instructions to cancel.
  </p>
  <p style="font-size:13px;color:#374151;margin:0 0 20px;">
    <strong>Price Adjustments:</strong> The price may change at renewal. DADA HOUSE will not increase the price by more than
    ten percent (10%) in any one renewal year without thirty (30) days' prior written notice.
  </p>

  <!-- Section 7: Scheduling -->
  <h3 style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:2px;color:#1B3FA8;border-bottom:1px solid #e2e8f0;padding-bottom:6px;">7. Scheduling and Access</h3>
  <p style="font-size:13px;color:#374151;margin:0 0 8px;">
    <strong>Scheduling:</strong> Visits are scheduled through the DADA HOUSE Customer Portal at dada-house.com/dashboard,
    by phone at (844) 928-0875, or by email at customerservice@dada-house.com.
    Visits must be scheduled at least three (3) business days in advance.
    DADA HOUSE provides a two (2)-hour arrival window on the scheduled date.
  </p>
  <p style="font-size:13px;color:#374151;margin:0 0 8px;">
    <strong>Rescheduling and Cancellation of Visits:</strong> The Client may reschedule a visit without penalty with at least
    twenty-four (24) hours' notice. Same-day cancellations may forfeit that visit if DADA HOUSE is unable to reschedule
    within thirty (30) days. Unused visits do not carry over to the next membership year.
  </p>
  <p style="font-size:13px;color:#374151;margin:0 0 8px;">
    <strong>Access Requirements:</strong> The Client must ensure unobstructed exterior access to all areas to be serviced
    (siding, gutters, driveway, AC unit) on the scheduled date. If access is not available at the time of arrival,
    the technician will note the inaccessible areas and service them on the rescheduled visit.
  </p>
  <p style="font-size:13px;color:#374151;margin:0 0 20px;">
    <strong>Service Hours:</strong> Visits are performed Monday through Saturday between 8:00 AM and 6:00 PM local time,
    excluding major holidays. DADA HOUSE may adjust scheduling due to severe weather or safety conditions.
  </p>

  <!-- Section 8: Cancellation Policy -->
  <h3 style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:2px;color:#1B3FA8;border-bottom:1px solid #e2e8f0;padding-bottom:6px;">8. Cancellation Policy</h3>
  <p style="font-size:13px;color:#374151;margin:0 0 8px;">
    The Client may cancel this Agreement at any time by contacting DADA HOUSE in writing at
    customerservice@dada-house.com or by calling (844) 928-0875.
  </p>
  <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:6px;margin-bottom:12px;">
    <thead>
      <tr style="background:#f1f5f9;">
        <th style="padding:9px 14px;text-align:left;font-size:12px;color:#374151;font-weight:700;border-bottom:1px solid #e2e8f0;">Cancellation Timing</th>
        <th style="padding:9px 14px;text-align:left;font-size:12px;color:#374151;font-weight:700;border-bottom:1px solid #e2e8f0;">Refund</th>
      </tr>
    </thead>
    <tbody>
      <tr style="border-bottom:1px solid #e2e8f0;">
        <td style="padding:9px 14px;font-size:13px;color:#374151;">Within 3 days of enrollment — no services used</td>
        <td style="padding:9px 14px;font-size:13px;color:#16a34a;font-weight:600;">Full refund</td>
      </tr>
      <tr style="background:#fafafa;border-bottom:1px solid #e2e8f0;">
        <td style="padding:9px 14px;font-size:13px;color:#374151;">After 3 days — no services used</td>
        <td style="padding:9px 14px;font-size:13px;color:#374151;">Pro-rated refund for the unused portion of the membership year</td>
      </tr>
      <tr>
        <td style="padding:9px 14px;font-size:13px;color:#374151;">After one or more visits have been completed</td>
        <td style="padding:9px 14px;font-size:13px;color:#374151;">
          Refund of the pro-rated unused portion, minus the value of completed visits
          (each visit valued at 50% of the annual price)
        </td>
      </tr>
    </tbody>
  </table>
  <p style="font-size:12px;color:#6b7280;font-style:italic;margin:0 0 20px;">
    Refunds are processed within ten (10) business days via the original payment method.
    No refund is issued once both visits have been completed.
  </p>

  <!-- Section 9: Renewal -->
  <h3 style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:2px;color:#1B3FA8;border-bottom:1px solid #e2e8f0;padding-bottom:6px;">9. Renewal Terms</h3>
  <p style="font-size:13px;color:#374151;margin:0 0 8px;">
    This Agreement renews automatically for successive one-year terms unless cancelled by either party.
    To cancel before automatic renewal, the Client must notify DADA HOUSE in writing no later than
    thirty (30) calendar days before the renewal date shown in Section 3.
    DADA HOUSE reserves the right to adjust the tier eligibility at renewal if the property's size or profile has changed.
  </p>
  <p style="font-size:13px;color:#374151;margin:0 0 20px;">
    DADA HOUSE may decline to renew this Agreement with thirty (30) days' written notice.
  </p>

  <!-- Section 10: Limitation of Liability -->
  <h3 style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:2px;color:#1B3FA8;border-bottom:1px solid #e2e8f0;padding-bottom:6px;">10. Limitation of Liability</h3>
  <p style="font-size:13px;color:#374151;margin:0 0 8px;">
    DADA HOUSE's total liability under this Agreement for any claim shall not exceed the annual membership
    price paid by the Client for the current membership year.
    DADA HOUSE is not liable for pre-existing conditions, cosmetic damage, damage caused by factors outside its
    control (weather, age of materials, structural defects), or losses resulting from deferred or refused services.
  </p>
  <p style="font-size:13px;color:#374151;margin:0 0 20px;">
    DADA HOUSE carries general liability insurance.
    The Client acknowledges that exterior maintenance services involve water and pressure equipment and agrees
    to remove or protect outdoor furniture, vehicles, and sensitive items before each scheduled visit.
  </p>

  <!-- Section 11: Property Representations -->
  <h3 style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:2px;color:#1B3FA8;border-bottom:1px solid #e2e8f0;padding-bottom:6px;">11. Client Representations</h3>
  <p style="font-size:13px;color:#374151;margin:0 0 20px;">
    By signing this Agreement, the Client confirms that: (a) they are the owner of the property or are authorized
    to approve services at the stated address; (b) the property information provided (number of floors, square footage,
    driveway size) is accurate and corresponds to the selected tier; (c) they have read and understand the included
    and excluded services described in Sections 4 and 5; and (d) they consent to receiving service-related
    communications by email and SMS.
  </p>

  <!-- Section 12: Governing Law -->
  <h3 style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:2px;color:#1B3FA8;border-bottom:1px solid #e2e8f0;padding-bottom:6px;">12. Governing Law and Dispute Resolution</h3>
  <p style="font-size:13px;color:#374151;margin:0 0 8px;">
    This Agreement shall be governed by the laws of the state in which the covered property is located —
    the State of Texas for properties in Texas, and the State of North Carolina for properties in North Carolina —
    without regard to conflict-of-law principles.
  </p>
  <p style="font-size:13px;color:#374151;margin:0 0 20px;">
    Any dispute arising from this Agreement that cannot be resolved informally shall be submitted to binding
    arbitration under the rules of the American Arbitration Association in the county where the covered property
    is located. Each party bears its own attorneys' fees and costs.
    Nothing in this section prevents either party from seeking injunctive relief in a court of competent jurisdiction.
  </p>

  <!-- Section 13: Electronic Signature -->
  <h3 style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:2px;color:#1B3FA8;border-bottom:1px solid #e2e8f0;padding-bottom:6px;">13. Electronic Signature</h3>
  <p style="font-size:13px;color:#374151;margin:0 0 20px;">
    The Client and DADA HOUSE agree that electronic signatures are legally binding and have the same legal
    effect as handwritten signatures under the Electronic Signatures in Global and National Commerce Act (E-SIGN Act,
    15 U.S.C. § 7001 et seq.) and applicable state e-signature laws, including the Texas Business &amp;
    Commerce Code Chapter 322 and the North Carolina Uniform Electronic Transactions Act (N.C.G.S. § 66-311 et seq.).
    This Agreement may be executed electronically and delivered by electronic means.
  </p>

  <!-- Section 14: Entire Agreement -->
  <h3 style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:2px;color:#1B3FA8;border-bottom:1px solid #e2e8f0;padding-bottom:6px;">14. Entire Agreement</h3>
  <p style="font-size:13px;color:#374151;margin:0 0 20px;">
    This Agreement constitutes the entire agreement between the parties with respect to the Annual Home Maintenance Plan
    and supersedes all prior oral or written representations. Any modification to this Agreement must be made in writing
    and signed by both parties. If any provision of this Agreement is found to be unenforceable, the remaining provisions
    shall remain in full force and effect.
  </p>

  <!-- Section 15: Contact and Notices -->
  <h3 style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:2px;color:#1B3FA8;border-bottom:1px solid #e2e8f0;padding-bottom:6px;">15. Contact Information and Notices</h3>
  <p style="font-size:13px;color:#374151;margin:0 0 20px;">
    All notices to DADA HOUSE must be sent to <strong>customerservice@dada-house.com</strong> or by certified mail to
    7001 South Texas 6 STE 246, Houston, TX 77083.
    Notices to the Client will be sent to the email address on file. The Client is responsible for keeping their
    contact information current in the DADA HOUSE Customer Portal.
  </p>

  <!-- Signature Block -->
  <div style="border:2px solid #1B3FA8;border-radius:8px;padding:20px;margin-top:32px;background:#F8FAFF;">
    <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:2px;color:#1B3FA8;margin-bottom:16px;">Agreement Acceptance</div>
    <p style="font-size:13px;color:#374151;margin:0 0 16px;">
      By signing below, the Client confirms they have read, understood, and agree to all terms and conditions
      of this Annual Home Maintenance Plan Agreement, including the payment authorization, automatic renewal terms,
      cancellation policy, and limitation of liability.
    </p>
    <table style="width:100%;border-collapse:collapse;">
      <tr>
        <td style="padding:0 24px 0 0;width:50%;vertical-align:top;">
          <div style="font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;">Client Signature</div>
          <div style="border-bottom:1px solid #374151;min-height:48px;margin-bottom:6px;"></div>
          <div style="font-size:12px;color:#374151;margin-bottom:12px;font-weight:600;">{{CUSTOMER_NAME}}</div>
          <div style="font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px;">Date</div>
          <div style="border-bottom:1px solid #374151;min-height:28px;"></div>
        </td>
        <td style="padding:0 0 0 24px;width:50%;vertical-align:top;">
          <div style="font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;">DADA HOUSE Representative</div>
          <div style="border-bottom:1px solid #374151;min-height:48px;margin-bottom:6px;"></div>
          <div style="font-size:12px;color:#374151;margin-bottom:12px;font-weight:600;">DADA HOUSE LLC</div>
          <div style="font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px;">Date</div>
          <div style="border-bottom:1px solid #374151;min-height:28px;"></div>
        </td>
      </tr>
    </table>
  </div>

  <!-- Footer -->
  <div style="margin-top:28px;padding-top:16px;border-top:1px solid #e2e8f0;text-align:center;font-size:11px;color:#9ca3af;">
    <strong>DADA HOUSE LLC</strong> · Houston, TX 77083 · Jacksonville, NC 28540<br>
    (844) 928-0875 · customerservice@dada-house.com · dada-house.com<br>
    Annual Home Maintenance Plan Agreement · Agreement No. {{AGREEMENT_NUMBER}}
  </div>

</div>
`;

/** Signature statement stored with the electronic signature record (evidence). */
export const HOME_PLAN_SIGNATURE_STATEMENT =
  "I have read and agree to the DADA HOUSE Annual Home Maintenance Plan Agreement, including the payment terms, automatic renewal terms, cancellation policy, and electronic signature consent.";
