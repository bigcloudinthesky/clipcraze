"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import { Header } from "@/components/dashboard/header";
import { formatNumber } from "@/lib/utils";

export default function AdminClipsPage() {
  const [tab, setTab]   = useState("PENDING");
  const [clips, setClips] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/admin/clips?status=${tab}`);
    const data = await res.json();
    setClips(data); setLoading(false);
  }

  useEffect(()=>{ load(); }, [tab]);

  async function review(id:string, status:"APPROVED"|"REJECTED", reason?:string) {
    await fetch("/api/admin/clips", {
      method:"PATCH", headers:{"Content-Type":"application/json"},
      body: JSON.stringify({ id, status, rejectionReason: reason }),
    });
    load();
  }

  const statusColor: Record<string,string> = {
    PENDING:"bg-yellow-500/15 text-yellow-400", APPROVED:"bg-green-500/15 text-green-400",
    TRACKING:"bg-brand-500/15 text-brand-400",  REJECTED:"bg-red-500/15 text-red-400",
  };

  return (
    <div>
      <Header title="Review Clips" subtitle="Approve or reject submitted clips" />
      <div className="p-6 space-y-5">
        <div className="flex gap-2">
          {["PENDING","APPROVED","REJECTED","TRACKING"].map(s=>(
            <button key={s} onClick={()=>setTab(s)}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                tab===s ? "bg-brand-500 text-white" : "bg-dark-surface border border-dark-border text-dark-muted hover:text-white"
              }`}>{s}</button>
          ))}
        </div>

        <div className="card overflow-hidden">
          {loading ? (
            <div className="text-center py-12 text-dark-muted">Loading...</div>
          ) : (
            <table>
              <thead><tr>
                <th>Clipper</th><th>Campaign</th><th>Platform</th>
                <th className="text-right">Views</th><th>Status</th><th>Actions</th>
              </tr></thead>
              <tbody>
                {clips.map(clip=>(
                  <tr key={clip.id}>
                    <td>
                      <div className="flex items-center gap-2">
                        {clip.user.image
                          ? <img src={clip.user.image} className="w-7 h-7 rounded-full" alt=""/>
                          : <div className="w-7 h-7 rounded-full bg-brand-500/20 flex items-center justify-center text-brand-400 text-xs font-bold">{clip.user.username?.[0]?.toUpperCase()}</div>
                        }
                        <span className="text-sm font-semibold">{clip.user.username}</span>
                      </div>
                    </td>
                    <td><p className="text-sm text-white">{clip.campaign.title}</p></td>
                    <td><span className="text-xs bg-dark-surface2 px-2 py-0.5 rounded-full text-dark-muted">{clip.socialAccount.platform}</span></td>
                    <td className="text-right font-semibold">{formatNumber(Number(clip.currentViews))}</td>
                    <td><span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${statusColor[clip.status]}`}>{clip.status}</span></td>
                    <td>
                      <div className="flex items-center gap-2">
                        <a href={clip.videoUrl} target="_blank" rel="noopener noreferrer"
                          className="text-xs text-brand-400 hover:underline">View</a>
                        {clip.status==="PENDING" && (
                          <>
                            <button onClick={()=>review(clip.id,"APPROVED")}
                              className="text-xs bg-green-500/15 text-green-400 border border-green-500/30 px-3 py-1 rounded-lg hover:bg-green-500/25 transition-colors">
                              Approve
                            </button>
                            <button onClick={()=>{
                              const reason = prompt("Rejection reason:");
                              if (reason!==null) review(clip.id,"REJECTED",reason);
                            }} className="text-xs bg-red-500/15 text-red-400 border border-red-500/30 px-3 py-1 rounded-lg hover:bg-red-500/25 transition-colors">
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {clips.length===0 && (
                  <tr><td colSpan={6} className="text-center text-dark-muted py-12">No {tab.toLowerCase()} clips.</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
