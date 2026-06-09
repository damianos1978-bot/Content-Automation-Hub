const COMPANY = {
  name: "D-Core Construction Ltd",
  website: "https://dcoreconstruction.co.uk",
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
  house_extension: ["#HouseExtension", "#HomeExtension", "#ExtensionBuilder", "#PropertyExtension"],
  loft_conversion: ["#LoftConversion", "#LoftExtension", "#LoftRoom", "#AtticConversion"],
  bathroom: ["#BathroomRenovation", "#BathroomRemodel", "#NewBathroom", "#BathroomDesign"],
  kitchen: ["#KitchenRenovation", "#KitchenRemodel", "#NewKitchen", "#KitchenDesign"],
  full_refurbishment: ["#PropertyRefurbishment", "#HouseRefurb", "#HomeRenovation", "#FullRefurb"],
  roofing: ["#RoofingContractor", "#NewRoof", "#RoofRepairs", "#RoofingWorks"],
  landscaping: ["#Landscaping", "#GardenDesign", "#LandscapeGardening", "#GardenMakeover"],
  driveway: ["#Driveway", "#DrivewayConcrete", "#BlockPaving", "#NewDriveway"],
  carpentry: ["#Carpentry", "#Joinery", "#BespokeCarpentry", "#WoodWork"],
  plastering: ["#Plastering", "#PlasteringLondon", "#SkimPlastering", "#WallFinish"],
  painting: ["#PaintingDecorating", "#InteriorPainting", "#ExteriorPainting", "#Decorating"],
  structural_works: ["#StructuralWorks", "#StructuralEngineer", "#LoadBearingWall", "#SteelBeam"],
};

const BASE_HASHTAGS = [
  "#DcoreConstruction",
  "#LondonConstruction",
  "#WestLondon",
  "#LondonBuilder",
  "#ConstructionLondon",
  "#HomeImprovement",
  "#LocalBuilder",
  "#TrustedTradesmen",
];

