import { useState } from "react";
import { Download, Info, Edit2, Check, Copy } from "lucide-react";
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

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Brand Assets</h1>
        <p className="text-slate-400 text-sm">
          D-CORE Construction Ltd logo variants — download SVGs, manage the DS Brothers bottom strip, and reference brand colours.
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
