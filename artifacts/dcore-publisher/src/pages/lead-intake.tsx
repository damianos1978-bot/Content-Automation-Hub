import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Copy, Check, Globe, Users, Zap, Code2, ExternalLink, RefreshCw, AlertCircle } from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function apiFetch(path: string, opts?: RequestInit) {
  const res = await fetch(`${BASE}${path}`, { headers: { "Content-Type": "application/json" }, ...opts });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

interface Contact {
  id: number;
  contactName: string;
  email: string | null;
  phone: string | null;
  source: string | null;
  notes: string | null;
  createdAt: string;
}

export default function LeadIntakePage() {
  const { toast } = useToast();
  const [copied, setCopied] = useState<string | null>(null);
  const [testForm, setTestForm] = useState({ name: "", email: "", phone: "", message: "", postcode: "" });
  const [testResult, setTestResult] = useState<{ ok: boolean; id?: number } | null>(null);
  const [testLoading, setTestLoading] = useState(false);

  const intakeUrl = `${window.location.origin}${BASE}/api/leads/intake`;

  const { data: recentLeads = [], refetch } = useQuery<Contact[]>({
    queryKey: ["intake-leads"],
    queryFn: () => apiFetch("/api/contacts?source=website_form&limit=10"),
  });

  const copy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleTestSubmit = async () => {
    if (!testForm.name && !testForm.email) {
      toast({ title: "Name or email required", variant: "destructive" });
      return;
    }
    setTestLoading(true);
    try {
      const result = await apiFetch("/api/leads/intake", {
        method: "POST",
        body: JSON.stringify({ ...testForm, source: "website_form_test" }),
      });
      setTestResult(result);
      refetch();
      toast({ title: `Test lead saved — ID #${result.id}`, description: "Contact created in CRM." });
    } catch (err) {
      toast({ title: "Test failed", description: err instanceof Error ? err.message : "Error", variant: "destructive" });
    } finally {
      setTestLoading(false);
    }
  };

  const htmlSnippet = `<!-- D-Core Lead Intake Form -->
<form id="dcore-lead-form" style="font-family:Arial,sans-serif;max-width:480px">
  <input type="text"   name="name"     placeholder="Your Name *"       required style="width:100%;padding:10px;margin-bottom:8px;border:1px solid #ccc;border-radius:4px;box-sizing:border-box"/>
  <input type="email"  name="email"    placeholder="Email Address"               style="width:100%;padding:10px;margin-bottom:8px;border:1px solid #ccc;border-radius:4px;box-sizing:border-box"/>
  <input type="tel"    name="phone"    placeholder="Phone Number"                style="width:100%;padding:10px;margin-bottom:8px;border:1px solid #ccc;border-radius:4px;box-sizing:border-box"/>
  <input type="text"   name="postcode" placeholder="Postcode"                    style="width:100%;padding:10px;margin-bottom:8px;border:1px solid #ccc;border-radius:4px;box-sizing:border-box"/>
  <textarea            name="message"  placeholder="Tell us about your project"  style="width:100%;padding:10px;margin-bottom:8px;border:1px solid #ccc;border-radius:4px;box-sizing:border-box;height:80px"></textarea>
  <button type="submit" style="width:100%;padding:12px;background:#0f2444;color:#c9a84c;border:none;border-radius:4px;font-weight:bold;cursor:pointer;font-size:15px">
    Get a Free Quote
  </button>
  <p id="dcore-form-msg" style="margin-top:8px;text-align:center;font-size:13px;color:#555"></p>
</form>
<script>
document.getElementById('dcore-lead-form').addEventListener('submit', async function(e) {
  e.preventDefault();
  const msg = document.getElementById('dcore-form-msg');
  msg.textContent = 'Sending…';
  const data = Object.fromEntries(new FormData(this));
  try {
    const r = await fetch('${intakeUrl}', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({...data, source:'website_form'})
    });
    const j = await r.json();
    if (j.ok) { msg.style.color='#22c55e'; msg.textContent='✓ Request received — we will contact you shortly.'; this.reset(); }
    else       { msg.style.color='#ef4444'; msg.textContent='Error. Please call 07538 001562.'; }
  } catch { msg.style.color='#ef4444'; msg.textContent='Error. Please call 07538 001562.'; }
});
</script>`;

  const jsSnippet = `fetch('${intakeUrl}', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'John Smith',
    email: 'john@example.com',
    phone: '07700 123456',
    postcode: 'W5 1AA',
    message: 'Need a loft conversion quote',
    source: 'website_form'
  })
})
.then(r => r.json())
.then(d => console.log('Lead ID:', d.id));`;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Web Lead Intake</h1>
        <p className="text-slate-400 text-sm">
          Embed a contact form on dcoreconstruction.co.uk. Submissions automatically create contacts in the CRM with source, date, and message.
        </p>
      </div>

      {/* Endpoint URL */}
      <Card className="bg-[#0f1f3d] border-[#c9a84c]/30">
        <CardContent className="p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-[#c9a84c]/10 flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5 text-[#c9a84c]" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <p className="text-white font-semibold text-sm">Intake Endpoint</p>
                <Badge className="bg-green-900/40 text-green-400 border-green-700/40 text-xs">POST · Public · CORS Enabled</Badge>
              </div>
              <p className="text-slate-400 text-xs mt-0.5">Accepts JSON · No auth required · Saves directly to CRM</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <code className="flex-1 text-sm text-[#c9a84c] bg-[#071018] rounded-lg px-4 py-3 border border-[#1e293b] truncate font-mono">
              {intakeUrl}
            </code>
            <Button size="sm" variant="outline" onClick={() => copy(intakeUrl, "url")}
              className="shrink-0 border-[#c9a84c]/40 text-[#c9a84c] hover:bg-[#c9a84c]/10">
              {copied === "url" ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </Button>
          </div>
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-slate-400">
            {[
              { f: "name", req: true },
              { f: "email", req: false },
              { f: "phone", req: false },
              { f: "postcode", req: false },
              { f: "message", req: false },
              { f: "source", req: false },
            ].map(({ f, req }) => (
              <span key={f} className="bg-[#0a1628] rounded px-2 py-1 font-mono">
                {f}{req ? <span className="text-red-400">*</span> : ""}
              </span>
            ))}
          </div>
          <p className="text-slate-500 text-xs mt-2">* At least <code className="text-slate-400">name</code> or <code className="text-slate-400">email</code> required.</p>
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* HTML Embed Code */}
        <Card className="bg-[#0f1f3d] border-[#1e293b]">
          <CardHeader className="pb-3">
            <CardTitle className="text-white text-sm flex items-center gap-2">
              <Code2 className="w-4 h-4 text-[#c9a84c]" />
              HTML Form — Paste into 123 Reg Website
            </CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="text-xs text-slate-300 bg-[#071018] rounded-lg p-4 border border-[#1e293b] overflow-auto max-h-64 whitespace-pre-wrap leading-relaxed">
              {htmlSnippet}
            </pre>
            <Button size="sm" className="mt-3 w-full bg-[#c9a84c] hover:bg-[#a07830] text-[#071018] font-bold"
              onClick={() => copy(htmlSnippet, "html")}>
              {copied === "html" ? <><Check className="w-4 h-4 mr-2" />Copied!</> : <><Copy className="w-4 h-4 mr-2" />Copy HTML Snippet</>}
            </Button>
            <div className="mt-3 flex items-start gap-2 bg-blue-900/20 border border-blue-700/30 rounded-lg p-3">
              <AlertCircle className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              <p className="text-blue-300 text-xs">In 123 Reg editor: add an HTML block → paste the snippet. The form will POST directly to this app.</p>
            </div>
          </CardContent>
        </Card>

        {/* JS Snippet */}
        <Card className="bg-[#0f1f3d] border-[#1e293b]">
          <CardHeader className="pb-3">
            <CardTitle className="text-white text-sm flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#c9a84c]" />
              JavaScript API — For Custom Integrations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="text-xs text-slate-300 bg-[#071018] rounded-lg p-4 border border-[#1e293b] overflow-auto max-h-64 whitespace-pre-wrap leading-relaxed">
              {jsSnippet}
            </pre>
            <Button size="sm" className="mt-3 w-full bg-[#0f2444] hover:bg-[#1a3050] text-[#c9a84c] border border-[#c9a84c]/40 font-bold"
              onClick={() => copy(jsSnippet, "js")}>
              {copied === "js" ? <><Check className="w-4 h-4 mr-2" />Copied!</> : <><Copy className="w-4 h-4 mr-2" />Copy JS Snippet</>}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Live Test */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-sm flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-400" />
            Test Intake — Submit a Lead Right Now
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 gap-4 mb-4">
            <div>
              <Label className="text-slate-300 text-xs">Name</Label>
              <Input className="mt-1 bg-[#0a1628] border-[#1e293b] text-white h-9"
                placeholder="Test Client Name"
                value={testForm.name} onChange={e => setTestForm(p => ({ ...p, name: e.target.value }))} />
            </div>
            <div>
              <Label className="text-slate-300 text-xs">Email</Label>
              <Input className="mt-1 bg-[#0a1628] border-[#1e293b] text-white h-9"
                placeholder="test@example.com"
                value={testForm.email} onChange={e => setTestForm(p => ({ ...p, email: e.target.value }))} />
            </div>
            <div>
              <Label className="text-slate-300 text-xs">Phone</Label>
              <Input className="mt-1 bg-[#0a1628] border-[#1e293b] text-white h-9"
                placeholder="07700 000000"
                value={testForm.phone} onChange={e => setTestForm(p => ({ ...p, phone: e.target.value }))} />
            </div>
            <div>
              <Label className="text-slate-300 text-xs">Postcode</Label>
              <Input className="mt-1 bg-[#0a1628] border-[#1e293b] text-white h-9"
                placeholder="W5 1AA"
                value={testForm.postcode} onChange={e => setTestForm(p => ({ ...p, postcode: e.target.value }))} />
            </div>
            <div className="sm:col-span-2">
              <Label className="text-slate-300 text-xs">Message</Label>
              <Textarea className="mt-1 bg-[#0a1628] border-[#1e293b] text-white h-16 resize-none"
                placeholder="e.g. Looking for a quote on a kitchen renovation"
                value={testForm.message} onChange={e => setTestForm(p => ({ ...p, message: e.target.value }))} />
            </div>
          </div>
          <div className="flex gap-2">
            <Button className="bg-[#f97316] hover:bg-[#ea6c00] text-white flex-1"
              onClick={handleTestSubmit} disabled={testLoading}>
              {testLoading ? <><RefreshCw className="w-4 h-4 mr-2 animate-spin" />Submitting…</> : <><Zap className="w-4 h-4 mr-2" />Submit Test Lead</>}
            </Button>
          </div>
          {testResult?.ok && (
            <div className="mt-3 flex items-center gap-2 bg-green-900/20 border border-green-700/30 rounded-lg p-3">
              <Check className="w-4 h-4 text-green-400 shrink-0" />
              <p className="text-green-300 text-sm">Lead saved to CRM — Contact ID #{testResult.id}. Check <a href="/contacts" className="underline">Contacts & CRM</a>.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent intake leads */}
      <Card className="bg-[#0f1f3d] border-[#1e293b]">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-white text-sm flex items-center gap-2">
              <Users className="w-4 h-4 text-[#c9a84c]" />
              Recent Website Leads
            </CardTitle>
            <Button size="sm" variant="ghost" onClick={() => refetch()} className="text-slate-400 hover:text-white h-7">
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {recentLeads.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-sm">
              <Globe className="w-8 h-8 mx-auto mb-2 text-slate-600" />
              No website leads yet. Submit a test above or embed the form on your website.
            </div>
          ) : (
            <div className="space-y-2">
              {recentLeads.map((lead: Contact) => (
                <div key={lead.id} className="flex items-center justify-between bg-[#0a1628] rounded-lg px-3 py-2.5">
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-medium">{lead.contactName}</p>
                    <p className="text-slate-400 text-xs">{lead.email ?? lead.phone ?? "No contact details"}</p>
                    {lead.notes && <p className="text-slate-500 text-xs truncate mt-0.5">{lead.notes}</p>}
                  </div>
                  <div className="flex items-center gap-2 ml-3 shrink-0">
                    <Badge className="bg-blue-900/40 text-blue-300 border-blue-700/40 text-xs">{lead.source ?? "web"}</Badge>
                    <span className="text-slate-500 text-xs">{new Date(lead.createdAt).toLocaleDateString("en-GB")}</span>
                  </div>
                </div>
              ))}
              <Button size="sm" variant="ghost" className="w-full text-slate-400 hover:text-white mt-1" asChild>
                <a href="/contacts"><ExternalLink className="w-3.5 h-3.5 mr-1.5" />View all in Contacts & CRM</a>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
