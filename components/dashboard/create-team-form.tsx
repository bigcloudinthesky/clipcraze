"use client";
import { useState } from "react";

export function CreateTeamForm() {
  const [rate, setRate] = useState(5);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type:"ok"|"err"; text:string }|null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setMsg(null);
    try {
      const res = await fetch("/api/teams", {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ commissionRate: rate }),
      });
      const data = await res.json();
      if (!res.ok) { setMsg({ type:"err", text:data.error }); return; }
      setMsg({ type:"ok", text:"Team created!" });
      setTimeout(()=>window.location.reload(), 1000);
    } catch { setMsg({ type:"err", text:"Network error" }); }
    finally { setLoading(false); }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className="text-xs text-dark-muted mb-2 block">Commission Rate</label>
        <div className="flex gap-3">
          {[5,10].map(r=>(
            <button key={r} type="button" onClick={()=>setRate(r)}
              className={`flex-1 py-3 rounded-xl border text-sm font-bold transition-colors ${
                rate===r ? "bg-brand-500/20 border-brand-500 text-brand-400" : "border-dark-border text-dark-muted hover:border-brand-500"
              }`}>
              {r}%
            </button>
          ))}
        </div>
        <p className="text-xs text-dark-muted mt-2">
          Example: member earns $100 → you get ${rate}, they keep ${100-rate}
        </p>
      </div>
      {msg && (
        <p className={`text-xs px-3 py-2 rounded-lg ${msg.type==="ok"?"bg-green-500/10 text-green-400":"bg-red-500/10 text-red-400"}`}>
          {msg.text}
        </p>
      )}
      <button type="submit" disabled={loading} className="btn-primary w-full justify-center">
        {loading?"Creating...":"Create Team"}
      </button>
    </form>
  );
}
