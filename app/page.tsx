import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { prisma, safeRead, dbReachable } from "@/lib/db";
import { formatNumber, formatCurrency } from "@/lib/utils";
import { generateFAQSchema } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "ClipCraze — Grow. Clip. Get Paid.",
  description:
    "Join 60,000+ clippers earning money creating viral short-form content for top brands on TikTok, Instagram, YouTube & X. Real-time analytics, instant payouts, and performance-based rewards.",
  keywords: [
    "make money creating clips",
    "short-form video monetization",
    "TikTok clipper",
    "Instagram Reels creator",
    "YouTube Shorts money",
    "creator economy",
    "affiliate marketing creators",
  ],
  openGraph: {
    title: "ClipCraze — Grow. Clip. Get Paid.",
    description: "Join 60,000+ clippers earning money from viral short-form content.",
    type: "website",
    url: process.env.NEXT_PUBLIC_APP_URL,
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
      },
    ],
  },
};

export default async function HomePage() {
  // safeRead skips the DB during `next build` prerender and whenever the
  // database is unreachable (Prisma's native engine can otherwise SIGSEGV the
  // process on a dead connection). Fallbacks keep the marketing page rendering;
  // ISR refreshes live numbers once the DB is reachable. See lib/db.ts.
  const [campaignCount, clipperCount, totalViews] = await Promise.all([
    safeRead(() => prisma.campaign.count({ where: { status: "ACTIVE" } }), 186),
    safeRead(() => prisma.user.count({ where: { role: "CLIPPER" } }), 60000),
    safeRead(
      () =>
        prisma.clipSubmission
          .aggregate({ _sum: { currentViews: true } })
          .then((r) => Number(r._sum.currentViews || 0)),
      357000000000
    ),
  ]);

  const dbUp = await dbReachable();

  const activeCampaigns = dbUp
    ? await prisma.campaign
        .findMany({
          where: { status: "ACTIVE", isPublic: true },
          orderBy: { remainingBudget: "desc" },
          take: 6,
          select: {
            id: true,
            title: true,
            brandName: true,
            category: true,
            type: true,
            baseCpm: true,
            bountyPerView: true,
            totalBudget: true,
            spentBudget: true,
            platforms: true,
            _count: { select: { clipSubmissions: true } },
          },
        })
        .catch(() => [])
    : [];

  const topClippers = dbUp
    ? await prisma.user
        .findMany({
          where: { lifetimeEarned: { gt: 0 }, isBanned: false, privateProfile: false },
          orderBy: { lifetimeEarned: "desc" },
          take: 5,
          select: {
            id: true,
            username: true,
            name: true,
            image: true,
            lifetimeEarned: true,
            isVerified: true,
          },
        })
        .catch(() => [])
    : [];

  const faqSchema = generateFAQSchema([
    {
      question: "How do I start earning on ClipCraze?",
      answer:
        "Sign up with your Google or Discord account, verify your social media profiles, and browse active campaigns. Submit your clips from TikTok, Instagram, YouTube, or X to earn CPM or bounty rewards based on views and engagement.",
    },
    {
      question: "What platforms are supported?",
      answer:
        "We support TikTok, Instagram Reels, YouTube Shorts, and X (Twitter). You can submit clips from multiple accounts to maximize earnings.",
    },
    {
      question: "How are payouts calculated?",
      answer:
        "Payouts are calculated based on views (CPM), engagement metrics, and audience quality. We detect fraud and ensure only legitimate views are counted. Minimum payout is $10 via PayPal, Stripe, or crypto.",
    },
    {
      question: "Is there a fee?",
      answer:
        "No! ClipCraze is completely free to use. We never take a cut of your earnings. We only profit when brands successfully reach their audience goals.",
    },
  ]);

  return (
    <div style={{fontFamily:"'DM Sans',sans-serif",background:"#080808",color:"#fff",minHeight:"100vh"}}>
      {/* NAV */}
      <nav style={{position:"sticky",top:0,zIndex:999,background:"rgba(8,8,8,.92)",backdropFilter:"blur(16px)",borderBottom:"1px solid #252525",display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 5%",height:66}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:34,height:34,borderRadius:8,background:"#5558E8",display:"flex",alignItems:"center",justifyContent:"center"}}>
            <span style={{fontFamily:"'Bebas Neue'",fontSize:18,color:"#fff",letterSpacing:2}}>CC</span>
          </div>
          <span style={{fontFamily:"'Bebas Neue'",fontSize:22,letterSpacing:3}}>CLIPCRAZE</span>
        </div>
        <div style={{display:"flex",gap:28}}>
          {[["/campaigns","Campaigns"],["/leaderboard","Leaderboard"],["/how-it-works","How it Works"],["/pricing","Pricing"],["/about","About"]].map(([h,l])=>(
            <Link key={h} href={h} style={{fontSize:14,fontWeight:500,color:"#888"}}>{l}</Link>
          ))}
        </div>
        <div style={{display:"flex",gap:10}}>
          <Link href="/login" style={{padding:"9px 20px",border:"1.5px solid #252525",borderRadius:8,fontSize:14,fontWeight:500,color:"#ccc"}}>Sign In</Link>
          <Link href="/login" style={{padding:"9px 20px",background:"#5558E8",borderRadius:8,fontSize:14,fontWeight:600,color:"#fff"}}>Get Started</Link>
        </div>
      </nav>

      {/* HERO */}
      <section style={{padding:"110px 5% 90px",textAlign:"center",position:"relative",overflow:"hidden"}}>
        <div className="grid-bg" style={{position:"absolute",inset:0,zIndex:0,maskImage:"radial-gradient(ellipse 80% 60% at 50% 0%,black,transparent)",WebkitMaskImage:"radial-gradient(ellipse 80% 60% at 50% 0%,black,transparent)"}}/>
        <div style={{position:"absolute",top:"-10%",left:"50%",transform:"translateX(-50%)",width:800,height:400,borderRadius:"50%",background:"radial-gradient(ellipse,rgba(85,88,232,.15) 0%,transparent 70%)"}}/>
        <div style={{position:"relative",zIndex:1}}>
          <div style={{display:"inline-flex",alignItems:"center",gap:8,background:"#111",border:"1px solid #252525",borderRadius:24,padding:"7px 18px",marginBottom:36,fontSize:12,color:"#888"}}>
            <span style={{width:8,height:8,borderRadius:"50%",background:"#22c55e",display:"inline-block"}}/>
            Alpha Release — Be among the first 60K+ clippers
          </div>
          <h1 style={{fontFamily:"'Bebas Neue'",fontSize:"clamp(68px,12vw,136px)",letterSpacing:".01em",lineHeight:.9,marginBottom:28}}>
            GROW. CLIP.<br/><span style={{color:"#5558E8"}}>GET PAID.</span>
          </h1>
          <p style={{fontSize:18,color:"#888",maxWidth:520,margin:"0 auto 44px",lineHeight:1.75}}>
            Join 60,000+ clippers earning real money by creating viral content for top brands. TikTok, Instagram, YouTube &amp; X.
          </p>
          <div style={{display:"flex",gap:14,justifyContent:"center",marginBottom:72,flexWrap:"wrap"}}>
            <Link href="/login" style={{padding:"15px 36px",background:"#5558E8",borderRadius:8,fontSize:16,fontWeight:600,color:"#fff",display:"inline-flex",alignItems:"center",gap:8}}>Start Clipping →</Link>
            <a href="#brands" style={{padding:"15px 36px",border:"1.5px solid #252525",borderRadius:8,fontSize:16,fontWeight:500,color:"#ccc",display:"inline-flex",alignItems:"center"}}>For Brands</a>
          </div>
          <div style={{display:"flex",gap:18,justifyContent:"center",flexWrap:"wrap"}}>
            {[
              {val:`${campaignCount}+`, label:"Active Campaigns"},
              {val:formatNumber(clipperCount),  label:"Active Clippers"},
              {val:formatNumber(totalViews),    label:"Views Generated"},
              {val:"$50M+",                     label:"Paid to Clippers"},
            ].map(s=>(
              <div key={s.label} style={{background:"#111",border:"1px solid #252525",borderRadius:14,padding:"22px 30px",minWidth:140,textAlign:"center"}}>
                <div style={{fontFamily:"'Bebas Neue'",fontSize:40,letterSpacing:2,color:"#5558E8",lineHeight:1}}>{s.val}</div>
                <div style={{fontSize:12,color:"#666",marginTop:6}}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PLATFORMS */}
      <div style={{borderTop:"1px solid #252525",borderBottom:"1px solid #252525",padding:"16px 5%",display:"flex",alignItems:"center",justifyContent:"center",gap:10,flexWrap:"wrap"}}>
        <span style={{fontSize:11,letterSpacing:2.5,textTransform:"uppercase",color:"#333",marginRight:8}}>Tracks Across</span>
        {["TikTok","Instagram","YouTube","X (Twitter)"].map(p=>(
          <span key={p} style={{padding:"7px 18px",borderRadius:20,background:"#181818",border:"1px solid #252525",fontSize:13,fontWeight:600}}>{p}</span>
        ))}
      </div>

      {/* HOW IT WORKS */}
      <section style={{padding:"96px 5%"}}>
        <div style={{textAlign:"center",marginBottom:60}}>
          <p style={{fontSize:11,letterSpacing:3,textTransform:"uppercase",color:"#5558E8",fontWeight:700,marginBottom:12}}>How It Works</p>
          <h2 style={{fontFamily:"'Bebas Neue'",fontSize:"clamp(42px,7vw,80px)",letterSpacing:".02em"}}>3 STEPS TO START EARNING</h2>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(280px,1fr))",gap:22}}>
          {[
            {n:"01",t:"Connect Your Account",d:'Submit your social handle. Add "craze2026" to your bio. Our API verifies ownership automatically within 1 hour.'},
            {n:"02",t:"Join a Campaign",d:"Browse verified brand campaigns. Get admin approval (100+ followers, 50K+ Tier 1 views), then join CPM or Bounty campaigns."},
            {n:"03",t:"Get Paid",d:"Views tracked every 24 hours. When your campaign ends, receive PayPal or crypto payout within 2–3 business days. Min $10."},
          ].map((s,i)=>(
            <div key={i} style={{background:"#111",border:"1px solid #252525",borderRadius:18,padding:"36px 30px",position:"relative",overflow:"hidden"}}>
              <span style={{fontFamily:"'Bebas Neue'",fontSize:110,lineHeight:1,position:"absolute",right:12,top:4,color:"rgba(255,255,255,.04)",userSelect:"none"}}>{s.n}</span>
              <div style={{width:48,height:48,borderRadius:14,background:"rgba(85,88,232,.14)",display:"flex",alignItems:"center",justifyContent:"center",marginBottom:22,fontSize:22}}>
                {["🔗","🎯","💸"][i]}
              </div>
              <h3 style={{fontSize:19,fontWeight:700,marginBottom:12}}>{s.t}</h3>
              <p style={{fontSize:14,color:"#888",lineHeight:1.8}}>{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CATEGORIES */}
      <section style={{padding:"96px 5%",background:"#111"}}>
        <div style={{textAlign:"center",marginBottom:56}}>
          <p style={{fontSize:11,letterSpacing:3,textTransform:"uppercase",color:"#5558E8",fontWeight:700,marginBottom:12}}>Categories</p>
          <h2 style={{fontFamily:"'Bebas Neue'",fontSize:"clamp(42px,7vw,80px)",letterSpacing:".02em"}}>CLIP FOR ANY NICHE</h2>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:16}}>
          {[
            {name:"Gaming",        col:"#7C3AED", icon:"🎮"},
            {name:"Film",          col:"#DC2626", icon:"🎬"},
            {name:"Sports",        col:"#059669", icon:"⚽"},
            {name:"Brand/Product", col:"#D97706", icon:"📦"},
            {name:"Podcast",       col:"#DB2777", icon:"🎙️"},
            {name:"Other",         col:"#0891B2", icon:"✨"},
          ].map((c,i)=>(
            <div key={i} style={{background:"#080808",border:"1px solid #252525",borderRadius:16,padding:"28px 22px",cursor:"pointer",transition:"border-color .2s"}}>
              <div style={{width:52,height:52,borderRadius:14,background:c.col+"20",border:`1px solid ${c.col}44`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,marginBottom:16}}>{c.icon}</div>
              <h3 style={{fontSize:16,fontWeight:700,marginBottom:4}}>{c.name}</h3>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section style={{padding:"96px 5%"}} id="features">
        <div style={{textAlign:"center",marginBottom:56}}>
          <p style={{fontSize:11,letterSpacing:3,textTransform:"uppercase",color:"#5558E8",fontWeight:700,marginBottom:12}}>Platform</p>
          <h2 style={{fontFamily:"'Bebas Neue'",fontSize:"clamp(42px,7vw,80px)",letterSpacing:".02em"}}>EVERYTHING YOU NEED</h2>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(230px,1fr))",gap:16}}>
          {[
            {icon:"📊",t:"Daily Analytics",      d:"Views, likes & earnings updated every 24 hours."},
            {icon:"🛡️",t:"Viewbot Detection",    d:"AI filters fake views — only pay for real reach."},
            {icon:"💰",t:"Flexible Payouts",      d:"PayPal, Bitcoin, Ethereum & USDT supported."},
            {icon:"📱",t:"4 Platforms",           d:"TikTok, Instagram, YouTube & X in one dashboard."},
            {icon:"⚡",t:"Bounty System",         d:"Hit view milestones, share the prize pot."},
            {icon:"👥",t:"Team Referrals",        d:"Earn 5–10% from every clipper you refer."},
            {icon:"🔔",t:"Live Notifications",    d:"Instant alerts via email, Discord & in-app."},
            {icon:"🏆",t:"XP & Level System",     d:"Level up Bronze → Diamond as you grow."},
          ].map((f,i)=>(
            <div key={i} style={{background:"#111",border:"1px solid #252525",borderRadius:14,padding:"26px 22px"}}>
              <div style={{fontSize:28,marginBottom:14}}>{f.icon}</div>
              <h3 style={{fontSize:15,fontWeight:700,marginBottom:8}}>{f.t}</h3>
              <p style={{fontSize:13,color:"#888",lineHeight:1.7}}>{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* LIVE CAMPAIGNS */}
      <section style={{padding:"96px 5%",background:"#111"}} id="campaigns">
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:44,flexWrap:"wrap",gap:16}}>
          <div>
            <p style={{fontSize:11,letterSpacing:3,textTransform:"uppercase",color:"#5558E8",fontWeight:700,marginBottom:8}}>Live Now</p>
            <h2 style={{fontFamily:"'Bebas Neue'",fontSize:"clamp(36px,6vw,64px)",letterSpacing:".02em"}}>ACTIVE CAMPAIGNS</h2>
          </div>
          <Link href="/campaigns" style={{padding:"11px 22px",border:"1.5px solid #252525",borderRadius:8,fontSize:14,fontWeight:500,color:"#ccc"}}>Browse All →</Link>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(290px,1fr))",gap:20}}>
          {activeCampaigns.length > 0 ? activeCampaigns.map(camp=>(
            <div key={camp.id} style={{background:"#080808",border:"1px solid #252525",borderRadius:18,overflow:"hidden"}}>
              <div style={{height:130,background:"linear-gradient(135deg,rgba(85,88,232,.2),#181818)",display:"flex",alignItems:"center",justifyContent:"center",position:"relative",padding:"0 20px"}}>
                <span style={{fontFamily:"'Bebas Neue'",fontSize:24,letterSpacing:3,textAlign:"center"}}>{camp.title}</span>
                <span style={{position:"absolute",top:12,left:12,background:"rgba(34,197,94,.15)",color:"#22c55e",border:"1px solid rgba(34,197,94,.3)",padding:"3px 10px",borderRadius:20,fontSize:11,fontWeight:700}}>● LIVE</span>
                <span style={{position:"absolute",top:12,right:12,background:"rgba(85,88,232,.2)",color:"#8b8ff0",border:"1px solid rgba(85,88,232,.3)",padding:"3px 10px",borderRadius:20,fontSize:11,fontWeight:600}}>{camp.type}</span>
              </div>
              <div style={{padding:20}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:16,alignItems:"flex-end"}}>
                  <div>
                    <p style={{fontSize:11,color:"#666",marginBottom:3}}>Budget</p>
                    <p style={{fontFamily:"'Bebas Neue'",fontSize:34,letterSpacing:1,color:"#5558E8",lineHeight:1}}>${camp.totalBudget.toLocaleString()}</p>
                  </div>
                  <div style={{textAlign:"right"}}>
                    <p style={{fontSize:11,color:"#666",marginBottom:3}}>Per 1K Views</p>
                    <p style={{fontFamily:"'Bebas Neue'",fontSize:34,letterSpacing:1,lineHeight:1}}>{camp.type==="CPM"?`$${camp.baseCpm}`:`$${camp.bountyPerView?.toFixed(4)}`}</p>
                  </div>
                </div>
                <div style={{height:4,background:"#252525",borderRadius:4,marginBottom:8,overflow:"hidden"}}>
                  <div style={{width:`${Math.min((camp.spentBudget/camp.totalBudget)*100,100)}%`,height:"100%",background:"#5558E8",borderRadius:4}}/>
                </div>
                <div style={{display:"flex",justifyContent:"space-between",fontSize:12,color:"#666",marginBottom:18}}>
                  <span>{Math.round((camp.spentBudget/camp.totalBudget)*100)}% used</span>
                  <span>{camp._count.clipSubmissions} joined</span>
                </div>
                <Link href={`/campaigns/${camp.id}`} style={{display:"block",width:"100%",textAlign:"center",padding:"11px",background:"#5558E8",borderRadius:8,fontSize:14,fontWeight:600,color:"#fff"}}>Join Campaign</Link>
              </div>
            </div>
          )) : (
            <div style={{gridColumn:"1/-1",textAlign:"center",padding:"60px 0",color:"#444"}}>
              <p style={{fontSize:18,fontWeight:600,marginBottom:8}}>Campaigns launching soon</p>
              <Link href="/login" style={{color:"#5558E8"}}>Sign up to get notified →</Link>
            </div>
          )}
        </div>
      </section>

      {/* LEADERBOARD */}
      <section style={{padding:"96px 5%"}} id="leaderboard">
        <div style={{textAlign:"center",marginBottom:48}}>
          <p style={{fontSize:11,letterSpacing:3,textTransform:"uppercase",color:"#5558E8",fontWeight:700,marginBottom:12}}>Top Earners</p>
          <h2 style={{fontFamily:"'Bebas Neue'",fontSize:"clamp(42px,7vw,80px)",letterSpacing:".02em"}}>GLOBAL LEADERBOARD</h2>
          <p style={{color:"#666",fontSize:14,marginTop:10}}>Public rankings — no login required.</p>
        </div>
        <div style={{background:"#111",border:"1px solid #252525",borderRadius:18,overflow:"hidden",maxWidth:700,margin:"0 auto"}}>
          <div style={{display:"grid",gridTemplateColumns:"52px 1fr 110px 110px",padding:"12px 24px",borderBottom:"1px solid #252525",fontSize:11,letterSpacing:2,textTransform:"uppercase",color:"#444",fontWeight:700}}>
            <div>Rank</div><div>Clipper</div><div style={{textAlign:"right"}}>Views</div><div style={{textAlign:"right"}}>Earned</div>
          </div>
          {topClippers.length > 0 ? topClippers.map((u,i)=>(
            <div key={u.id} style={{display:"grid",gridTemplateColumns:"52px 1fr 110px 110px",padding:"15px 24px",borderBottom:i<topClippers.length-1?"1px solid #1a1a1a":"none",alignItems:"center"}}>
              <div style={{fontFamily:"'Bebas Neue'",fontSize:22,color:i===0?"#FFD700":i===1?"#C0C0C0":i===2?"#CD7F32":"#444"}}>#{i+1}</div>
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                {u.image?<img src={u.image} style={{width:32,height:32,borderRadius:"50%"}} alt=""/>:
                  <div style={{width:32,height:32,borderRadius:"50%",background:"rgba(85,88,232,.3)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,fontWeight:700,color:"#8b8ff0"}}>{(u.username||u.name||"?")[0].toUpperCase()}</div>}
                <span style={{fontSize:15,fontWeight:600}}>{u.username||u.name}</span>
                {u.isVerified&&<span style={{background:"rgba(85,88,232,.2)",color:"#8b8ff0",padding:"2px 8px",borderRadius:20,fontSize:10,fontWeight:700}}>✓</span>}
              </div>
              <div style={{textAlign:"right",color:"#666",fontSize:14}}>—</div>
              <div style={{textAlign:"right",color:"#22c55e",fontWeight:700,fontSize:15}}>{formatCurrency(u.lifetimeEarned)}</div>
            </div>
          )) : (
            <div style={{textAlign:"center",padding:"40px 0",color:"#444",fontSize:14}}>Leaderboard launching soon. Be the first!</div>
          )}
          <div style={{padding:"16px 24px",textAlign:"center",borderTop:"1px solid #252525"}}>
            <Link href="/leaderboard" style={{padding:"10px 24px",border:"1.5px solid #252525",borderRadius:8,fontSize:14,fontWeight:500,color:"#ccc"}}>View Full Leaderboard →</Link>
          </div>
        </div>
      </section>

      {/* FOR BRANDS */}
      <section style={{padding:"96px 5%",background:"#5558E8",textAlign:"center",position:"relative",overflow:"hidden"}} id="brands">
        <div className="grid-bg" style={{position:"absolute",inset:0,opacity:.15}}/>
        <div style={{position:"relative",zIndex:1}}>
          <p style={{fontSize:11,letterSpacing:3,textTransform:"uppercase",color:"rgba(255,255,255,.55)",fontWeight:700,marginBottom:16}}>For Brands</p>
          <h2 style={{fontFamily:"'Bebas Neue'",fontSize:"clamp(48px,9vw,100px)",letterSpacing:".02em",color:"#fff",marginBottom:16,lineHeight:.95}}>READY TO GO VIRAL?</h2>
          <p style={{color:"rgba(255,255,255,.75)",fontSize:18,maxWidth:500,margin:"0 auto 48px",lineHeight:1.75}}>
            Launch your campaign with 60K+ clippers. Packages from $500 trial to $1M. We take 30%, rest goes to clippers.
          </p>
          <div style={{display:"flex",gap:14,justifyContent:"center",flexWrap:"wrap",marginBottom:40}}>
            {[{l:"Email",v:"clipcrazeguard@gmail.com"},{l:"TikTok",v:"@clipcrazeguard"},{l:"Instagram",v:"@clipcrazeguard"},{l:"Discord",v:"discord.gg/JdXM26tU"}].map(c=>(
              <div key={c.l} style={{background:"rgba(255,255,255,.12)",border:"1px solid rgba(255,255,255,.25)",borderRadius:12,padding:"14px 22px",textAlign:"left",minWidth:160}}>
                <div style={{fontSize:10,color:"rgba(255,255,255,.5)",letterSpacing:1.5,marginBottom:5,textTransform:"uppercase"}}>{c.l}</div>
                <div style={{fontSize:13,fontWeight:600,color:"#fff"}}>{c.v}</div>
              </div>
            ))}
          </div>
          <div style={{display:"flex",gap:14,justifyContent:"center",flexWrap:"wrap"}}>
            <a href="mailto:clipcrazeguard@gmail.com" style={{background:"#fff",color:"#5558E8",border:"none",borderRadius:8,padding:"15px 36px",fontSize:16,fontWeight:700}}>Start Your Campaign</a>
            <a href="https://discord.gg/JdXM26tU" target="_blank" style={{background:"transparent",color:"#fff",border:"2px solid rgba(255,255,255,.4)",borderRadius:8,padding:"15px 36px",fontSize:16,fontWeight:600}}>Join Discord</a>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{padding:"64px 5% 32px",background:"#080808",borderTop:"1px solid #252525"}}>
        <div style={{display:"flex",flexWrap:"wrap",gap:40,marginBottom:52}}>
          <div style={{flex:"1 1 220px",minWidth:200}}>
            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:18}}>
              <div style={{width:32,height:32,borderRadius:6,background:"#5558E8",display:"flex",alignItems:"center",justifyContent:"center"}}>
                <span style={{fontFamily:"'Bebas Neue'",fontSize:16,color:"#fff",letterSpacing:2}}>CC</span>
              </div>
              <span style={{fontFamily:"'Bebas Neue'",fontSize:20,letterSpacing:3}}>CLIPCRAZE</span>
            </div>
            <p style={{fontSize:13,color:"#666",lineHeight:1.8,maxWidth:230,marginBottom:20}}>
              The #1 platform for clippers to earn money creating viral short-form content for TikTok, Instagram, YouTube &amp; X.
            </p>
          </div>
          {[
            {h:"Product",l:["Campaigns","Features","Leaderboard","Blog","Start Clipping"]},
            {h:"Compare", l:["vs CLIPPING","vs Clouted","vs Promote.fun","vs Vyro","Best Platforms"]},
            {h:"Legal",   l:["Terms of Service","Privacy Policy","Cookie Policy","Clipper Terms"]},
          ].map(col=>(
            <div key={col.h} style={{flex:"1 1 120px",minWidth:110}}>
              <h4 style={{fontSize:11,letterSpacing:2,textTransform:"uppercase",fontWeight:700,marginBottom:18}}>{col.h}</h4>
              {col.l.map(link=><p key={link} style={{fontSize:13,color:"#666",marginBottom:10}}>{link}</p>)}
            </div>
          ))}
        </div>
        <div style={{borderTop:"1px solid #252525",paddingTop:24,display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:12}}>
          <p style={{fontSize:13,color:"#444"}}>© 2026 ClipCraze. All rights reserved.</p>
          <p style={{fontSize:13,color:"#333"}}>clipcraze.site</p>
        </div>
      </footer>

      {/* FAQ Schema */}
      <Script
        id="faq-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqSchema),
        }}
      />
    </div>
  );
}
