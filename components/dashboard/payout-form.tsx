"use client";
import { useState } from "react";

export function PayoutForm({ available }: { available: number }) {
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("PAYPAL");
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (parseFloat(amount) < 10) { setMsg({ type: "err", text: "Minimum payout is $10" }); return; }
    if (parseFloat(amount) > available) { setMsg({ type: "err", text: "Insufficient balance" }); return; }
    setLoading(true); setMsg(null);
    try {
      const res = await fetch("/api/wallet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: parseFloat(amount), method, address }),
      });
      const data = await res.json();
      if (!res.ok) { setMsg({ type: "err", text: data.error }); return; }
      setMsg({ type: "ok", text: "Payout requested! Admin will process in 2–3 days." });
      setAmount(""); setAddress("");
    } catch { setMsg({ type: "err", text: "Network error" }); }
    finally { setLoading(false); }
  }

  const placeholders: Record<string, string> = {
    PAYPAL: "your@email.com",
    BITCOIN: "bc1q...",
    ETHEREUM: "0x...",
    USDT: "0x...",
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className="text-xs text-dark-muted mb-1.5 block">Amount (USD)</label>
        <input type="number" value={amount} onChange={e => setAmount(e.target.value)}
          placeholder="10.00" min="10" max={available} step="0.01" className="input" required />
        <p className="text-xs text-dark-muted mt-1">Available: ${available.toFixed(2)}</p>
      </div>
      <div>
        <label className="text-xs text-dark-muted mb-1.5 block">Payment Method</label>
        <select value={method} onChange={e => setMethod(e.target.value)} className="select">
          <option value="PAYPAL">PayPal</option>
          <option value="BITCOIN">Bitcoin (BTC)</option>
          <option value="ETHEREUM">Ethereum (ETH)</option>
          <option value="USDT">USDT (ERC-20)</option>
        </select>
      </div>
      <div>
        <label className="text-xs text-dark-muted mb-1.5 block">
          {method === "PAYPAL" ? "PayPal Email" : "Wallet Address"}
        </label>
        <input value={address} onChange={e => setAddress(e.target.value)}
          placeholder={placeholders[method]} className="input" required />
      </div>
      {msg && (
        <p className={`text-xs px-3 py-2 rounded-lg ${msg.type === "ok" ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"}`}>
          {msg.text}
        </p>
      )}
      <button type="submit" disabled={loading || available < 10} className="btn-primary w-full justify-center">
        {loading ? "Requesting..." : "Request Payout"}
      </button>
      {available < 10 && <p className="text-xs text-dark-muted text-center">Need at least $10 to withdraw</p>}
    </form>
  );
}
