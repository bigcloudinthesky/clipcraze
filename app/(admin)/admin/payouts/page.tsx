"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import { Header } from "@/components/dashboard/header";
import { formatCurrency } from "@/lib/utils";

export default function AdminPayoutsPage() {
  const [payouts, setPayouts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/admin/payouts");
    setPayouts(await res.json()); setLoading(false);
  }

  useEffect(()=>{ load(); },[]);

  async function process(id:string, status:"PAID"|"REJECTED", notes?:string) {
    await fetch("/api/admin/payouts", {
      method:"PATCH", headers:{"Content-Type":"application/json"},
      body: JSON.stringify({ id, status, notes }),
    });
    load();
  }

  const statusColor: Record<string,string> = {
    PENDING:"bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
    PROCESSING:"bg-brand-500/15 text-brand-400 border-brand-500/30",
    PAID:"bg-green-500/15 text-green-400 border-green-500/30",
    REJECTED:"bg-red-500/15 text-red-400 border-red-500/30",
  };

  const pending = payouts.filter(p=>p.status==="PENDING");
  const totalPending = pending.reduce((s,p)=>s+p.amount,0);

  return (
    <div>
      <Header title="Payout Requests" subtitle="Review and process clipper payouts" />
      <div className="p-6 space-y-5">
        <div className="grid grid-cols-3 gap-4">
          <div className="stat-card"><p className="text-xs text-dark-muted mb-2">Pending Requests</p>
            <p className="text-2xl font-bold text-yellow-400">{pending.length}</p></div>
          <div className="stat-card"><p className="text-xs text-dark-muted mb-2">Total Pending Amount</p>
            <p className="text-2xl font-bold text-brand-400">{formatCurrency(totalPending)}</p></div>
          <div className="stat-card"><p className="text-xs text-dark-muted mb-2">Total Requests</p>
            <p className="text-2xl font-bold text-white">{payouts.length}</p></div>
        </div>

        <div className="card overflow-hidden">
          {loading ? <div className="text-center py-12 text-dark-muted">Loading...</div> : (
            <table>
              <thead><tr>
                <th>Clipper</th><th>Amount</th><th>Method</th>
                <th>Address</th><th>Status</th><th>Date</th><th>Actions</th>
              </tr></thead>
              <tbody>
                {payouts.map(p=>(
                  <tr key={p.id}>
                    <td>
                      <p className="text-sm font-semibold text-white">{p.user.username}</p>
                      <p className="text-xs text-dark-muted">{p.user.email}</p>
                    </td>
                    <td className="font-bold text-green-400">{formatCurrency(p.amount)}</td>
                    <td><span className="text-xs bg-dark-surface2 px-2 py-0.5 rounded-full text-dark-muted">{p.method}</span></td>
                    <td className="font-mono text-xs text-dark-muted max-w-32 truncate">{p.address}</td>
                    <td><span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${statusColor[p.status]}`}>{p.status}</span></td>
                    <td className="text-xs text-dark-muted">{new Date(p.createdAt).toLocaleDateString()}</td>
                    <td>
                      {p.status==="PENDING" && (
                        <div className="flex gap-2">
                          <button onClick={()=>process(p.id,"PAID")}
                            className="text-xs bg-green-500/15 text-green-400 border border-green-500/30 px-3 py-1 rounded-lg hover:bg-green-500/25 transition-colors">
                            Mark Paid
                          </button>
                          <button onClick={()=>{
                            const notes = prompt("Rejection reason:");
                            if (notes!==null) process(p.id,"REJECTED",notes);
                          }} className="text-xs bg-red-500/15 text-red-400 border border-red-500/30 px-3 py-1 rounded-lg hover:bg-red-500/25 transition-colors">
                            Reject
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {payouts.length===0 && <tr><td colSpan={7} className="text-center text-dark-muted py-12">No payout requests.</td></tr>}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
