import type { EmailDraft } from "@workspace/db";

const COMPANY = {
  name: "D-Core Construction Ltd",
  website: "dcoreconstruction.co.uk",
  email: "info@dcoreconstruction.co.uk",
  phone: "07538 001562",
  areas: "Northolt, Greenford, Ealing, Harrow, Wembley, Uxbridge and West London",
};

function genId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function generateArchitectOutreachEmail(
  recipientName: string,
  recipientEmail: string,
  company?: string
): EmailDraft {
  const addressee = company ? `${recipientName} at ${company}` : recipientName;
  const greeting = recipientName ? `Dear ${recipientName.split(" ")[0]}` : "Dear Architect";

  const subjectLine = `D-Core Construction Ltd — Reliable Contractor | West London`;

  const body = `${greeting},

I hope this email finds you well.

I'm reaching out from D-Core Construction Ltd — a construction company based in West London. We carry out residential and commercial construction works across ${COMPANY.areas}.

Our services include:
- House extensions and loft conversions
- Full property refurbishments
- Structural works (RSJ beams, load-bearing wall removals)
- Bathroom and kitchen renovations
- Roofing, plastering, and finishing trades

We work regularly alongside architects and designers, and I wanted to reach out to introduce ourselves in case you are looking for a reliable contractor in this area.

We are fully insured, carry out all work to Building Regulations, and are experienced working from architect-drawn plans.

I have attached our company brochure for your reference. If you have any projects coming up in West London that you would be looking to tender, we would welcome the opportunity to quote.

Please feel free to call or email at any time.

Kind regards,

D-Core Construction Ltd
📞 ${COMPANY.phone}
📧 ${COMPANY.email}
🌐 ${COMPANY.website}

---
If you no longer wish to receive correspondence from us, please reply to this email with "Unsubscribe" and we will remove you from our contact list immediately. We do not share your details with third parties.`;

  const followUp1Subject = `Following up — D-Core Construction Ltd`;
  const followUp1Body = `${greeting},

I just wanted to follow up on my previous email introducing D-Core Construction Ltd.

We are a West London construction contractor covering ${COMPANY.areas}. If you have any projects coming up where you need a reliable contractor to quote, we would be glad to hear from you.

📞 ${COMPANY.phone}
📧 ${COMPANY.email}

Kind regards,
D-Core Construction Ltd

---
Reply "Unsubscribe" to be removed from our list.`;

  const followUp2Subject = `Final follow-up — D-Core Construction Ltd`;
  const followUp2Body = `${greeting},

This is our final follow-up. If you are not currently looking for contractors in West London, no problem at all — we will not contact you further.

If anything changes and you do need a contractor for a West London project, please keep our details:

${COMPANY.name}
📞 ${COMPANY.phone}
📧 ${COMPANY.email}
🌐 ${COMPANY.website}

We cover ${COMPANY.areas}.

Thank you for your time.

Kind regards,
D-Core Construction Ltd

---
Reply "Unsubscribe" to be removed from our list.`;

  return {
    id: genId(),
    recipientName,
    recipientEmail,
    company,
    subjectLine,
    body,
    followUp1Subject,
    followUp1Body,
    followUp2Subject,
    followUp2Body,
    status: "draft",
  };
}

