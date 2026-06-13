"use client";
import { useState } from "react";
import { signOut } from "next-auth/react";

interface UserData { username:string|null; bio:string|null; privateProfile:boolean; email:string|null; name:string|null; image:string|null; }

export function SettingsForm({ user }: { user: UserData }) {
  const [username, setUsername] = useState(user.username||"");
  const [bio, setBio] = useState(user.bio||"");
  const [priv, setPriv] = useState(user.privateProfile);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{type:"ok"|"err";text:string}|null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setLoading(true); setMsg(null);
    try {
      const res = await fetch("/api/settings", {
        method:"PATCH", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ username, bio, privateProfile: priv }),
      });
      const data = await res.json();
      if (!res.ok) { setMsg({type:"err",text:data.error}); return; }
      setMsg({type:"ok",text:"Settings saved!"});
    } catch { setMsg({type:"err",text:"Network error"}); }
    finally { setLoading(false); }
  }

  return (
    <div className="max-w-2xl space-y-5">
      {/* Profile card */}
      <div className="card p-5">
        <h2 className="font-bold text-white mb-4">Profile</h2>
        <form onSubmit={save} className="space-y-4">
          <div className="flex items-center gap-4 mb-5">
            {user.image
              ? <img src={user.image} className="w-16 h-16 rounded-full border-2 border-dark-border" alt=""/>
              : <div className="w-16 h-16 rounded-full bg-brand-500/30 border-2 border-brand-500/50 flex items-center justify-center text-brand-400 text-2xl font-bold">{(user.name||"?")[0].toUpperCase()}</div>
            }
            <div>
              <p className="font-bold text-white">{user.name}</p>
              <p className="text-xs text-dark-muted">{user.email}</p>
            </div>
          </div>
          <div>
            <label className="text-xs text-dark-muted mb-1.5 block">Username</label>
            <input value={username} onChange={e=>setUsername(e.target.value)} placeholder="yourname" className="input"/>
          </div>
          <div>
            <label className="text-xs text-dark-muted mb-1.5 block">Bio</label>
            <textarea value={bio} onChange={e=>setBio(e.target.value)} placeholder="Tell clippers about yourself..." rows={3} className="input resize-none"/>
          </div>
          {msg && <p className={`text-xs px-3 py-2 rounded-lg ${msg.type==="ok"?"bg-green-500/10 text-green-400":"bg-red-500/10 text-red-400"}`}>{msg.text}</p>}
          <button type="submit" disabled={loading} className="btn-primary">{loading?"Saving...":"Save Changes"}</button>
        </form>
      </div>

      {/* Privacy */}
      <div className="card p-5">
        <h2 className="font-bold text-white mb-4">Privacy</h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-white">Private Profile</p>
            <p className="text-xs text-dark-muted mt-0.5">Hides your profile, blurs you on leaderboards, anonymizes username.</p>
          </div>
          <button onClick={()=>setPriv(!priv)}
            className={`w-12 h-6 rounded-full transition-colors relative ${priv?"bg-brand-500":"bg-dark-surface2 border border-dark-border"}`}>
            <div className={`w-5 h-5 rounded-full bg-white absolute top-0.5 transition-transform ${priv?"translate-x-6":"translate-x-0.5"}`}/>
          </button>
        </div>
      </div>

      {/* Danger */}
      <div className="card p-5 border-red-500/20">
        <h2 className="font-bold text-white mb-4">Account</h2>
        <button onClick={()=>signOut({callbackUrl:"/"})}
          className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg text-sm font-semibold transition-colors">
          Sign Out
        </button>
      </div>
    </div>
  );
}
