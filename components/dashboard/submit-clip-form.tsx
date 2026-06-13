"use client";
import { useState } from "react";
import { Send } from "lucide-react";

interface Account { id: string; platform: string; handle: string; }

export function SubmitClipForm({ campaignId, accounts, platforms }: {
  campaignId: string; accounts: Account[]; platforms: string[];
}) {
  const [url, setUrl] = useState("");
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const selectedAccount = accounts.find(a => a.id === accountId);
  const validAccounts = accounts.filter(a => platforms.includes(a.platform));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim() || !accountId) return;
    setLoading(true); setMsg(null);
    try {
      const res = await fetch("/api/clips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ campaignId, socialAccountId: accountId, videoUrl: url, platform: selectedAccount?.platform }),
      });
      const data = await res.json();
      if (!res.ok) { setMsg({ type: "err", text: data.error }); return; }
      setMsg({ type: "ok", text: "Clip submitted! Pending admin review." });
      setUrl("");
    } catch { setMsg({ type: "err", text: "Network error. Try again." }); }
    finally { setLoading(false); }
  }

  if (validAccounts.length === 0) return (
    <p className="text-xs text-dark-muted">No verified accounts for this campaign's platforms.</p>
  );

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label className="text-xs text-dark-muted mb-1.5 block">Account</label>
        <select value={accountId} onChange={e => setAccountId(e.target.value)} className="select text-sm">
          {validAccounts.map(a => (
            <option key={a.id} value={a.id}>{a.platform} • @{a.handle}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="text-xs text-dark-muted mb-1.5 block">Video URL</label>
        <input value={url} onChange={e => setUrl(e.target.value)} placeholder="https://tiktok.com/@..." className="input text-sm" required />
      </div>
      {msg && (
        <p className={`text-xs px-3 py-2 rounded-lg ${msg.type === "ok" ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"}`}>
          {msg.text}
        </p>
      )}
      <button type="submit" disabled={loading} className="btn-primary w-full justify-center text-sm">
        <Send size={13}/>{loading ? "Submitting..." : "Submit Clip"}
      </button>
    </form>
  );
}
