"use client";
import { useState } from "react";
import { Plus } from "lucide-react";

export function ConnectAccountForm() {
  const [platform, setPlatform] = useState("TIKTOK");
  const [handle, setHandle] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok"|"err"; text: string }|null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setMsg(null);
    try {
      const res = await fetch("/api/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ platform, handle: handle.replace("@","") }),
      });
      const data = await res.json();
      if (!res.ok) { setMsg({ type:"err", text: data.error }); return; }
      setMsg({ type:"ok", text: "Account added! Now add craze2026 to your bio for verification." });
      setHandle("");
      setTimeout(() => window.location.reload(), 1500);
    } catch { setMsg({ type:"err", text:"Network error" }); }
    finally { setLoading(false); }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className="text-xs text-dark-muted mb-1.5 block">Platform</label>
        <select value={platform} onChange={e=>setPlatform(e.target.value)} className="select">
          <option value="TIKTOK">TikTok</option>
          <option value="INSTAGRAM">Instagram</option>
          <option value="YOUTUBE">YouTube</option>
          <option value="X">X (Twitter)</option>
        </select>
      </div>
      <div>
        <label className="text-xs text-dark-muted mb-1.5 block">Username</label>
        <input value={handle} onChange={e=>setHandle(e.target.value)}
          placeholder="@yourhandle" className="input" required />
        <p className="text-xs text-dark-muted mt-1">Enter your public handle exactly as it appears.</p>
      </div>
      {msg && (
        <p className={`text-xs px-3 py-2 rounded-lg ${msg.type==="ok"?"bg-green-500/10 text-green-400":"bg-red-500/10 text-red-400"}`}>
          {msg.text}
        </p>
      )}
      <button type="submit" disabled={loading} className="btn-primary w-full justify-center">
        <Plus size={14}/>{loading?"Connecting...":"Connect Account"}
      </button>
    </form>
  );
}
