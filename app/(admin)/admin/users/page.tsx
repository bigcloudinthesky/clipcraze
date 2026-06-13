"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import { Header } from "@/components/dashboard/header";
import { formatCurrency } from "@/lib/utils";

export default function AdminUsersPage() {
  const [users, setUsers]   = useState<any[]>([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/admin/users?filter=${filter}`);
    setUsers(await res.json()); setLoading(false);
  }

  useEffect(()=>{ load(); },[filter]);

  async function update(id:string, data:any) {
    await fetch("/api/admin/users", {
      method:"PATCH", headers:{"Content-Type":"application/json"},
      body: JSON.stringify({ id, ...data }),
    });
    load();
  }

  const filtered = users.filter(u =>
    !search || u.username?.toLowerCase().includes(search.toLowerCase()) || u.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <Header title="Users" subtitle="Manage all clippers on the platform" />
      <div className="p-6 space-y-5">
        <div className="flex items-center gap-3 flex-wrap">
          {["all","pending","banned"].map(f=>(
            <button key={f} onClick={()=>setFilter(f)}
              className={`px-4 py-2 rounded-full text-xs font-semibold capitalize transition-colors ${
                filter===f ? "bg-brand-500 text-white" : "bg-dark-surface border border-dark-border text-dark-muted hover:text-white"
              }`}>{f}</button>
          ))}
          <input value={search} onChange={e=>setSearch(e.target.value)}
            placeholder="Search by username or email..." className="input ml-auto max-w-64 text-sm"/>
        </div>

        <div className="card overflow-hidden">
          {loading ? <div className="text-center py-12 text-dark-muted">Loading...</div> : (
            <table>
              <thead><tr>
                <th>User</th><th>Level</th><th>Clips</th><th className="text-right">Earned</th>
                <th>Approved</th><th>Verified</th><th>Banned</th><th>Actions</th>
              </tr></thead>
              <tbody>
                {filtered.map(u=>(
                  <tr key={u.id}>
                    <td>
                      <div className="flex items-center gap-2">
                        {u.image
                          ? <img src={u.image} className="w-7 h-7 rounded-full" alt=""/>
                          : <div className="w-7 h-7 rounded-full bg-brand-500/20 flex items-center justify-center text-brand-400 text-xs font-bold">{(u.username||u.name||"?")?.[0]?.toUpperCase()}</div>
                        }
                        <div>
                          <p className="text-sm font-semibold text-white">{u.username||u.name}</p>
                          <p className="text-xs text-dark-muted">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td><span className="text-xs bg-dark-surface2 px-2 py-0.5 rounded-full">Lv {u.level}</span></td>
                    <td className="text-sm text-dark-muted">{u._count.clipSubmissions}</td>
                    <td className="text-right font-semibold text-green-400">{formatCurrency(u.lifetimeEarned)}</td>
                    <td>
                      <button onClick={()=>update(u.id,{isApproved:!u.isApproved})}
                        className={`text-[10px] px-2 py-1 rounded-full font-semibold border cursor-pointer transition-colors ${
                          u.isApproved ? "bg-green-500/15 text-green-400 border-green-500/30 hover:bg-red-500/15 hover:text-red-400 hover:border-red-500/30"
                                       : "bg-yellow-500/15 text-yellow-400 border-yellow-500/30 hover:bg-green-500/15 hover:text-green-400 hover:border-green-500/30"
                        }`}>
                        {u.isApproved ? "✓ Approved" : "✗ Pending"}
                      </button>
                    </td>
                    <td>
                      <button onClick={()=>update(u.id,{isVerified:!u.isVerified})}
                        className={`text-[10px] px-2 py-1 rounded-full font-semibold border cursor-pointer ${
                          u.isVerified ? "bg-brand-500/15 text-brand-400 border-brand-500/30" : "bg-dark-surface2 text-dark-muted border-dark-border"
                        }`}>
                        {u.isVerified ? "✓ Verified" : "Unverified"}
                      </button>
                    </td>
                    <td>
                      <button onClick={()=>update(u.id,{isBanned:!u.isBanned})}
                        className={`text-[10px] px-2 py-1 rounded-full font-semibold border cursor-pointer ${
                          u.isBanned ? "bg-red-500/15 text-red-400 border-red-500/30" : "bg-dark-surface2 text-dark-muted border-dark-border"
                        }`}>
                        {u.isBanned ? "Banned" : "Active"}
                      </button>
                    </td>
                    <td>
                      {!u.isApproved && (
                        <button onClick={()=>update(u.id,{isApproved:true})}
                          className="text-xs bg-brand-500/15 text-brand-400 border border-brand-500/30 px-3 py-1 rounded-lg hover:bg-brand-500/25 transition-colors">
                          Approve
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {filtered.length===0 && <tr><td colSpan={8} className="text-center text-dark-muted py-12">No users found.</td></tr>}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
