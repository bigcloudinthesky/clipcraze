"use client";

export const dynamic = "force-dynamic";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/dashboard/header";

const PLATFORMS = ["TIKTOK","INSTAGRAM","YOUTUBE","X"];
const CPM_RATES  = [0.5,0.75,1.0,1.5,1.75,2.5,2.75,3.0];
const CATEGORIES = ["GAMING","FILM","SPORTS","BRAND_PRODUCT","PODCAST","OTHER"];

export default function NewCampaignPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    title:"", description:"", brandName:"", category:"GAMING", type:"CPM",
    cpmRate:"1.00", bountyPool:"", minViews:"", totalBudget:"",
    platforms:[] as string[], maxAccountsPerPlatform:2,
    assetsUrl:"", requirements:"", startDate:"", endDate:"",
    isPublic:true, status:"ACTIVE",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState("");

  function set(k:string, v:any) { setForm(f=>({...f,[k]:v})); }

  function togglePlatform(p:string) {
    set("platforms", form.platforms.includes(p) ? form.platforms.filter(x=>x!==p) : [...form.platforms,p]);
  }

  async function submit(e:React.FormEvent) {
    e.preventDefault(); setLoading(true); setError("");
    try {
      const res = await fetch("/api/admin/campaigns", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error||"Error"); return; }
      router.push("/admin");
    } catch { setError("Network error"); }
    finally { setLoading(false); }
  }

  return (
    <div>
      <Header title="Create Campaign" subtitle="Fill in campaign details below" />
      <div className="p-6">
        <form onSubmit={submit} className="max-w-3xl space-y-6">

          {/* Basic info */}
          <div className="card p-5 space-y-4">
            <h2 className="font-bold text-white">Basic Information</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div><label className="text-xs text-dark-muted mb-1.5 block">Campaign Title *</label>
                <input value={form.title} onChange={e=>set("title",e.target.value)} placeholder="Madden NFL 27" className="input" required/></div>
              <div><label className="text-xs text-dark-muted mb-1.5 block">Brand Name *</label>
                <input value={form.brandName} onChange={e=>set("brandName",e.target.value)} placeholder="EA Sports" className="input" required/></div>
            </div>
            <div><label className="text-xs text-dark-muted mb-1.5 block">Category</label>
              <select value={form.category} onChange={e=>set("category",e.target.value)} className="select">
                {CATEGORIES.map(c=><option key={c} value={c}>{c.replace("_"," ")}</option>)}
              </select>
            </div>
            <div><label className="text-xs text-dark-muted mb-1.5 block">Description *</label>
              <textarea value={form.description} onChange={e=>set("description",e.target.value)}
                rows={4} placeholder="Describe the campaign..." className="input resize-none" required/>
            </div>
            <div><label className="text-xs text-dark-muted mb-1.5 block">Requirements / Instructions</label>
              <textarea value={form.requirements} onChange={e=>set("requirements",e.target.value)}
                rows={5} placeholder="Step 1: ...\nStep 2: ..." className="input resize-none"/>
            </div>
            <div><label className="text-xs text-dark-muted mb-1.5 block">Assets Link (Google Drive / Dropbox)</label>
              <input value={form.assetsUrl} onChange={e=>set("assetsUrl",e.target.value)} placeholder="https://drive.google.com/..." className="input"/>
            </div>
          </div>

          {/* Campaign type */}
          <div className="card p-5 space-y-4">
            <h2 className="font-bold text-white">Campaign Type</h2>
            <div className="flex gap-3">
              {["CPM","BOUNTY"].map(t=>(
                <button key={t} type="button" onClick={()=>set("type",t)}
                  className={`flex-1 py-3 rounded-xl border text-sm font-bold transition-colors ${
                    form.type===t ? "bg-brand-500/20 border-brand-500 text-brand-400" : "border-dark-border text-dark-muted hover:border-brand-500"
                  }`}>{t}</button>
              ))}
            </div>

            {form.type==="CPM" && (
              <div><label className="text-xs text-dark-muted mb-2 block">CPM Rate ($ per 1K views)</label>
                <div className="grid grid-cols-4 gap-2">
                  {CPM_RATES.map(r=>(
                    <button key={r} type="button" onClick={()=>set("cpmRate",String(r))}
                      className={`py-2 rounded-lg border text-sm font-bold transition-colors ${
                        form.cpmRate===String(r) ? "bg-brand-500/20 border-brand-500 text-brand-400" : "border-dark-border text-dark-muted hover:border-brand-500"
                      }`}>${r.toFixed(2)}</button>
                  ))}
                </div>
              </div>
            )}

            {form.type==="BOUNTY" && (
              <div className="grid sm:grid-cols-2 gap-4">
                <div><label className="text-xs text-dark-muted mb-1.5 block">Prize Pot ($)</label>
                  <input type="number" value={form.bountyPool} onChange={e=>set("bountyPool",e.target.value)} placeholder="5000" className="input"/></div>
                <div><label className="text-xs text-dark-muted mb-1.5 block">Min Views to Qualify</label>
                  <select value={form.minViews} onChange={e=>set("minViews",e.target.value)} className="select">
                    <option value="200000">200K views</option>
                    <option value="300000">300K views</option>
                    <option value="500000">500K views</option>
                    <option value="1000000">1M views</option>
                  </select>
                </div>
              </div>
            )}

            <div><label className="text-xs text-dark-muted mb-1.5 block">Total Budget ($) *</label>
              <input type="number" value={form.totalBudget} onChange={e=>set("totalBudget",e.target.value)} placeholder="20000" className="input" required/>
            </div>
          </div>

          {/* Platforms */}
          <div className="card p-5 space-y-4">
            <h2 className="font-bold text-white">Platforms</h2>
            <div className="flex gap-3 flex-wrap">
              {PLATFORMS.map(p=>(
                <button key={p} type="button" onClick={()=>togglePlatform(p)}
                  className={`px-5 py-2 rounded-full border text-sm font-semibold transition-colors ${
                    form.platforms.includes(p) ? "bg-brand-500 border-brand-500 text-white" : "border-dark-border text-dark-muted hover:border-brand-500"
                  }`}>{p}</button>
              ))}
            </div>
            <div><label className="text-xs text-dark-muted mb-1.5 block">Max Accounts Per Platform</label>
              <select value={form.maxAccountsPerPlatform} onChange={e=>set("maxAccountsPerPlatform",parseInt(e.target.value))} className="select">
                {[1,2,3,4,5].map(n=><option key={n} value={n}>{n} account{n>1?"s":""}</option>)}
              </select>
            </div>
          </div>

          {/* Schedule & Visibility */}
          <div className="card p-5 space-y-4">
            <h2 className="font-bold text-white">Schedule & Visibility</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div><label className="text-xs text-dark-muted mb-1.5 block">Start Date</label>
                <input type="date" value={form.startDate} onChange={e=>set("startDate",e.target.value)} className="input"/></div>
              <div><label className="text-xs text-dark-muted mb-1.5 block">End Date</label>
                <input type="date" value={form.endDate} onChange={e=>set("endDate",e.target.value)} className="input"/></div>
            </div>
            <div className="flex items-center justify-between p-3 bg-dark-surface2 rounded-xl">
              <div><p className="text-sm font-semibold text-white">Public Campaign</p>
                <p className="text-xs text-dark-muted">Visible to all clippers on Browse page</p></div>
              <button type="button" onClick={()=>set("isPublic",!form.isPublic)}
                className={`w-12 h-6 rounded-full transition-colors relative ${form.isPublic?"bg-brand-500":"bg-dark-surface border border-dark-border"}`}>
                <div className={`w-5 h-5 rounded-full bg-white absolute top-0.5 transition-transform ${form.isPublic?"translate-x-6":"translate-x-0.5"}`}/>
              </button>
            </div>
            <div><label className="text-xs text-dark-muted mb-1.5 block">Status</label>
              <select value={form.status} onChange={e=>set("status",e.target.value)} className="select">
                <option value="DRAFT">Draft (not visible yet)</option>
                <option value="ACTIVE">Active (live now)</option>
              </select>
            </div>
          </div>

          {error && <p className="text-xs bg-red-500/10 text-red-400 px-4 py-3 rounded-xl">{error}</p>}
          <button type="submit" disabled={loading} className="btn-primary px-8 py-3 text-base">
            {loading ? "Creating..." : "Create Campaign →"}
          </button>
        </form>
      </div>
    </div>
  );
}