export function generateHomeownerOutreachEmail(
  recipientName: string,
  recipientEmail: string,
  projectType?: string,
  projectAddress?: string
): EmailDraft {
  const greeting = recipientName ? `Dear ${recipientName.split(" ")[0]}` : "Dear Homeowner";
  const projectRef = projectAddress ? `regarding the property at ${projectAddress}` : "regarding your property";
  const typeLabel = projectType ?? "construction works";

  const subjectLine = `D-Core Construction Ltd — ${typeLabel.charAt(0).toUpperCase() + typeLabel.slice(1)} Enquiry`;

  const body = `${greeting},

I am writing from D-Core Construction Ltd, a construction company based in West London.

We noticed ${projectRef} may require ${typeLabel} and wanted to get in touch to introduce ourselves.

D-Core Construction Ltd carries out ${typeLabel} and all general construction works across ${COMPANY.areas}. We work with homeowners directly and are happy to visit, take a look, and provide a written quotation at no charge.

Our services include house extensions, loft conversions, full refurbishments, structural works, roofing, bathrooms, kitchens, plastering, and painting and decorating.

If you are interested in obtaining a free quotation, please do not hesitate to get in touch.

📞 ${COMPANY.phone}
📧 ${COMPANY.email}
🌐 ${COMPANY.website}

Kind regards,
D-Core Construction Ltd

---
If you no longer wish to receive correspondence from us, please reply with "Unsubscribe".`;

  const followUp1Subject = `Following up — D-Core Construction Ltd quotation offer`;
  const followUp1Body = `${greeting},

I just wanted to follow up on my previous letter from D-Core Construction Ltd.

We are still happy to visit and provide a free written quotation for any works you may be considering. There is no obligation.

📞 ${COMPANY.phone}
📧 ${COMPANY.email}

Kind regards,
D-Core Construction Ltd

---
Reply "Unsubscribe" to be removed from our list.`;

  const followUp2Subject = `D-Core Construction Ltd — free quotation available`;
  const followUp2Body = `${greeting},

This is our final follow-up. If you do decide to proceed with any construction works in future, please feel free to contact us.

${COMPANY.name}
📞 ${COMPANY.phone}
📧 ${COMPANY.email}
🌐 ${COMPANY.website}

Kind regards,
D-Core Construction Ltd

---
Reply "Unsubscribe" to be removed from our list.`;

  return {
    id: genId(),
    recipientName,
    recipientEmail,
    subjectLine,
    body,
    followUp1Subject,
    followUp1Body,
    followUp2Subject,
    followUp2Body,
    status: "draft",
  };
}

export function generateLetterBody(params: {
  recipientType: "homeowner" | "architect" | "applicant";
  recipientName: string;
  projectType?: string;
  projectAddress?: string;
  applicationRef?: string;
  council?: string;
}): { salutation: string; subject: string; body: string } {
  const { recipientType, recipientName, projectType, projectAddress, applicationRef, council } = params;
  const firstName = recipientName ? recipientName.split(" ")[0] : "";
  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const typeLabel = projectType ?? "construction works";

  if (recipientType === "architect") {
    const salutation = firstName ? `Dear ${firstName}` : "Dear Sir / Madam";
    const subject = `Introduction — D-Core Construction Ltd, West London Contractor`;
    const body = `${today}

${COMPANY.name}
${COMPANY.phone} | ${COMPANY.email}
${COMPANY.website}

${salutation},

I am writing to introduce D-Core Construction Ltd, a construction contractor based in West London.

We carry out residential and commercial construction works across ${COMPANY.areas}, and we are keen to work alongside architects and designers in the area.

${projectAddress ? `We note you are involved with a project at ${projectAddress}${applicationRef ? ` (planning ref: ${applicationRef})` : ""}. ` : ""}Our services include house extensions, loft conversions, full refurbishments, structural works, roofing, bathrooms, kitchens, plastering, and painting and decorating.

We are fully insured and experienced working from architect-drawn plans and to Building Regulations. We would welcome the opportunity to tender for any upcoming projects in West London.

Please find enclosed our company brochure for reference. We would be happy to arrange a brief introduction call or meeting at a time to suit you.

Yours sincerely,

D-Core Construction Ltd
${COMPANY.phone}
${COMPANY.email}
${COMPANY.website}`;

    return { salutation, subject, body };
  }

  // homeowner or applicant
  const salutation = firstName ? `Dear ${firstName}` : "Dear Homeowner";
  const subject = `Free Quotation Available — ${typeLabel.charAt(0).toUpperCase() + typeLabel.slice(1)} | D-Core Construction Ltd`;
  const applicationNote = applicationRef ? ` (planning application reference: ${applicationRef}${council ? `, ${council}` : ""})` : "";
  const addressNote = projectAddress ? ` at ${projectAddress}` : "";

  const body = `${today}

${COMPANY.name}
${COMPANY.phone} | ${COMPANY.email}
${COMPANY.website}

${salutation},

I am writing from D-Core Construction Ltd regarding your proposed ${typeLabel}${addressNote}${applicationNote}.

We are a construction company based in West London, carrying out ${typeLabel} and all general building works across ${COMPANY.areas}.

We would be pleased to offer you a free, no-obligation written quotation for the works. Our team is experienced in all aspects of residential construction and we work directly with homeowners.

To arrange a site visit or to discuss your project, please contact us using the details below.

Yours sincerely,

D-Core Construction Ltd
${COMPANY.phone}
${COMPANY.email}
${COMPANY.website}

---
If you do not wish to receive further correspondence from us, please write to us at the above address or email info@dcoreconstruction.co.uk and we will remove your details from our records.`;

  return { salutation, subject, body };
}
