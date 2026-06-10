import jsPDF from "jspdf";
import autoTable, { type RowInput } from "jspdf-autotable";

// D-Core brand palette (RGB)
const NAVY      = [15, 36, 68] as const;
const NAVY_MID  = [10, 22, 40] as const;
const GOLD      = [201, 168, 76] as const;
const GOLD_DARK = [120, 80, 20] as const;
const SILVER    = [159, 179, 200] as const;
const SLATE     = [90, 110, 130] as const;
const WHITE     = [255, 255, 255] as const;
const AMBER_BG  = [100, 55, 5] as const;
const AMBER_TXT = [255, 185, 60] as const;
const OFF_WHITE = [230, 235, 240] as const;

type RGB = readonly [number, number, number];

function setFill(doc: jsPDF, c: RGB)  { doc.setFillColor(c[0], c[1], c[2]); }
function setTxt(doc: jsPDF, c: RGB)   { doc.setTextColor(c[0], c[1], c[2]); }
function setDraw(doc: jsPDF, c: RGB)  { doc.setDrawColor(c[0], c[1], c[2]); }

function fmt(n?: number | null): string {
  if (n == null || n === 0) return "—";
  return `£${n.toLocaleString("en-GB")}`;
}

export interface EstimateForPdf {
  id: number;
  clientName: string;
  clientEmail?: string | null;
  clientPhone?: string | null;
  postcode?: string | null;
  address?: string | null;
  projectType: string;
  propertyType?: string | null;
  approximateSize?: string | null;
  scope?: string | null;
  standardLevel?: string | null;
  materialsBy?: string | null;
  guidePriceLow?: number | null;
  guidePriceHigh?: number | null;
  labourDays?: number | null;
  dayRate?: number | null;
  materialAllowance?: number | null;
  preliminaries?: number | null;
  waste?: number | null;
  accessParking?: number | null;
  contingencyPct?: number | null;
  ohpPct?: number | null;
  vatIncluded?: boolean | null;
  totalExVat?: number | null;
  totalIncVat?: number | null;
  assumptions?: string | null;
  exclusions?: string | null;
  siteVisitRequired?: boolean | null;
  siteVisitDate?: string | null;
  siteVisitNotes?: string | null;
  status: string;
  notes?: string | null;
  createdAt: string;
}

const PROJECT_TYPE_LABELS: Record<string, string> = {
  house_extension:    "House Extension",
  loft_conversion:    "Loft Conversion",
  new_build:          "New Build",
  refurbishment:      "Full Refurbishment",
  bathroom:           "Bathroom Fit-Out",
  kitchen:            "Kitchen Fit-Out",
  structural:         "Structural Works",
  groundworks:        "Groundworks / Foundations",
  roofing:            "Roofing Works",
  plastering:         "Plastering & Dry Lining",
  tiling:             "Tiling Works",
  commercial:         "Commercial Fit-Out",
};

const STANDARD_LABELS: Record<string, string> = {
  basic:    "Basic",
  standard: "Standard",
  premium:  "Premium",
  luxury:   "Luxury / High-Spec",
};

const MATERIALS_LABELS: Record<string, string> = {
  d_core:  "D-Core Supplies",
  client:  "Client Supplies",
  mixed:   "Mixed — agreed per item",
};

function calcTotals(e: EstimateForPdf) {
  const labour     = (e.labourDays ?? 0) * (e.dayRate ?? 0);
  const mats       = e.materialAllowance ?? 0;
  const prelims    = e.preliminaries ?? 0;
  const waste      = e.waste ?? 0;
  const access     = e.accessParking ?? 0;
  const subtotal   = labour + mats + prelims + waste + access;
  const contingency = Math.round(subtotal * (e.contingencyPct ?? 10) / 100);
  const ohp        = Math.round((subtotal + contingency) * (e.ohpPct ?? 15) / 100);
  const totalExVat = subtotal + contingency + ohp;
  const vat        = e.vatIncluded ? Math.round(totalExVat * 0.2) : 0;
  const totalIncVat = totalExVat + vat;
  const guideLow   = Math.round(totalExVat * 0.9 / 500) * 500;
  const guideHigh  = Math.round(totalExVat * 1.15 / 500) * 500;
  return { labour, mats, prelims, waste, access, subtotal, contingency, ohp, totalExVat, vat, totalIncVat, guideLow, guideHigh };
}

function wrapText(doc: jsPDF, text: string, x: number, y: number, maxW: number, lineH: number): number {
  const lines = doc.splitTextToSize(text, maxW) as string[];
  lines.forEach((line, i) => doc.text(line, x, y + i * lineH));
  return y + lines.length * lineH;
}

