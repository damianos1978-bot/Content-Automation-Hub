const COMPANY = {
  name: "D-Core Construction Ltd",
  website: "dcoreconstruction.co.uk",
  websiteFull: "https://dcoreconstruction.co.uk",
  email: "info@dcoreconstruction.co.uk",
  phone: "07538 001562",
  areas: ["Northolt", "Greenford", "Ealing", "Harrow", "Wembley", "Uxbridge", "West London"],
};

const PROJECT_TYPE_LABELS: Record<string, string> = {
  house_extension: "House Extension",
  loft_conversion: "Loft Conversion",
  bathroom: "Bathroom Renovation",
  kitchen: "Kitchen Renovation",
  full_refurbishment: "Full Property Refurbishment",
  roofing: "Roofing Works",
  landscaping: "Landscaping",
  driveway: "Driveway Installation",
  carpentry: "Carpentry Works",
  plastering: "Plastering",
  painting: "Painting & Decorating",
  structural_works: "Structural Works",
};

const TYPE_HASHTAGS: Record<string, string[]> = {
  house_extension: ["#HouseExtension", "#HomeExtension", "#ExtensionBuilder", "#PropertyExtension", "#RearExtension"],
  loft_conversion: ["#LoftConversion", "#LoftExtension", "#DormerConversion", "#LoftRoom", "#AtticConversion"],
  bathroom: ["#BathroomRenovation", "#BathroomRefit", "#WetRoom", "#NewBathroom", "#BathroomFit"],
  kitchen: ["#KitchenRenovation", "#KitchenFit", "#KitchenRemodel", "#NewKitchen", "#KitchenInstall"],
  full_refurbishment: ["#PropertyRefurbishment", "#HouseRefurb", "#HomeRenovation", "#FullRefurb", "#PropertyRenovation"],
  roofing: ["#RoofingContractor", "#NewRoof", "#RoofRepairs", "#RoofingWorks", "#FlatRoof"],
  landscaping: ["#Landscaping", "#GardenDesign", "#PatioInstallation", "#GardenMakeover", "#OutdoorLiving"],
  driveway: ["#Driveway", "#BlockPaving", "#NewDriveway", "#DrivewayConcrete", "#ResinDriveway"],
  carpentry: ["#Carpentry", "#Joinery", "#BespokeCarpentry", "#FittedFurniture", "#CarpentryLondon"],
  plastering: ["#Plastering", "#SkimPlastering", "#PlasteringLondon", "#DryLining", "#WallFinish"],
  painting: ["#PaintingDecorating", "#InteriorPainting", "#ExteriorPainting", "#Decorating", "#PainterLondon"],
  structural_works: ["#StructuralWorks", "#RSJBeam", "#LoadBearingWall", "#SteelBeam", "#StructuralEngineer"],
};

const BASE_HASHTAGS = [
  "#DcoreConstruction",
  "#WestLondon",
  "#LondonBuilder",
  "#LocalBuilder",
  "#LondonConstruction",
  "#BuilderLondon",
];

const LOCAL_KEYWORDS_BASE = [
  "construction company Northolt",
  "builder Greenford",
  "home renovation Ealing",
  "construction services Harrow",
  "builder Wembley",
  "renovation Uxbridge",
  "West London builder",
  "local builder West London",
];

export interface GeneratedContent {
  googleBusiness: string;
  facebook: string;
  instagram: string;
  linkedin: string;
  pinterestTitle: string;
  pinterestDescription: string;
  youtubeShortsTitle: string;
  youtubeShortsDescription: string;
  blogDraft: string;
  seoTitle: string;
  seoMetaDescription: string;
  imageAltText: string;
  hashtags: string[];
  localKeywords: string[];
}

