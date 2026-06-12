import { useState, useEffect } from "react";
import { Download, Info, Edit2, Check, Copy, Upload, X, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DcoreLogo, DcoreLogoSvgString } from "@/components/dcore-logo";
import { useToast } from "@/hooks/use-toast";

const BRAND_COLOURS = [
  { name: "Navy Deep", hex: "#07101c", label: "Background / Badge Fill" },
  { name: "Navy Mid", hex: "#0f2444", label: "Badge Gradient" },
  { name: "Gold Primary", hex: "#c9a84c", label: "Borders / Main Accent" },
  { name: "Gold Light", hex: "#e8c96a", label: "Text Highlight" },
  { name: "Gold Dark", hex: "#a07830", label: "Shadow / Depth" },
  { name: "Silver", hex: "#9fb3c8", label: "Secondary Text" },
  { name: "Orange", hex: "#f97316", label: "App UI Accent" },
  { name: "Navy UI", hex: "#0a1628", label: "App Background" },
];

const USAGE = [
  { label: "Website header / hero", variant: "compact" as const },
  { label: "Email footer / letterhead", variant: "full" as const },
  { label: "Social media profile photo", variant: "square" as const },
  { label: "Browser tab / favicon", variant: "favicon" as const },
];

function downloadSvg(content: string, filename: string) {
  const blob = new Blob([content], { type: "image/svg+xml" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function AssetCard({
  title,
  subtitle,
  size,
  children,
  onDownload,
  badge,
}: {
  title: string;
  subtitle: string;
  size: string;
  children: React.ReactNode;
  onDownload: () => void;
  badge?: string;
}) {
  return (
    <div className="bg-[#0f1f3d] border border-[#1a3050] rounded-xl overflow-hidden">
      <div className="flex flex-col items-center justify-center p-8 bg-gradient-to-br from-[#071018] to-[#0a1a2c] min-h-[200px]">
        {children}
      </div>
      <div className="p-4 border-t border-[#1a3050]">
        <div className="flex items-start justify-between mb-3">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <h3 className="text-white font-semibold text-sm">{title}</h3>
              {badge && (
                <Badge className="bg-[#c9a84c]/20 text-[#c9a84c] border-[#c9a84c]/30 text-[10px] px-1.5 py-0">
                  {badge}
                </Badge>
              )}
            </div>
            <p className="text-slate-400 text-xs">{subtitle}</p>
          </div>
          <span className="text-[10px] text-slate-600 font-mono bg-[#071018] px-2 py-1 rounded">
            {size}
          </span>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="w-full border-[#c9a84c]/40 text-[#c9a84c] hover:bg-[#c9a84c]/10 hover:border-[#c9a84c]"
          onClick={onDownload}
        >
          <Download className="w-3 h-3 mr-1.5" />
          Download SVG
        </Button>
      </div>
    </div>
  );
}

export default function BrandAssetsPage() {
  const { toast } = useToast();
  const [dsBrothersText, setDsBrothersText] = useState("");
  const [editingStrip, setEditingStrip] = useState(false);
  const [stripInput, setStripInput] = useState("");
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const LOGO_SLOTS = [
    { id: "full", label: "Full Logo", desc: "Letterheads, emails, large displays", aspect: "3:2" },
    { id: "compact", label: "Header Logo", desc: "Website header, sidebar", aspect: "16:5" },
    { id: "square", label: "Square Logo", desc: "Social media profiles", aspect: "1:1" },
    { id: "favicon", label: "Favicon", desc: "Browser tab, app icon", aspect: "1:1" },
    { id: "social_preview", label: "Social Preview", desc: "1200×630 for sharing", aspect: "16:9" },
  ];

  const [uploadedLogos, setUploadedLogos] = useState<Record<string, string>>(() => {
    try { return JSON.parse(localStorage.getItem("dcore_uploaded_logos") ?? "{}"); }
    catch { return {}; }
  });

  const handleLogoUpload = (slotId: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      const next = { ...uploadedLogos, [slotId]: dataUrl };
      setUploadedLogos(next);
      localStorage.setItem("dcore_uploaded_logos", JSON.stringify(next));
      void saveBrandAssetsToApi({ slots: next });
      toast({ title: `${LOGO_SLOTS.find(s => s.id === slotId)?.label ?? "Logo"} uploaded` });
    };
    reader.readAsDataURL(file);
  };

  const removeLogo = (slotId: string) => {
    const next = { ...uploadedLogos };
    delete next[slotId];
    setUploadedLogos(next);
    localStorage.setItem("dcore_uploaded_logos", JSON.stringify(next));
    void saveBrandAssetsToApi({ slots: next });
  };

  const downloadUploadedLogo = (slotId: string) => {
    const dataUrl = uploadedLogos[slotId];
    if (!dataUrl) return;
    const ext = dataUrl.startsWith("data:image/png") ? "png" : dataUrl.startsWith("data:image/svg") ? "svg" : "jpg";
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `dcore-logo-${slotId}.${ext}`;
    a.click();
  };

  const handleSaveStrip = () => {
    setDsBrothersText(stripInput);
    setEditingStrip(false);
    toast({
      title: "Bottom strip updated",
      description: stripInput ? `"${stripInput}" set on all full logos.` : "Strip cleared — showing placeholder.",
    });
  };

  const copyHex = (hex: string) => {
    navigator.clipboard.writeText(hex);
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 1500);
  };

  const fullSvg = DcoreLogoSvgString(dsBrothersText);

  const compactSvg = `<svg viewBox="0 0 190 56" xmlns="http://www.w3.org/2000/svg">
  <rect x="1" y="1" width="188" height="54" rx="3" fill="#0d1f3c" stroke="#c9a84c" stroke-width="1.5"/>
  <rect x="4" y="4" width="182" height="48" rx="1.5" fill="none" stroke="#c9a84c" stroke-width="0.5" opacity="0.35"/>
  <polygon points="10,5 15,10 10,15 5,10" fill="#c9a84c" opacity="0.9"/>
  <polygon points="180,5 185,10 180,15 175,10" fill="#c9a84c" opacity="0.9"/>
  <polygon points="10,41 15,46 10,51 5,46" fill="#c9a84c" opacity="0.9"/>
  <polygon points="180,41 185,46 180,51 175,46" fill="#c9a84c" opacity="0.9"/>
  <text x="95" y="29" text-anchor="middle" fill="#c9a84c" font-size="22" font-weight="900" font-family="Arial Black, Arial, sans-serif" letter-spacing="5">D-CORE</text>
  <line x1="18" y1="36" x2="172" y2="36" stroke="#c9a84c" stroke-width="0.5" opacity="0.5"/>
  <text x="95" y="47" text-anchor="middle" fill="#9fb3c8" font-size="7" font-family="Arial, sans-serif" letter-spacing="3.5">CONSTRUCTION LTD</text>
</svg>`;

  const squareSvg = `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
  <rect x="1.5" y="1.5" width="117" height="117" rx="4" fill="#0d1f3c" stroke="#c9a84c" stroke-width="2.5"/>
  <rect x="6" y="6" width="108" height="108" rx="2" fill="none" stroke="#c9a84c" stroke-width="0.75" opacity="0.4"/>
  <polygon points="14,9 19,14 14,19 9,14" fill="#c9a84c" opacity="0.9"/>
  <polygon points="106,9 111,14 106,19 101,14" fill="#c9a84c" opacity="0.9"/>
  <polygon points="14,101 19,106 14,111 9,106" fill="#c9a84c" opacity="0.9"/>
  <polygon points="106,101 111,106 106,111 101,106" fill="#c9a84c" opacity="0.9"/>
  <text x="60" y="62" text-anchor="middle" fill="#c9a84c" font-size="32" font-weight="900" font-family="Arial Black, Arial, sans-serif" letter-spacing="4">D-CORE</text>
  <line x1="20" y1="72" x2="100" y2="72" stroke="#c9a84c" stroke-width="0.75" opacity="0.6"/>
  <text x="60" y="90" text-anchor="middle" fill="#9fb3c8" font-size="9" font-family="Arial, sans-serif" letter-spacing="3">CONSTRUCTION LTD</text>
</svg>`;

  const faviconSvg = `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
  <rect x="1" y="1" width="46" height="46" rx="4" fill="#0d1f3c" stroke="#c9a84c" stroke-width="2"/>
  <rect x="4" y="4" width="40" height="40" rx="2" fill="none" stroke="#c9a84c" stroke-width="0.5" opacity="0.5"/>
  <text x="24" y="32" text-anchor="middle" fill="#c9a84c" font-size="22" font-weight="900" font-family="Arial Black, Arial, sans-serif" letter-spacing="1">DC</text>
</svg>`;

  const [masterLogo, setMasterLogo] = useState<string | null>(() =>
    localStorage.getItem("dcore_master_logo")
  );

  const [masterLogoSupplied, setMasterLogoSupplied] = useState<boolean>(() =>
    localStorage.getItem("dcore_master_logo_supplied") === "true"
  );

  const saveBrandAssetsToApi = async (data: { masterLogo?: string | null; masterLogoSupplied?: boolean; slots?: Record<string, string> }) => {
    try {
      const BASE = (import.meta.env.BASE_URL as string).replace(/\/$/, "");
      await fetch(`${BASE}/api/brand-assets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    } catch { /* silent — localStorage is the immediate cache */ }
  };

  useEffect(() => {
    // Load from API first (overrides localStorage for persistence across devices)
    const BASE = (import.meta.env.BASE_URL as string).replace(/\/$/, "");
    fetch(`${BASE}/api/brand-assets`)
      .then(r => r.json() as Promise<{ masterLogo: string | null; masterLogoSupplied: boolean; slots: Record<string, string> }>)
      .then(data => {
        if (data.masterLogo) {
          setMasterLogo(data.masterLogo);
          localStorage.setItem("dcore_master_logo", data.masterLogo);
        }
        if (data.masterLogoSupplied) {
          setMasterLogoSupplied(true);
          localStorage.setItem("dcore_master_logo_supplied", "true");
        }
        if (data.slots && Object.keys(data.slots).length > 0) {
          setUploadedLogos(data.slots);
          localStorage.setItem("dcore_uploaded_logos", JSON.stringify(data.slots));
          return; // API had data — skip auto-SVG init
        }
        initDefaultSvgs();
      })
      .catch(() => initDefaultSvgs());

    function initDefaultSvgs() {
      setMasterLogoSupplied(true);
      localStorage.setItem("dcore_master_logo_supplied", "true");
      try {
        const existing = JSON.parse(localStorage.getItem("dcore_uploaded_logos") ?? "{}") as Record<string, string>;
        if (!existing.full) {
          const toDataUri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
          const autoLogos: Record<string, string> = {
            full:    toDataUri(fullSvg),
            compact: toDataUri(compactSvg),
            square:  toDataUri(squareSvg),
            favicon: toDataUri(faviconSvg),
          };
          setUploadedLogos(autoLogos);
          localStorage.setItem("dcore_uploaded_logos", JSON.stringify(autoLogos));
          const masterUri = toDataUri(fullSvg);
          setMasterLogo(masterUri);
          localStorage.setItem("dcore_master_logo", masterUri);
          void saveBrandAssetsToApi({ masterLogo: masterUri, masterLogoSupplied: true, slots: autoLogos });
        }
      } catch { /* ignore */ }
    }
  }, []);

  const markAsSupplied = () => {
    setMasterLogoSupplied(true);
    localStorage.setItem("dcore_master_logo_supplied", "true");
    void saveBrandAssetsToApi({ masterLogoSupplied: true });
    toast({ title: "Master Logo marked as supplied ✓", description: "Upload the file below to apply it to all formats." });
  };

  const unmarkSupplied = () => {
    setMasterLogoSupplied(false);
    localStorage.removeItem("dcore_master_logo_supplied");
    void saveBrandAssetsToApi({ masterLogoSupplied: false });
  };

  const handleMasterLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      setMasterLogo(dataUrl);
      localStorage.setItem("dcore_master_logo", dataUrl);
      const allSlots: Record<string, string> = {};
      LOGO_SLOTS.forEach(s => { allSlots[s.id] = dataUrl; });
      setUploadedLogos(allSlots);
      localStorage.setItem("dcore_uploaded_logos", JSON.stringify(allSlots));
      void saveBrandAssetsToApi({ masterLogo: dataUrl, masterLogoSupplied: true, slots: allSlots });
      toast({ title: "Master logo uploaded", description: "Used for all 5 variants automatically. Override individual slots below if needed." });
    };
    reader.readAsDataURL(file);
  };

  const removeMasterLogo = () => {
    setMasterLogo(null);
    localStorage.removeItem("dcore_master_logo");
    setUploadedLogos({});
    localStorage.setItem("dcore_uploaded_logos", "{}");
    void saveBrandAssetsToApi({ masterLogo: null, slots: {} });
    toast({ title: "Master logo removed" });
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Brand Assets</h1>
        <p className="text-slate-400 text-sm">
          Upload official logo files, download SVG variants, manage the DS Brothers bottom strip, and reference brand colours.
        </p>
      </div>

      {/* Master Logo Upload */}
      <div className="bg-[#0f1f3d] border border-[#c9a84c]/40 rounded-xl p-5">
        <div className="flex items-start justify-between mb-4 flex-wrap gap-3">
          <div>
            <h2 className="text-white font-semibold mb-1 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#c9a84c] inline-block" />
              Master Logo — One File, All Formats
            </h2>
            <p className="text-slate-400 text-xs max-w-xl">
              Upload one logo file and it is applied everywhere automatically: website header, social profiles, emails, favicon, and previews.
              No need to prepare separate versions — one quality file (PNG or SVG, 800px+) is sufficient.
            </p>
          </div>
          <Badge className={(masterLogo || masterLogoSupplied) ? "bg-green-900/40 text-green-400 border-green-700/40 text-xs" : "bg-slate-700/40 text-slate-400 border-slate-600/40 text-xs"}>
            {(masterLogo || masterLogoSupplied) ? "Master Logo Supplied ✓" : "Not Yet Uploaded"}
          </Badge>
        </div>

        <div className="flex items-center gap-4 flex-wrap">
          {masterLogo ? (
            <div className="flex items-center gap-4 flex-wrap flex-1">
              <div className="w-28 h-20 bg-[#071018] rounded-lg border border-[#1a3050] flex items-center justify-center overflow-hidden p-2">
                <img src={masterLogo} alt="Master Logo" className="max-h-full max-w-full object-contain" />
              </div>
              <div>
                <p className="text-sm text-white font-medium mb-0.5">Logo uploaded ✓</p>
                <p className="text-xs text-slate-400 mb-3">Applied to all formats automatically — no separate versions needed</p>
                <div className="flex gap-2">
                  <label className="cursor-pointer">
                    <span className="flex items-center gap-1 text-xs px-3 py-1.5 rounded border border-[#c9a84c]/40 text-[#c9a84c] hover:bg-[#c9a84c]/10 transition-colors">
                      <Upload className="w-3 h-3" /> Replace
                    </span>
                    <input type="file" accept="image/*,.svg" className="hidden" onChange={handleMasterLogoUpload} />
                  </label>
                  <button onClick={removeMasterLogo} className="flex items-center gap-1 text-xs px-3 py-1.5 rounded border border-red-800/40 text-red-400 hover:bg-red-900/20 transition-colors">
                    <X className="w-3 h-3" /> Remove
                  </button>
                </div>
              </div>
            </div>
          ) : masterLogoSupplied ? (
            <div className="flex items-center gap-4 flex-wrap flex-1 bg-green-900/10 border border-green-700/20 rounded-xl p-4">
              <div className="w-14 h-14 rounded-xl bg-green-900/30 flex items-center justify-center shrink-0">
                <Check className="w-6 h-6 text-green-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-green-400 font-semibold mb-0.5">Master Logo Supplied ✓ — Ready to Apply</p>
                <p className="text-xs text-slate-400 mb-3">Logo is confirmed as supplied. Upload the file below to activate it across all formats.</p>
                <div className="flex gap-2 flex-wrap">
                  <label className="cursor-pointer">
                    <span className="flex items-center gap-1 text-xs px-3 py-1.5 rounded bg-[#c9a84c] text-[#071018] font-bold hover:bg-[#a07830] transition-colors">
                      <Upload className="w-3 h-3" /> Upload Logo File
                    </span>
                    <input type="file" accept="image/*,.svg" className="hidden" onChange={handleMasterLogoUpload} />
                  </label>
                  <button onClick={unmarkSupplied} className="flex items-center gap-1 text-xs px-3 py-1.5 rounded border border-slate-700 text-slate-500 hover:text-slate-300 transition-colors">
                    Unmark
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 space-y-3">
              <label className="cursor-pointer block">
                <div className="flex items-center gap-4 bg-[#071018] border-2 border-dashed border-[#c9a84c]/30 rounded-xl p-6 hover:border-[#c9a84c]/60 transition-colors">
                  <div className="w-14 h-14 rounded-xl bg-[#c9a84c]/10 flex items-center justify-center shrink-0">
                    <Upload className="w-6 h-6 text-[#c9a84c]" />
                  </div>
                  <div>
                    <p className="text-white font-semibold mb-0.5">Click to upload your logo</p>
                    <p className="text-xs text-slate-400">PNG, SVG, or JPG · 800px wide or larger recommended</p>
                    <p className="text-xs text-[#c9a84c] mt-1">One file covers all formats — no separate versions needed</p>
                  </div>
                </div>
                <input type="file" accept="image/*,.svg" className="hidden" onChange={handleMasterLogoUpload} />
              </label>
              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-[#1e293b]" />
                <span className="text-[10px] text-slate-600">or confirm logo exists</span>
                <div className="flex-1 h-px bg-[#1e293b]" />
              </div>
              <button onClick={markAsSupplied}
                className="w-full flex items-center justify-center gap-2 text-xs py-2 rounded-lg border border-green-700/40 text-green-400 hover:bg-green-900/20 transition-colors">
                <Check className="w-3 h-3" /> Mark as Supplied — logo exists, upload file later
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Upload per variant (optional) */}
      <div className="bg-[#0f1f3d] border border-[#1a3050] rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-white font-semibold mb-0.5 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-slate-500 inline-block" />
              Override per Variant (Optional)
            </h2>
            <p className="text-slate-400 text-xs">
              {(masterLogo || masterLogoSupplied)
                ? "Master logo covers all slots. Only use this section if one specific size needs a different version — usually not necessary."
                : "Skip this section — use the Master Logo section above instead. One file is sufficient for all formats."}
            </p>
          </div>
          <Badge className={`text-xs ${Object.keys(uploadedLogos).length > 0 ? "bg-[#c9a84c]/20 text-[#c9a84c] border-[#c9a84c]/40" : "bg-slate-700/40 text-slate-400 border-slate-600/40"}`}>
            {Object.keys(uploadedLogos).length}/{LOGO_SLOTS.length} slots set
          </Badge>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
          {LOGO_SLOTS.map(slot => {
            const uploaded = uploadedLogos[slot.id];
            return (
              <div key={slot.id} className="bg-[#071018] border border-[#1a3050] rounded-lg overflow-hidden">
                {/* Preview */}
                <div className="flex items-center justify-center bg-gradient-to-br from-[#040b14] to-[#071018] min-h-[100px] p-3 relative group">
                  {uploaded ? (
                    <>
                      <img src={uploaded} alt={slot.label} className="max-h-20 max-w-full object-contain" />
                      <button
                        onClick={() => removeLogo(slot.id)}
                        className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-red-900/80 text-red-300 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-800"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </>
                  ) : (
                    <div className="flex flex-col items-center gap-1.5">
                      <ImageIcon className="w-8 h-8 text-slate-700" />
                      <span className="text-[10px] text-slate-600">No file uploaded</span>
                    </div>
                  )}
                </div>
                {/* Info + actions */}
                <div className="p-2.5">
                  <p className="text-white text-xs font-medium truncate mb-0.5">{slot.label}</p>
                  <p className="text-slate-500 text-[10px] truncate mb-2">{slot.desc}</p>
                  <div className="flex gap-1.5">
                    <label className="flex-1 cursor-pointer">
                      <span className="flex items-center justify-center gap-1 w-full text-[10px] py-1 px-2 rounded border border-[#c9a84c]/40 text-[#c9a84c] hover:bg-[#c9a84c]/10 transition-colors">
                        <Upload className="w-2.5 h-2.5" />
                        {uploaded ? "Replace" : "Upload"}
                      </span>
                      <input type="file" accept="image/*,.svg" className="hidden" onChange={handleLogoUpload(slot.id)} />
                    </label>
                    {uploaded && (
                      <button onClick={() => downloadUploadedLogo(slot.id)} className="flex items-center justify-center w-7 rounded border border-[#1a3050] text-slate-400 hover:text-white hover:border-slate-500 transition-colors">
                        <Download className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-[10px] text-slate-600 mt-3">
          Files are stored in your browser's local storage. To make them permanent, object storage integration is required (coming soon).
        </p>
      </div>

      {/* DS Brothers strip control */}
      <div className="bg-[#0f1f3d] border border-[#c9a84c]/30 rounded-xl p-5">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-white font-semibold mb-0.5 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#c9a84c] inline-block" />
              Bottom Strip — DS Brothers Add-on
            </h2>
            <p className="text-slate-400 text-xs">
              Reserved panel on the full logo. Leave blank to keep it placeholder-only. Set text when DS Brothers branding is ready.
            </p>
          </div>
          <Badge className={`text-xs ${dsBrothersText ? "bg-[#c9a84c]/20 text-[#c9a84c] border-[#c9a84c]/40" : "bg-slate-700/40 text-slate-400 border-slate-600/40"}`}>
            {dsBrothersText ? "Active" : "Reserved"}
          </Badge>
        </div>
        {editingStrip ? (
          <div className="flex gap-2">
            <Input
              value={stripInput}
              onChange={e => setStripInput(e.target.value)}
              placeholder="DS Brothers (leave blank to keep reserved)"
              className="bg-[#071018] border-[#c9a84c]/40 text-white placeholder:text-slate-600 focus-visible:ring-[#c9a84c]/30"
              maxLength={40}
              autoFocus
            />
            <Button size="sm" className="bg-[#c9a84c] hover:bg-[#a07830] text-[#071018] font-bold shrink-0" onClick={handleSaveStrip}>
              <Check className="w-4 h-4 mr-1" /> Save
            </Button>
            <Button size="sm" variant="ghost" className="text-slate-400 shrink-0" onClick={() => setEditingStrip(false)}>Cancel</Button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <div className="flex-1 bg-[#071018] border border-[#1a3050] rounded-md px-3 py-2 text-sm">
              {dsBrothersText ? (
                <span className="text-[#c9a84c] font-semibold tracking-widest uppercase">{dsBrothersText}</span>
              ) : (
                <span className="text-slate-600 italic">Not set — strip reserved for DS Brothers</span>
              )}
            </div>
            <Button size="sm" variant="outline" className="border-[#1a3050] text-slate-300 hover:text-white hover:bg-[#0f1f3d] shrink-0" onClick={() => { setStripInput(dsBrothersText); setEditingStrip(true); }}>
              <Edit2 className="w-3 h-3 mr-1.5" /> Edit
            </Button>
          </div>
        )}
      </div>

      {/* Logo variants */}
      <div>
        <h2 className="text-white font-semibold mb-4 text-sm uppercase tracking-widest">Logo Variants</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <AssetCard
            title="Full Logo"
            subtitle="Letterheads, emails, large displays"
            size="320 × 175"
            badge="Primary"
            onDownload={() => downloadSvg(fullSvg, "dcore-logo-full.svg")}
          >
            <DcoreLogo variant="full" dsBrothersText={dsBrothersText} className="w-full max-w-[240px]" />
          </AssetCard>

          <AssetCard
            title="Header / Banner Logo"
            subtitle="Website header, email header, sidebar"
            size="190 × 56"
            onDownload={() => downloadSvg(compactSvg, "dcore-logo-header.svg")}
          >
            <DcoreLogo variant="compact" className="w-full max-w-[180px]" />
          </AssetCard>

          <AssetCard
            title="Square / Profile Logo"
            subtitle="Social media profiles, profile photos"
            size="120 × 120"
            onDownload={() => downloadSvg(squareSvg, "dcore-logo-square.svg")}
          >
            <DcoreLogo variant="square" className="w-28 h-28" />
          </AssetCard>

          <AssetCard
            title="Favicon / Icon"
            subtitle="Browser tab, app icon, small embeds"
            size="48 × 48"
            onDownload={() => downloadSvg(faviconSvg, "dcore-favicon.svg")}
          >
            <DcoreLogo variant="favicon" className="w-20 h-20" />
          </AssetCard>
        </div>
      </div>

      {/* Full logo preview with DS Brothers strip */}
      <div className="bg-[#0f1f3d] border border-[#1a3050] rounded-xl p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-white font-semibold mb-0.5">Full Logo Preview</h2>
            <p className="text-slate-400 text-xs">Live preview with current DS Brothers strip setting</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="border-[#c9a84c]/40 text-[#c9a84c] hover:bg-[#c9a84c]/10"
            onClick={() => downloadSvg(fullSvg, "dcore-logo-full.svg")}
          >
            <Download className="w-3 h-3 mr-1.5" />
            Download SVG
          </Button>
        </div>
        <div className="flex items-center justify-center bg-gradient-to-br from-[#040b14] to-[#071018] rounded-lg p-10 border border-[#071018]">
          <DcoreLogo variant="full" dsBrothersText={dsBrothersText} className="w-full max-w-[380px]" />
        </div>
      </div>

      {/* Colour palette */}
      <div>
        <h2 className="text-white font-semibold mb-4 text-sm uppercase tracking-widest">Brand Colour Palette</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
          {BRAND_COLOURS.map(c => (
            <button
              key={c.hex}
              onClick={() => copyHex(c.hex)}
              className="group text-left bg-[#0f1f3d] border border-[#1a3050] rounded-lg overflow-hidden hover:border-[#c9a84c]/40 transition-colors"
            >
              <div className="h-14 w-full" style={{ backgroundColor: c.hex }} />
              <div className="p-2">
                <p className="text-white text-xs font-medium truncate">{c.name}</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <code className="text-slate-400 text-[10px]">{c.hex}</code>
                  {copiedHex === c.hex ? (
                    <Check className="w-2.5 h-2.5 text-green-400 shrink-0" />
                  ) : (
                    <Copy className="w-2.5 h-2.5 text-slate-600 group-hover:text-slate-400 shrink-0" />
                  )}
                </div>
                <p className="text-slate-600 text-[9px] leading-tight mt-0.5 truncate">{c.label}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Usage guide */}
      <div className="bg-[#0f1f3d] border border-[#1a3050] rounded-xl p-5">
        <h2 className="text-white font-semibold mb-3 flex items-center gap-2">
          <Info className="w-4 h-4 text-[#c9a84c]" />
          Usage Guide
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {USAGE.map(u => (
            <div key={u.label} className="flex items-center gap-3 bg-[#071018] rounded-lg p-3">
              <div className="shrink-0 w-12">
                <DcoreLogo variant={u.variant} className="w-full" />
              </div>
              <p className="text-slate-300 text-sm">{u.label}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 pt-4 border-t border-[#1a3050] text-xs text-slate-500 space-y-1">
          <p>• Always use the logo on a dark navy background (#0a1628 or #071018) for best results.</p>
          <p>• Do not recolour the gold border or alter the badge proportions.</p>
          <p>• The bottom strip is reserved — do not add any text to it other than the DS Brothers designation.</p>
          <p>• Minimum display size for the full logo: 240px wide. Use the square variant for smaller contexts.</p>
        </div>
      </div>
    </div>
  );
}