const LOCAL_KEYWORDS_BASE = [
  "construction company Northolt",
  "builder Greenford",
  "home renovation Ealing",
  "construction services Harrow",
  "builder Wembley",
  "renovation Uxbridge",
  "West London builder",
  "local construction company",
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

export function generateContentPack(
  projectType: string,
  title: string,
  description?: string | null
): GeneratedContent {
  const label = PROJECT_TYPE_LABELS[projectType] ?? projectType;
  const typeHashtags = TYPE_HASHTAGS[projectType] ?? [];
  const hashtags = [...typeHashtags, ...BASE_HASHTAGS];
  const areaList = COMPANY.areas.join(", ");
  const desc = description ?? `a beautiful ${label.toLowerCase()} project`;

  const localKeywords = [
    ...LOCAL_KEYWORDS_BASE,
    `${label.toLowerCase()} Northolt`,
    `${label.toLowerCase()} Ealing`,
    `${label.toLowerCase()} West London`,
    `${label.toLowerCase()} London`,
  ];

  const googleBusiness = `✅ New Project Completed: ${title}

${COMPANY.name} has recently completed ${desc} in ${COMPANY.areas[Math.floor(Math.random() * COMPANY.areas.length)]}. 

Our expert team delivered exceptional results with the highest quality workmanship. We specialise in ${label.toLowerCase()} across ${areaList} and surrounding areas.

📞 Call us: ${COMPANY.phone}
📧 Email: ${COMPANY.email}
🌐 ${COMPANY.website}

Ask us about your next project — free quotes available!`;

  const facebook = `🏗️ Another Project Done — ${title}!

We're proud to share our latest ${label} project. ${desc.charAt(0).toUpperCase() + desc.slice(1)}, delivered on time and within budget.

At ${COMPANY.name}, we take pride in every job we do — from the smallest repair to full ${label.toLowerCase()} projects across West London.

✅ Fully insured & certified
✅ Free quotes
✅ No job too big or small
✅ Serving: ${areaList}

📞 ${COMPANY.phone} | 🌐 ${COMPANY.website}

Tag someone who needs ${label.toLowerCase()} work done! 👇

${hashtags.slice(0, 8).join(" ")}`;

  const instagram = `✨ ${title} — just completed!

${desc.charAt(0).toUpperCase() + desc.slice(1)}. Every detail crafted with care by the ${COMPANY.name} team.

We cover ${areaList} and beyond. DM us or call ${COMPANY.phone} for a FREE quote!

${hashtags.join(" ")}`;

  const linkedin = `Proud to share our latest project: ${title}

At ${COMPANY.name}, we recently completed ${desc}. This project demonstrates our commitment to quality craftsmanship and customer satisfaction across West London.

${label} is one of our core specialisms, and our team delivered the project on schedule with attention to every detail.

📍 We serve: ${areaList}
📞 ${COMPANY.phone}
🌐 ${COMPANY.website}

If your business or property requires ${label.toLowerCase()} services, we'd love to discuss how we can help.

${typeHashtags.slice(0, 4).join(" ")} #Construction #LondonBusiness #PropertyDevelopment`;

  const pinterestTitle = `${label} by D-Core Construction Ltd | West London`;

  const pinterestDescription = `Stunning ${label} project completed by D-Core Construction Ltd in West London. Serving Northolt, Greenford, Ealing, Harrow, Wembley and Uxbridge. Free quotes available. Call 07538 001562 or visit dcoreconstruction.co.uk`;

  const youtubeShortsTitle = `${title} — ${label} by D-Core Construction Ltd 🏗️`;

  const youtubeShortsDescription = `Watch our latest ${label} project transformation! ${desc.charAt(0).toUpperCase() + desc.slice(1)}.

📞 ${COMPANY.phone}
📧 ${COMPANY.email}
🌐 ${COMPANY.website}

We serve: ${areaList}

${hashtags.slice(0, 10).join(" ")}`;

  const blogDraft = `# ${title}: A Complete ${label} by D-Core Construction Ltd

## Introduction

${COMPANY.name} recently completed an outstanding ${label.toLowerCase()} project. ${desc.charAt(0).toUpperCase() + desc.slice(1)}, and the results speak for themselves.

## The Project

Our team of expert builders and craftsmen took on this ${label.toLowerCase()} with meticulous planning and execution. From initial consultation through to final handover, every stage was managed professionally.

### Key Highlights

- Expert ${label.toLowerCase()} team with years of experience
- High-quality materials sourced from trusted suppliers
- Project delivered on time and within budget
- Full communication with the client throughout

## Our Process

At D-Core Construction Ltd, our ${label.toLowerCase()} process involves:

1. **Free Consultation** — We visit your property and discuss your vision
2. **Detailed Quote** — Transparent pricing with no hidden costs
3. **Project Planning** — Detailed timeline and material sourcing
4. **Expert Execution** — Our skilled team carries out all work
5. **Final Inspection** — We ensure everything meets our high standards

## Serving West London

We proudly serve ${areaList} and surrounding areas. Whether you're looking for ${label.toLowerCase()} services or any other construction work, ${COMPANY.name} is your trusted local builder.

## Get a Free Quote

Ready to start your own ${label.toLowerCase()} project? Contact us today!

📞 **${COMPANY.phone}**  
📧 **${COMPANY.email}**  
🌐 **${COMPANY.website}**

---

*D-Core Construction Ltd — Your trusted construction partner in West London*`;

  const seoTitle = `${label} in West London | D-Core Construction Ltd | Northolt, Ealing, Harrow`;

  const seoMetaDescription = `Expert ${label.toLowerCase()} services in Northolt, Greenford, Ealing, Harrow, Wembley & Uxbridge. D-Core Construction Ltd — fully insured, free quotes. Call 07538 001562 today.`;

  const imageAltText = `${label} completed by D-Core Construction Ltd in West London — ${title}`;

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
    googleBusiness: "✅ New House Extension completed by D-Core Construction Ltd in West London.",
    facebook: "🏗️ Another beautiful house extension done! Contact D-Core Construction for yours.",
    instagram: "✨ House extension transformation — swipe to see the before & after!",
    linkedin: "Proud to share our latest house extension project in West London.",
    hashtags: ["#HouseExtension", "#DcoreConstruction", "#WestLondon", "#LondonBuilder"],
  },
  {
    projectType: "loft_conversion",
    name: "Loft Conversion — Standard Template",
    description: "For Velux, dormer or hip-to-gable conversions",
    googleBusiness: "✅ Loft Conversion completed — adding space and value to a West London home.",
    facebook: "🏗️ Another stunning loft conversion by D-Core! Turn that unused loft into a room.",
    instagram: "✨ Loft conversion complete! More space, more light, more value. 🏠",
    linkedin: "D-Core Construction Ltd completes another high-quality loft conversion in West London.",
    hashtags: ["#LoftConversion", "#DcoreConstruction", "#WestLondon", "#LoftRoom"],
  },
  {
    projectType: "bathroom",
    name: "Bathroom Renovation — Standard Template",
    description: "For full bathroom refits and wet rooms",
    googleBusiness: "✅ Beautiful bathroom renovation completed in West London by D-Core Construction Ltd.",
    facebook: "🚿 Dream bathroom delivered! We design and build stunning bathrooms across West London.",
    instagram: "✨ Bathroom transformation complete! From dated to stunning. 🛁",
    linkedin: "Another quality bathroom renovation delivered by D-Core Construction Ltd.",
    hashtags: ["#BathroomRenovation", "#DcoreConstruction", "#WestLondon", "#NewBathroom"],
  },
  {
    projectType: "kitchen",
    name: "Kitchen Renovation — Standard Template",
    description: "For full kitchen refits and extensions",
    googleBusiness: "✅ Kitchen renovation completed — the heart of the home transformed by D-Core.",
    facebook: "🍳 Another dream kitchen delivered! D-Core transforms kitchens across West London.",
    instagram: "✨ Kitchen renovation done! The heart of the home, reimagined. 🍴",
    linkedin: "D-Core Construction Ltd delivers another stunning kitchen renovation in West London.",
    hashtags: ["#KitchenRenovation", "#DcoreConstruction", "#WestLondon", "#NewKitchen"],
  },
  {
    projectType: "full_refurbishment",
    name: "Full Refurbishment — Standard Template",
    description: "For whole-house or commercial property refurbishments",
    googleBusiness: "✅ Full property refurbishment complete — total transformation by D-Core Construction.",
    facebook: "🏗️ Complete property transformation! D-Core handles full refurbs across West London.",
    instagram: "✨ Full house refurbishment — from top to bottom, we do it all. 🏠",
    linkedin: "D-Core Construction Ltd completes a full property refurbishment in West London.",
    hashtags: ["#FullRefurbishment", "#DcoreConstruction", "#WestLondon", "#PropertyRenovation"],
  },
  {
    projectType: "roofing",
    name: "Roofing — Standard Template",
    description: "For new roofs, repairs and flat roofs",
    googleBusiness: "✅ Roofing project complete — protecting West London homes with quality roofing.",
    facebook: "🏠 New roof installed! D-Core provides quality roofing across West London.",
    instagram: "✨ Roofing complete — keeping your home safe and dry. ☔",
    linkedin: "D-Core Construction Ltd delivers quality roofing works across West London.",
    hashtags: ["#Roofing", "#DcoreConstruction", "#WestLondon", "#NewRoof"],
  },
  {
    projectType: "landscaping",
    name: "Landscaping — Standard Template",
    description: "For garden designs, patios and outdoor spaces",
    googleBusiness: "✅ Garden landscaping complete — transforming outdoor spaces in West London.",
    facebook: "🌿 Beautiful garden transformation! D-Core turns gardens into outdoor living spaces.",
    instagram: "✨ Landscaping done — your dream garden awaits! 🌱",
    linkedin: "D-Core Construction Ltd transforms outdoor spaces with expert landscaping across West London.",
    hashtags: ["#Landscaping", "#DcoreConstruction", "#WestLondon", "#GardenDesign"],
  },
  {
    projectType: "driveway",
    name: "Driveway — Standard Template",
    description: "For block paving, concrete and resin driveways",
    googleBusiness: "✅ New driveway installed — enhancing kerb appeal in West London.",
    facebook: "🚗 New driveway installed! D-Core creates stunning driveways across West London.",
    instagram: "✨ Driveway transformation — kerb appeal on point! 🏡",
    linkedin: "D-Core Construction Ltd installs quality driveways across West London.",
    hashtags: ["#Driveway", "#DcoreConstruction", "#WestLondon", "#BlockPaving"],
  },
  {
    projectType: "carpentry",
    name: "Carpentry — Standard Template",
    description: "For bespoke carpentry, joinery and fitted furniture",
    googleBusiness: "✅ Bespoke carpentry complete — crafted to perfection by D-Core Construction.",
    facebook: "🪵 Beautiful carpentry by D-Core! Custom crafted for West London homes.",
    instagram: "✨ Carpentry complete — every detail crafted with care. 🪚",
    linkedin: "D-Core Construction Ltd delivers bespoke carpentry and joinery across West London.",
    hashtags: ["#Carpentry", "#DcoreConstruction", "#WestLondon", "#BespokeCarpentry"],
  },
  {
    projectType: "plastering",
    name: "Plastering — Standard Template",
    description: "For skim plastering, dry lining and rendering",
    googleBusiness: "✅ Plastering complete — smooth, perfect finish by D-Core Construction Ltd.",
    facebook: "✅ Another perfect plaster finish by D-Core! Quality plastering across West London.",
    instagram: "✨ Plastering done — flawless finish every time. 🏠",
    linkedin: "D-Core Construction Ltd provides quality plastering across West London.",
    hashtags: ["#Plastering", "#DcoreConstruction", "#WestLondon", "#PlasteringLondon"],
  },
  {
    projectType: "painting",
    name: "Painting & Decorating — Standard Template",
    description: "For interior and exterior painting and decorating",
    googleBusiness: "✅ Painting & decorating complete — fresh, vibrant finish by D-Core Construction.",
    facebook: "🎨 Fresh paint, fresh look! D-Core delivers quality painting & decorating in West London.",
    instagram: "✨ Painting & decorating done — colour changes everything! 🎨",
    linkedin: "D-Core Construction Ltd delivers quality painting & decorating across West London.",
    hashtags: ["#PaintingDecorating", "#DcoreConstruction", "#WestLondon", "#InteriorPainting"],
  },
  {
    projectType: "structural_works",
    name: "Structural Works — Standard Template",
    description: "For RSJ beams, load-bearing walls and structural alterations",
    googleBusiness: "✅ Structural works complete — safe, certified work by D-Core Construction Ltd.",
    facebook: "🏗️ Structural works complete! D-Core handles complex structural projects in West London.",
    instagram: "✨ Structural works done — opening up spaces safely. 🏗️",
    linkedin: "D-Core Construction Ltd completes structural works safely across West London.",
    hashtags: ["#StructuralWorks", "#DcoreConstruction", "#WestLondon", "#LoadBearingWall"],
  },
];