function extractLocation(title: string, description?: string | null): string | null {
  const text = `${title} ${description ?? ""}`;
  const dashMatch = title.match(/[—\-–]\s*([A-Z][a-zA-Z\s]+?)(?:\s*$|\s*,|\s*\.|$)/);
  if (dashMatch) {
    const loc = dashMatch[1].trim();
    if (loc.length > 2 && loc.length < 30) return loc;
  }
  const inMatch = text.match(/\bin\s+(Northolt|Greenford|Ealing|Harrow|Wembley|Uxbridge|West London|East London|North London|South London|[A-Z][a-z]+(?:\s[A-Z][a-z]+)?)/i);
  if (inMatch) return inMatch[1];
  return null;
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function scopeSentence(description: string | null | undefined, label: string): string {
  if (!description || description.trim().length < 5) return `${label} works.`;
  const s = description.trim().replace(/\.$/, "");
  return cap(s) + ".";
}

function typeWorkDetail(projectType: string): string {
  const details: Record<string, string> = {
    house_extension: "groundworks, foundations, brickwork, roofing, windows and internal fit-out",
    loft_conversion: "structural alterations, dormer framing, roof windows, insulation, staircase, electrics and plastering",
    bathroom: "full strip-out, new suite, tiling, plumbing, electrics and plastering",
    kitchen: "full strip-out, new units, worktops, tiling, plumbing and electrics",
    full_refurbishment: "full strip-out, rewiring, plumbing, plastering, flooring, decoration and fit-out",
    roofing: "roof strip, new battens, felt and tiles, ridge, flashing and guttering",
    landscaping: "groundworks, patio, planting, drainage and fencing",
    driveway: "groundworks, edgings, base course, block paving and drainage",
    carpentry: "bespoke joinery, fitting and finishing",
    plastering: "bonding, hardwall, skim coat and finishing",
    painting: "preparation, priming, filling, painting and final coat",
    structural_works: "structural calculations, steel beam installation, padstones, temporary supports and making good",
  };
  return details[projectType] ?? "full works from start to finish";
}

export function generateContentPack(
  projectType: string,
  title: string,
  description?: string | null
): GeneratedContent {
  const label = PROJECT_TYPE_LABELS[projectType] ?? projectType;
  const typeHashtags = TYPE_HASHTAGS[projectType] ?? [];
  const hashtags = [...typeHashtags, ...BASE_HASHTAGS];
  const location = extractLocation(title, description);
  const locationStr = location ?? "West London";
  const areaList = "Northolt, Greenford, Ealing, Harrow, Wembley, Uxbridge and West London";
  const scope = scopeSentence(description, label);
  const workDetail = typeWorkDetail(projectType);

  const localKeywords = [
    ...LOCAL_KEYWORDS_BASE,
    `${label.toLowerCase()} ${locationStr}`,
    `${label.toLowerCase()} West London`,
    `${label.toLowerCase()} London`,
    `builder ${locationStr}`,
  ];

  // --- Google Business ---
  const googleBusiness = `${label} completed in ${locationStr} — D-Core Construction Ltd

Project: ${title}
Work carried out: ${scope}

We handled the full job including ${workDetail}. The project ran to programme and the client was kept informed throughout.

D-Core Construction Ltd covers ${areaList}.

📞 ${COMPANY.phone}
📧 ${COMPANY.email}
🌐 ${COMPANY.website}

Free quotations available.`;

  // --- Facebook ---
  const facebook = `Just finished this ${label.toLowerCase()} in ${locationStr}.

${scope}

The team handled everything — ${workDetail}. Happy client, clean finish, job done right.

If you're thinking about a ${label.toLowerCase()} in ${areaList} — give us a call or drop us a message. We'll come out, take a look and give you a straight quote.

📞 ${COMPANY.phone}
🌐 ${COMPANY.website}

${typeHashtags.slice(0, 5).join(" ")} ${BASE_HASHTAGS.slice(0, 3).join(" ")}`;

  // --- Instagram ---
  const instagramLocation = location ? `📍 ${location}` : `📍 West London`;
  const instagram = `${label} — ${locationStr}.

${description ? cap(description.trim().replace(/\.$/, "")) + "." : `Full ${label.toLowerCase()} from groundworks to finish.`}

${instagramLocation} | D-Core Construction Ltd
📞 ${COMPANY.phone} | Free quote

${hashtags.join(" ")}`;

  // --- LinkedIn ---
  const linkedin = `${label} — ${locationStr}

We recently completed a ${label.toLowerCase()} for a residential client in ${locationStr}.

Scope of works: ${scope}

The job involved ${workDetail}. We managed the project from initial survey through to handover, coordinating all trades on site.

D-Core Construction Ltd carries out ${label.toLowerCase()} and all general construction works across ${areaList}. We work with homeowners, landlords and property developers.

📞 ${COMPANY.phone}
🌐 ${COMPANY.website}
📧 ${COMPANY.email}

${typeHashtags.slice(0, 3).join(" ")} #Construction #WestLondon #PropertyDevelopment #LondonContractor`;

  // --- Pinterest ---
  const pinterestTitle = `${label} in ${locationStr} | D-Core Construction Ltd | West London Builder`;

  const pinterestDescription = `${label} completed in ${locationStr} by D-Core Construction Ltd. ${scope} Covering Northolt, Greenford, Ealing, Harrow, Wembley, Uxbridge and West London. Call ${COMPANY.phone} or visit ${COMPANY.website} for a free quotation.`;

  // --- YouTube Shorts ---
  const youtubeShortsTitle = `${label} in ${locationStr} | D-Core Construction Ltd`;

  const youtubeShortsDescription = `${label} in ${locationStr} — D-Core Construction Ltd.

${scope}
Works included: ${workDetail}.

We cover ${areaList}.

📞 ${COMPANY.phone}
📧 ${COMPANY.email}
🌐 ${COMPANY.website}

Free quotations available. Call or message us today.

${hashtags.slice(0, 8).join(" ")}`;

  // --- Blog Draft ---
  const blogDraft = `# ${title} — ${label} by D-Core Construction Ltd

## The Project

D-Core Construction Ltd recently completed a ${label.toLowerCase()} in ${locationStr}. ${scope}

The works involved ${workDetail}. We were on site from day one and managed all aspects of the build through to handover.

## What Was Done

${description ? `The client required: ${cap(description.trim().replace(/\.$/, ""))}.` : `This was a full ${label.toLowerCase()} covering all trades.`}

Key works carried out:
- Full survey and programme agreed with client before start
- ${cap(workDetail.split(",")[0] ?? "Site preparation and groundworks")}
- All trades coordinated on site by D-Core
- Site kept clean and secure throughout
- Snagging and final inspection before handover

## About D-Core Construction Ltd

We are a construction company based in West London, carrying out ${label.toLowerCase()} and all general building works across ${areaList}.

We work with homeowners, landlords and property developers. All work is carried out by experienced tradesmen. We are fully insured and provide written quotations.

## Get a Free Quotation

Call us on **${COMPANY.phone}**, email **${COMPANY.email}** or visit **${COMPANY.website}**.

We cover ${areaList}.`;

  // --- SEO ---
  const seoTitle = `${label} in ${locationStr} | D-Core Construction Ltd | West London`;

  const seoMetaDescription = `${label} in ${locationStr} by D-Core Construction Ltd. Covering Northolt, Greenford, Ealing, Harrow, Wembley & Uxbridge. Fully insured, free quotations. Call ${COMPANY.phone}.`;

  const imageAltText = `${label} in ${locationStr} by D-Core Construction Ltd — ${title}`;

  return {
    googleBusiness,
    facebook,
    instagram,
    linkedin,
    pinterestTitle,
    pinterestDescription,
    youtubeShortsTitle,
    youtubeShortsDescription,
    blogDraft,
    seoTitle,
    seoMetaDescription,
    imageAltText,
    hashtags,
    localKeywords,
  };
}

export const TEMPLATE_LIBRARY = [
  {
    projectType: "house_extension",
    name: "House Extension — Standard Template",
    description: "For rear, side or double-storey extensions",
    googleBusiness: `House Extension completed in West London — D-Core Construction Ltd

We handled the full job including groundworks, foundations, brickwork, roofing, windows and internal fit-out. Project ran to programme and the client was kept informed throughout.

D-Core Construction Ltd covers Northolt, Greenford, Ealing, Harrow, Wembley, Uxbridge and West London.

📞 07538 001562 | info@dcoreconstruction.co.uk | dcoreconstruction.co.uk

Free quotations available.`,
    facebook: `Just finished this house extension in West London. The team handled everything from foundations to internal fit-out — clean finish, happy client.

Thinking about an extension? We cover Northolt, Greenford, Ealing, Harrow, Wembley, Uxbridge and West London. Give us a call for a straight quote.

📞 07538 001562 | dcoreconstruction.co.uk`,
    instagram: `House extension — West London. Foundations to finish, all trades covered.

📍 West London | D-Core Construction Ltd
📞 07538 001562 | Free quote

#HouseExtension #ExtensionBuilder #WestLondon #DcoreConstruction #LondonBuilder`,
    linkedin: `House Extension — West London

D-Core Construction Ltd recently completed a residential house extension in West London, managing all trades from groundworks through to final handover. We work with homeowners, landlords and property developers across Northolt, Greenford, Ealing, Harrow, Wembley, Uxbridge and West London.

📞 07538 001562 | dcoreconstruction.co.uk`,
    hashtags: ["#HouseExtension", "#ExtensionBuilder", "#RearExtension", "#DcoreConstruction", "#WestLondon", "#LondonBuilder"],
  },
  {
    projectType: "loft_conversion",
    name: "Loft Conversion — Standard Template",
    description: "For Velux, dormer or hip-to-gable conversions",
    googleBusiness: `Loft Conversion completed in West London — D-Core Construction Ltd

Works included structural alterations, dormer framing, roof windows, insulation, staircase, electrics and plastering. Full conversion handled by our team from start to finish.

D-Core Construction Ltd covers Northolt, Greenford, Ealing, Harrow, Wembley, Uxbridge and West London.

📞 07538 001562 | info@dcoreconstruction.co.uk | dcoreconstruction.co.uk

Free quotations available.`,
    facebook: `Loft conversion done in West London — another unused loft turned into a proper room.

Works included structural alterations, dormer, roof windows, staircase, electrics and plastering. All trades managed by D-Core from start to finish.

📞 07538 001562 | dcoreconstruction.co.uk`,
    instagram: `Loft conversion — West London. Unused loft to finished room.

📍 West London | D-Core Construction Ltd
📞 07538 001562 | Free quote

#LoftConversion #DormerConversion #LoftRoom #DcoreConstruction #WestLondon #LondonBuilder`,
    linkedin: `Loft Conversion — West London

D-Core Construction Ltd completed a loft conversion in West London, covering structural alterations, dormer framing, staircase, electrics and plastering. We manage all trades on site and deliver the full project.

📞 07538 001562 | dcoreconstruction.co.uk`,
    hashtags: ["#LoftConversion", "#DormerConversion", "#LoftRoom", "#DcoreConstruction", "#WestLondon", "#LondonBuilder"],
  },
  {
    projectType: "bathroom",
    name: "Bathroom Renovation — Standard Template",
    description: "For full bathroom refits and wet rooms",
    googleBusiness: `Bathroom Renovation completed in West London — D-Core Construction Ltd

Full strip-out, new suite, tiling, plumbing, electrics and plastering. Everything handled by our team.

D-Core Construction Ltd covers Northolt, Greenford, Ealing, Harrow, Wembley, Uxbridge and West London.

📞 07538 001562 | info@dcoreconstruction.co.uk | dcoreconstruction.co.uk

Free quotations available.`,
    facebook: `Bathroom renovation done in West London. Full strip-out, new suite, tiling, plumbing and electrics — all done by D-Core.

Looking for a bathroom refit? We cover across West London. Message us or call for a quote.

📞 07538 001562 | dcoreconstruction.co.uk`,
    instagram: `Bathroom renovation — West London. Full refit from strip-out to finish.

📍 West London | D-Core Construction Ltd
📞 07538 001562 | Free quote

#BathroomRenovation #BathroomRefit #NewBathroom #DcoreConstruction #WestLondon #LondonBuilder`,
    linkedin: `Bathroom Renovation — West London

D-Core Construction Ltd completed a full bathroom renovation in West London. Works covered full strip-out, new suite, tiling, plumbing, electrics and plastering.

📞 07538 001562 | dcoreconstruction.co.uk`,
    hashtags: ["#BathroomRenovation", "#BathroomRefit", "#NewBathroom", "#DcoreConstruction", "#WestLondon", "#LondonBuilder"],
  },
  {
    projectType: "kitchen",
    name: "Kitchen Renovation — Standard Template",
    description: "For full kitchen refits and extensions",
    googleBusiness: `Kitchen Renovation completed in West London — D-Core Construction Ltd

Full strip-out, new units, worktops, tiling, plumbing and electrics. All trades managed by our team.

D-Core Construction Ltd covers Northolt, Greenford, Ealing, Harrow, Wembley, Uxbridge and West London.

📞 07538 001562 | info@dcoreconstruction.co.uk | dcoreconstruction.co.uk

Free quotations available.`,
    facebook: `Kitchen renovation completed in West London. New units, worktops, tiling, plumbing and electrics — full refit by D-Core.

Need a new kitchen? We work across West London. Call us for a quote.

📞 07538 001562 | dcoreconstruction.co.uk`,
    instagram: `Kitchen renovation — West London. Full refit, all trades covered.

📍 West London | D-Core Construction Ltd
📞 07538 001562 | Free quote

#KitchenRenovation #KitchenFit #NewKitchen #DcoreConstruction #WestLondon #LondonBuilder`,
    linkedin: `Kitchen Renovation — West London

D-Core Construction Ltd completed a full kitchen renovation in West London, covering strip-out, new units, worktops, tiling, plumbing and electrics.

📞 07538 001562 | dcoreconstruction.co.uk`,
    hashtags: ["#KitchenRenovation", "#KitchenFit", "#NewKitchen", "#DcoreConstruction", "#WestLondon", "#LondonBuilder"],
  },
  {
    projectType: "full_refurbishment",
    name: "Full Refurbishment — Standard Template",
    description: "For whole-house or commercial property refurbishments",
    googleBusiness: `Full Property Refurbishment completed in West London — D-Core Construction Ltd

Full strip-out, rewiring, plumbing, plastering, flooring, decoration and fit-out. We managed all trades throughout.

D-Core Construction Ltd covers Northolt, Greenford, Ealing, Harrow, Wembley, Uxbridge and West London.

📞 07538 001562 | info@dcoreconstruction.co.uk | dcoreconstruction.co.uk

Free quotations available.`,
    facebook: `Full property refurbishment done in West London — rewiring, plumbing, plastering, flooring, decoration. The lot.

D-Core managed all trades from start to handover. If you've got a property that needs a full refurb, get in touch.

📞 07538 001562 | dcoreconstruction.co.uk`,
    instagram: `Full refurbishment — West London. From top to bottom, all trades.

📍 West London | D-Core Construction Ltd
📞 07538 001562 | Free quote

#FullRefurbishment #HouseRefurb #PropertyRenovation #DcoreConstruction #WestLondon #LondonBuilder`,
    linkedin: `Full Property Refurbishment — West London

D-Core Construction Ltd completed a full property refurbishment in West London, covering rewiring, plumbing, plastering, flooring, decoration and fit-out. We manage all trades and deliver the project to programme.

📞 07538 001562 | dcoreconstruction.co.uk`,
    hashtags: ["#FullRefurbishment", "#PropertyRefurbishment", "#HouseRefurb", "#DcoreConstruction", "#WestLondon", "#LondonBuilder"],
  },
  {
    projectType: "roofing",
    name: "Roofing — Standard Template",
    description: "For new roofs, repairs and flat roofs",
    googleBusiness: `Roofing Works completed in West London — D-Core Construction Ltd

Roof strip, new battens, felt and tiles, ridge, flashing and guttering. Fully weathertight on completion.

D-Core Construction Ltd covers Northolt, Greenford, Ealing, Harrow, Wembley, Uxbridge and West London.

📞 07538 001562 | info@dcoreconstruction.co.uk | dcoreconstruction.co.uk

Free quotations available.`,
    facebook: `Roofing job done in West London — full strip, new battens, felt, tiles, ridge and guttering. Properly done and weathertight.

If your roof needs attention, give us a call. We cover across West London.

📞 07538 001562 | dcoreconstruction.co.uk`,
    instagram: `Roofing — West London. Full strip and re-roof.

📍 West London | D-Core Construction Ltd
📞 07538 001562 | Free quote

#RoofingWorks #NewRoof #RoofRepairs #DcoreConstruction #WestLondon #LondonBuilder`,
    linkedin: `Roofing Works — West London

D-Core Construction Ltd completed roofing works in West London, covering full strip, new battens, felt and tiles, ridge, flashing and guttering.

📞 07538 001562 | dcoreconstruction.co.uk`,
    hashtags: ["#RoofingWorks", "#NewRoof", "#RoofRepairs", "#DcoreConstruction", "#WestLondon", "#LondonBuilder"],
  },
  {
    projectType: "landscaping",
    name: "Landscaping — Standard Template",
    description: "For garden designs, patios and outdoor spaces",
    googleBusiness: `Landscaping completed in West London — D-Core Construction Ltd

Groundworks, patio, planting, drainage and fencing. Garden transformed from start to finish.

D-Core Construction Ltd covers Northolt, Greenford, Ealing, Harrow, Wembley, Uxbridge and West London.

📞 07538 001562 | info@dcoreconstruction.co.uk | dcoreconstruction.co.uk

Free quotations available.`,
    facebook: `Landscaping job done in West London. Groundworks, new patio, planting, drainage and fencing — garden completely transformed.

Looking to sort your garden? We cover across West London. Call for a quote.

📞 07538 001562 | dcoreconstruction.co.uk`,
    instagram: `Landscaping — West London. Garden transformed.

📍 West London | D-Core Construction Ltd
📞 07538 001562 | Free quote

#Landscaping #PatioInstallation #GardenMakeover #DcoreConstruction #WestLondon #LondonBuilder`,
    linkedin: `Landscaping — West London

D-Core Construction Ltd completed a landscaping project in West London, covering groundworks, patio installation, planting, drainage and fencing.

📞 07538 001562 | dcoreconstruction.co.uk`,
    hashtags: ["#Landscaping", "#PatioInstallation", "#GardenMakeover", "#DcoreConstruction", "#WestLondon", "#LondonBuilder"],
  },
  {
    projectType: "driveway",
    name: "Driveway — Standard Template",
    description: "For block paving, concrete and resin driveways",
    googleBusiness: `Driveway Installation completed in West London — D-Core Construction Ltd

Groundworks, edgings, base course, block paving and drainage. Solid base, clean finish.

D-Core Construction Ltd covers Northolt, Greenford, Ealing, Harrow, Wembley, Uxbridge and West London.

📞 07538 001562 | info@dcoreconstruction.co.uk | dcoreconstruction.co.uk

Free quotations available.`,
    facebook: `New driveway done in West London. Groundworks, edgings, base course, block paving and drainage — solid base, clean finish.

Need a new driveway? We cover across West London. Call for a quote.

📞 07538 001562 | dcoreconstruction.co.uk`,
    instagram: `New driveway — West London. Groundworks to finished paving.

📍 West London | D-Core Construction Ltd
📞 07538 001562 | Free quote

#Driveway #BlockPaving #NewDriveway #DcoreConstruction #WestLondon #LondonBuilder`,
    linkedin: `Driveway Installation — West London

D-Core Construction Ltd completed a driveway installation in West London, covering groundworks, edgings, base course, block paving and drainage.

📞 07538 001562 | dcoreconstruction.co.uk`,
    hashtags: ["#Driveway", "#BlockPaving", "#NewDriveway", "#DcoreConstruction", "#WestLondon", "#LondonBuilder"],
  },
  {
    projectType: "carpentry",
    name: "Carpentry — Standard Template",
    description: "For bespoke carpentry, joinery and fitted furniture",
    googleBusiness: `Carpentry Works completed in West London — D-Core Construction Ltd

Bespoke joinery, fitting and finishing. Made to measure, fitted properly.

D-Core Construction Ltd covers Northolt, Greenford, Ealing, Harrow, Wembley, Uxbridge and West London.

📞 07538 001562 | info@dcoreconstruction.co.uk | dcoreconstruction.co.uk

Free quotations available.`,
    facebook: `Carpentry job done in West London — bespoke joinery, made to measure and fitted properly.

Need a carpenter in West London? Give us a call.

📞 07538 001562 | dcoreconstruction.co.uk`,
    instagram: `Carpentry — West London. Made to measure, fitted properly.

📍 West London | D-Core Construction Ltd
📞 07538 001562 | Free quote

#Carpentry #BespokeCarpentry #FittedFurniture #DcoreConstruction #WestLondon #LondonBuilder`,
    linkedin: `Carpentry Works — West London

D-Core Construction Ltd completed bespoke carpentry and joinery works in West London, covering made-to-measure fitting and finishing.

📞 07538 001562 | dcoreconstruction.co.uk`,
    hashtags: ["#Carpentry", "#BespokeCarpentry", "#FittedFurniture", "#DcoreConstruction", "#WestLondon", "#LondonBuilder"],
  },
  {
    projectType: "plastering",
    name: "Plastering — Standard Template",
    description: "For skim plastering, dry lining and rendering",
    googleBusiness: `Plastering completed in West London — D-Core Construction Ltd

Bonding, hardwall, skim coat and finishing. Flat, smooth and ready for decoration.

D-Core Construction Ltd covers Northolt, Greenford, Ealing, Harrow, Wembley, Uxbridge and West London.

📞 07538 001562 | info@dcoreconstruction.co.uk | dcoreconstruction.co.uk

Free quotations available.`,
    facebook: `Plastering done in West London — bonding, hardwall, skim and finish. Flat, smooth, ready for paint.

Need plastering? We cover across West London. Call for a quote.

📞 07538 001562 | dcoreconstruction.co.uk`,
    instagram: `Plastering — West London. Skim to finish, sharp lines.

📍 West London | D-Core Construction Ltd
📞 07538 001562 | Free quote

#Plastering #SkimPlastering #PlasteringLondon #DcoreConstruction #WestLondon #LondonBuilder`,
    linkedin: `Plastering — West London

D-Core Construction Ltd completed plastering works in West London, covering bonding, hardwall, skim coat and finishing.

📞 07538 001562 | dcoreconstruction.co.uk`,
    hashtags: ["#Plastering", "#SkimPlastering", "#PlasteringLondon", "#DcoreConstruction", "#WestLondon", "#LondonBuilder"],
  },
  {
    projectType: "painting",
    name: "Painting & Decorating — Standard Template",
    description: "For interior and exterior painting and decorating",
    googleBusiness: `Painting & Decorating completed in West London — D-Core Construction Ltd

Preparation, priming, filling, painting and final coat. Clean edges, no mess left behind.

D-Core Construction Ltd covers Northolt, Greenford, Ealing, Harrow, Wembley, Uxbridge and West London.

📞 07538 001562 | info@dcoreconstruction.co.uk | dcoreconstruction.co.uk

Free quotations available.`,
    facebook: `Painting and decorating done in West London — prep, prime, fill, paint, final coat. Clean edges, no mess left behind.

Need a decorator in West London? Call us.

📞 07538 001562 | dcoreconstruction.co.uk`,
    instagram: `Painting & decorating — West London. Prep done right, clean finish.

📍 West London | D-Core Construction Ltd
📞 07538 001562 | Free quote

#PaintingDecorating #InteriorPainting #Decorating #DcoreConstruction #WestLondon #LondonBuilder`,
    linkedin: `Painting & Decorating — West London

D-Core Construction Ltd completed painting and decorating works in West London, covering full preparation, priming, filling and painting throughout.

📞 07538 001562 | dcoreconstruction.co.uk`,
    hashtags: ["#PaintingDecorating", "#InteriorPainting", "#Decorating", "#DcoreConstruction", "#WestLondon", "#LondonBuilder"],
  },
  {
    projectType: "structural_works",
    name: "Structural Works — Standard Template",
    description: "For RSJ beams, load-bearing walls and structural alterations",
    googleBusiness: `Structural Works completed in West London — D-Core Construction Ltd

Structural calculations, steel beam installation, padstones, temporary supports and making good. All work in line with structural engineer's drawings.

D-Core Construction Ltd covers Northolt, Greenford, Ealing, Harrow, Wembley, Uxbridge and West London.

📞 07538 001562 | info@dcoreconstruction.co.uk | dcoreconstruction.co.uk

Free quotations available.`,
    facebook: `Structural works done in West London — steel beam installation, padstones, temporary supports and making good. Done to the structural engineer's spec.

Need structural work carried out? We cover across West London. Call us.

📞 07538 001562 | dcoreconstruction.co.uk`,
    instagram: `Structural works — West London. RSJ in, walls opened up, made good.

📍 West London | D-Core Construction Ltd
📞 07538 001562 | Free quote

#StructuralWorks #RSJBeam #LoadBearingWall #DcoreConstruction #WestLondon #LondonBuilder`,
    linkedin: `Structural Works — West London

D-Core Construction Ltd completed structural works in West London, covering steel beam installation, padstones, temporary supports and making good — all carried out to structural engineer's drawings.

📞 07538 001562 | dcoreconstruction.co.uk`,
    hashtags: ["#StructuralWorks", "#RSJBeam", "#LoadBearingWall", "#SteelBeam", "#DcoreConstruction", "#WestLondon"],
  },
];