function sectionHeading(doc: jsPDF, label: string, y: number, marginL: number, contentW: number): number {
  setFill(doc, NAVY_MID);
  doc.rect(marginL, y - 4, contentW, 7, "F");
  setFill(doc, GOLD);
  doc.rect(marginL, y - 4, 2.5, 7, "F");
  setTxt(doc, GOLD);
  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.text(label.toUpperCase(), marginL + 6, y + 0.2);
  return y + 8;
}

function maybeNewPage(doc: jsPDF, y: number, needed = 20): number {
  if (y + needed > 278) {
    doc.addPage();
    return 20;
  }
  return y;
}

export function downloadEstimatePdf(estimate: EstimateForPdf): void {
  const doc  = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const W    = 210;
  const ML   = 14;               // left margin
  const MR   = 14;               // right margin
  const CW   = W - ML - MR;      // content width

  // ── HEADER BAND ────────────────────────────────────────────────────────
  setFill(doc, NAVY);
  doc.rect(0, 0, W, 44, "F");

  // Gold left stripe
  setFill(doc, GOLD);
  doc.rect(ML, 8, 2.5, 28, "F");

  // Company name
  setTxt(doc, GOLD);
  doc.setFontSize(19);
  doc.setFont("helvetica", "bold");
  doc.text("D-CORE CONSTRUCTION LTD", ML + 7, 20);

  // Tagline
  setTxt(doc, SILVER);
  doc.setFontSize(7.5);
  doc.setFont("helvetica", "normal");
  doc.text("Northolt · Greenford · Ealing · Harrow · Wembley · Uxbridge · West London", ML + 7, 28.5);
  doc.text("07538 001562   ·   info@dcoreconstruction.co.uk   ·   dcoreconstruction.co.uk", ML + 7, 36);

  // Gold separator
  setFill(doc, GOLD);
  doc.rect(0, 44, W, 1.5, "F");

  // ── TITLE ROW ──────────────────────────────────────────────────────────
  let y = 57;

  setTxt(doc, GOLD);
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text("DRAFT ESTIMATE", ML, y);

  // Amber badge
  setFill(doc, AMBER_BG);
  doc.roundedRect(W - MR - 62, y - 7.5, 62, 10, 2, 2, "F");
  setTxt(doc, AMBER_TXT);
  doc.setFontSize(7);
  doc.setFont("helvetica", "bold");
  doc.text("DRAFT — NOT FOR CONTRACT USE", W - MR - 31, y - 0.8, { align: "center" });

  y += 7;

  // Reference + Date
  setTxt(doc, SLATE);
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  const refNo = `EST-${String(estimate.id).padStart(4, "0")}`;
  const genDate = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
  doc.text(`Reference: ${refNo}`, ML, y);
  doc.text(`Generated: ${genDate}`, W - MR, y, { align: "right" });

  y += 11;

  // ── CLIENT & PROJECT TABLE ─────────────────────────────────────────────
  const halfW  = (CW - 4) / 2;
  const lblCol = 32;
  const valCol = halfW - lblCol;

  const projectLabel  = PROJECT_TYPE_LABELS[estimate.projectType] ?? estimate.projectType;
  const standardLabel = STANDARD_LABELS[estimate.standardLevel ?? "standard"] ?? "Standard";
  const materialsLabel = MATERIALS_LABELS[estimate.materialsBy ?? "d_core"] ?? "D-Core Supplies";

  autoTable(doc, {
    startY: y,
    margin: { left: ML, right: MR },
    tableWidth: CW,
    theme: "plain",
    head: [],
    body: [
      [
        { content: "CLIENT DETAILS", styles: { fontStyle: "bold", fontSize: 7, textColor: GOLD as unknown as string, fillColor: NAVY_MID as unknown as string, cellPadding: { top: 2, bottom: 2, left: 3, right: 1 } } },
        { content: "", styles: { fillColor: NAVY_MID as unknown as string } },
        { content: "PROJECT DETAILS", styles: { fontStyle: "bold", fontSize: 7, textColor: GOLD as unknown as string, fillColor: NAVY_MID as unknown as string, cellPadding: { top: 2, bottom: 2, left: 3, right: 1 } } },
        { content: "", styles: { fillColor: NAVY_MID as unknown as string } },
      ],
      ["Name",    estimate.clientName || "—",          "Project Type",  projectLabel],
      ["Email",   estimate.clientEmail || "—",         "Property Type", estimate.propertyType || "—"],
      ["Phone",   estimate.clientPhone || "—",         "Standard",      standardLabel],
      ["Postcode",estimate.postcode || "—",            "Approx. Size",  estimate.approximateSize || "—"],
      ["Address", estimate.address || "—",             "Materials By",  materialsLabel],
    ],
    columnStyles: {
      0: { fontStyle: "bold", fontSize: 8, textColor: SLATE as unknown as string, cellWidth: lblCol, cellPadding: { top: 2, bottom: 2, left: 3, right: 2 } },
      1: { fontSize: 8, textColor: OFF_WHITE as unknown as string, cellWidth: valCol },
      2: { fontStyle: "bold", fontSize: 8, textColor: SLATE as unknown as string, cellWidth: lblCol, cellPadding: { top: 2, bottom: 2, left: 6, right: 2 } },
      3: { fontSize: 8, textColor: OFF_WHITE as unknown as string, cellWidth: valCol },
    },
    styles: {
      fillColor: [12, 26, 50],
      lineColor: [30, 50, 80],
      lineWidth: 0.3,
      fontSize: 8,
      cellPadding: { top: 2.5, bottom: 2.5, left: 3, right: 2 },
    },
    alternateRowStyles: { fillColor: [16, 32, 56] },
  });

  y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 9;

  // ── GUIDE PRICE BOX ────────────────────────────────────────────────────
  const totals = calcTotals(estimate);
  const hasPrice = totals.totalExVat > 0 || (estimate.guidePriceLow && estimate.guidePriceHigh);
  const displayLow  = totals.guideLow  || estimate.guidePriceLow  || 0;
  const displayHigh = totals.guideHigh || estimate.guidePriceHigh || 0;

  if (hasPrice && (displayLow || displayHigh)) {
    y = maybeNewPage(doc, y, 30);

    // Box background
    setFill(doc, [16, 32, 52] as RGB);
    doc.rect(ML, y, CW, 26, "F");
    setFill(doc, GOLD);
    doc.rect(ML, y, 3, 26, "F");

    setTxt(doc, SLATE);
    doc.setFontSize(7.5);
    doc.setFont("helvetica", "normal");
    doc.text("GUIDE PRICE RANGE  (indicative, ex VAT, based on description provided)", ML + 7, y + 8);

    setTxt(doc, GOLD);
    doc.setFontSize(20);
    doc.setFont("helvetica", "bold");
    const priceStr = displayLow && displayHigh
      ? `${fmt(displayLow)}  –  ${fmt(displayHigh)}`
      : fmt(estimate.totalExVat);
    doc.text(priceStr, ML + 7, y + 20);

    setTxt(doc, SLATE);
    doc.setFontSize(7);
    doc.setFont("helvetica", "italic");
    doc.text("Guide price only — formal quotation subject to site survey.", W - MR, y + 20, { align: "right" });

    y += 34;
  }

  // ── SCOPE OF WORKS ─────────────────────────────────────────────────────
  if (estimate.scope?.trim()) {
    y = maybeNewPage(doc, y, 24);
    y = sectionHeading(doc, "Scope of Works", y, ML, CW);
    setTxt(doc, OFF_WHITE);
    doc.setFontSize(8.5);
    doc.setFont("helvetica", "normal");
    y = wrapText(doc, estimate.scope.trim(), ML, y + 2, CW, 5.2) + 8;
  }

  // ── COST BREAKDOWN (internal — only if numbers exist) ─────────────────
  if (totals.totalExVat > 0) {
    y = maybeNewPage(doc, y, 60);
    y = sectionHeading(doc, "Internal Cost Breakdown  (not for client distribution)", y, ML, CW);

    const breakdownBody: RowInput[] = [];
    if (totals.labour > 0)  breakdownBody.push([`Labour — ${estimate.labourDays ?? 0} days @ £${estimate.dayRate ?? 350}/day`, fmt(totals.labour)]);
    if (totals.mats > 0)    breakdownBody.push(["Materials allowance",   fmt(totals.mats)]);
    if (totals.prelims > 0) breakdownBody.push(["Preliminaries",         fmt(totals.prelims)]);
    if (totals.waste > 0)   breakdownBody.push(["Waste disposal",        fmt(totals.waste)]);
    if (totals.access > 0)  breakdownBody.push(["Access / parking",      fmt(totals.access)]);
    breakdownBody.push(
      [{ content: "Subtotal",    styles: { fontStyle: "bold" as const } }, { content: fmt(totals.subtotal),  styles: { fontStyle: "bold" as const } }],
      [`Contingency (${estimate.contingencyPct ?? 10}%)`, fmt(totals.contingency)],
      [`Overhead & Profit (${estimate.ohpPct ?? 15}%)`,   fmt(totals.ohp)],
      [{ content: "TOTAL EX VAT", styles: { fontStyle: "bold" as const, textColor: GOLD as unknown as string } },
       { content: fmt(totals.totalExVat), styles: { fontStyle: "bold" as const, textColor: GOLD as unknown as string } }],
    );
    if (estimate.vatIncluded) {
      breakdownBody.push(
        ["VAT (20%)", fmt(totals.vat)],
        [{ content: "TOTAL INC VAT", styles: { fontStyle: "bold" as const, textColor: GOLD as unknown as string } },
         { content: fmt(totals.totalIncVat), styles: { fontStyle: "bold" as const, textColor: GOLD as unknown as string } }],
      );
    }

    autoTable(doc, {
      startY: y,
      margin: { left: ML, right: MR },
      tableWidth: CW,
      theme: "plain",
      head: [["Item", "Amount"]],
      body: breakdownBody,
      headStyles: {
        fillColor: NAVY_MID as unknown as string,
        textColor: SILVER as unknown as string,
        fontSize: 8,
        fontStyle: "bold",
        cellPadding: { top: 2.5, bottom: 2.5, left: 3, right: 2 },
      },
      styles: {
        fillColor: [12, 26, 50],
        textColor: OFF_WHITE as unknown as string,
        fontSize: 8.5,
        lineColor: [30, 50, 80],
        lineWidth: 0.3,
        cellPadding: { top: 2.5, bottom: 2.5, left: 3, right: 2 },
      },
      alternateRowStyles: { fillColor: [16, 32, 56] },
      columnStyles: { 1: { halign: "right", cellWidth: 30, fontStyle: "bold" } },
    });

    y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 9;
  }

  // ── ASSUMPTIONS ────────────────────────────────────────────────────────
  if (estimate.assumptions?.trim()) {
    y = maybeNewPage(doc, y, 28);
    y = sectionHeading(doc, "Assumptions", y, ML, CW);
    setTxt(doc, OFF_WHITE);
    doc.setFontSize(8.5);
    doc.setFont("helvetica", "normal");
    y = wrapText(doc, estimate.assumptions.trim(), ML, y + 2, CW, 5.2) + 8;
  }

  // ── EXCLUSIONS ─────────────────────────────────────────────────────────
  if (estimate.exclusions?.trim()) {
    y = maybeNewPage(doc, y, 28);
    y = sectionHeading(doc, "Exclusions", y, ML, CW);
    setTxt(doc, [255, 160, 80] as RGB);
    doc.setFontSize(8.5);
    doc.setFont("helvetica", "normal");
    y = wrapText(doc, estimate.exclusions.trim(), ML, y + 2, CW, 5.2) + 8;
  }

  // ── SITE VISIT ─────────────────────────────────────────────────────────
  if (estimate.siteVisitRequired) {
    y = maybeNewPage(doc, y, 20);
    y = sectionHeading(doc, "Site Visit Required", y, ML, CW);
    setTxt(doc, OFF_WHITE);
    doc.setFontSize(8.5);
    doc.setFont("helvetica", "normal");
    if (estimate.siteVisitDate) {
      const d = new Date(estimate.siteVisitDate);
      doc.text(`Scheduled: ${d.toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short" })}`, ML, y + 2);
      y += 7;
    }
    if (estimate.siteVisitNotes?.trim()) {
      y = wrapText(doc, estimate.siteVisitNotes.trim(), ML, y + 2, CW, 5.2);
    }
    y += 8;
  }

  // ── FOOTER ─────────────────────────────────────────────────────────────
  const FOOTER_H = 22;
  const footerY  = 297 - FOOTER_H;

  // Draw footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);

    setFill(doc, NAVY);
    doc.rect(0, footerY, W, FOOTER_H, "F");
    setFill(doc, GOLD);
    doc.rect(0, footerY, W, 0.8, "F");

    setTxt(doc, SLATE);
    doc.setFontSize(7);
    doc.setFont("helvetica", "italic");
    doc.text(
      "This document is a draft guide estimate only, prepared on the basis of information provided. It is not a formal quotation or contract.",
      ML, footerY + 6
    );
    doc.text(
      "All prices are indicative and subject to revision following a site survey. D-Core Construction Ltd · Registered in England and Wales.",
      ML, footerY + 11
    );

    setTxt(doc, SLATE);
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.text(`Page ${p} of ${totalPages}`, W - MR, footerY + 6, { align: "right" });
    doc.text(`${refNo}  ·  ${genDate}`, W - MR, footerY + 11, { align: "right" });
  }

  // ── DOWNLOAD ───────────────────────────────────────────────────────────
  const safeName = estimate.clientName.replace(/[^a-z0-9]/gi, "-").toLowerCase();
  doc.save(`dcore-estimate-${safeName}-${refNo}.pdf`);
}
