import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { generateBreadcrumbs } from "@/lib/seo";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://clipcraze.site";

export const metadata: Metadata = {
  title: "How It Works — Clip, Publish & Get Paid in 4 Steps",
  description:
    "Learn how ClipCraze works: browse brand campaigns, download source footage, publish your edits to TikTok, Instagram, YouTube or X, and earn CPM payouts for every verified view.",
  keywords: [
    "how clipping works",
    "how to make money clipping videos",
    "submit clips for money",
    "CPM payout creator",
    "faceless creator earnings",
  ],
  alternates: { canonical: `${BASE_URL}/how-it-works` },
  openGraph: {
    title: "How It Works — Clip, Publish & Get Paid in 4 Steps",
    description:
      "Browse campaigns, clip the footage, publish to your accounts, and earn for every verified view.",
    url: `${BASE_URL}/how-it-works`,
    type: "website",
  },
};

const STEPS = [
  {
    n: "01",
    title: "Browse & claim a campaign",
    body: "Pick from hundreds of active brand campaigns across gaming, sports, podcasts, film, and products. Download the raw source footage, brand brief, and audio assets.",
  },
  {
    n: "02",
    title: "Clip & edit your way",
    body: "Cut the long-form footage into hook-driven, platform-native short-form clips. Use our built-in tools — or your own editor — to craft scroll-stopping vertical videos.",
  },
  {
    n: "03",
    title: "Publish to your accounts",
    body: "Post your clips to TikTok, Instagram Reels, YouTube Shorts, or X under your own niche accounts, then submit the live links back to your ClipCraze dashboard.",
  },
  {
    n: "04",
    title: "Track views & get paid",
    body: "Our analytics workers verify your views around the clock. Earnings accrue automatically by CPM or bounty, and you can withdraw from $10 via PayPal, Stripe, or crypto.",
  },
];

const BRAND_STEPS = [
  {
    title: "Upload long-form video",
    body: "Drop in a podcast, livestream, or VOD. Our AI pipeline transcribes it, scores the strongest 30–90s moments, and auto-frames vertical 9:16 clips.",
  },
  {
    title: "Set budget & targeting",
    body: "Choose a CPM or bounty, set your budget (held in escrow), and define geo and niche rules. The campaign auto-pauses when the budget is spent.",
  },
  {
    title: "Reach real audiences",
    body: "Thousands of creators distribute your content to niche audiences. You only pay for verified views — fraud and botted traffic are filtered automatically.",
  },
];

export default function HowItWorksPage() {
  const breadcrumbs = generateBreadcrumbs([
    { name: "Home", url: BASE_URL },
    { name: "How it works", url: `${BASE_URL}/how-it-works` },
  ]);

  const howToSchema = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: "How to earn money clipping videos on ClipCraze",
    description:
      "A four-step guide to earning money by clipping long-form video into short-form content on ClipCraze.",
    step: STEPS.map((s, i) => ({
      "@type": "HowToStep",
      position: i + 1,
      name: s.title,
      text: s.body,
    })),
  };

  return (
    <>
      <Script
        id="hiw-breadcrumbs"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />
      <Script
        id="hiw-howto"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
      />

      <section className="mx-auto max-w-4xl px-5 py-20 text-center">
        <p className="section-label">For creators</p>
        <h1 className="font-display text-5xl leading-none tracking-wide text-white sm:text-6xl">
          FROM CLIP TO CASH<br />
          <span className="text-brand-500">IN FOUR STEPS.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-dark-muted">
          No audience required to start. Connect an account, claim a campaign, and earn for every
          view you generate.
        </p>
      </section>

      <section className="mx-auto max-w-4xl px-5 pb-10">
        <div className="space-y-5">
          {STEPS.map((s) => (
            <div key={s.n} className="card flex gap-6 p-7">
              <span className="font-display text-5xl leading-none text-brand-500/60">{s.n}</span>
              <div>
                <h2 className="text-lg font-bold text-white">{s.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-dark-muted">{s.body}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-10 text-center">
          <Link href="/campaigns" className="btn-primary mx-auto w-fit">
            Browse live campaigns
          </Link>
        </div>
      </section>

      <section className="border-t border-dark-border bg-dark-surface/40">
        <div className="mx-auto max-w-5xl px-5 py-20">
          <div className="mb-10 text-center">
            <p className="section-label">For brands</p>
            <h2 className="font-display text-4xl tracking-wide text-white">
              DISTRIBUTION ON AUTOPILOT
            </h2>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {BRAND_STEPS.map((s, i) => (
              <div key={s.title} className="card p-6">
                <span className="badge mb-4 bg-brand-500/15 text-brand-400">Step {i + 1}</span>
                <h3 className="mb-2 text-base font-bold text-white">{s.title}</h3>
                <p className="text-sm leading-relaxed text-dark-muted">{s.body}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link href="/pricing" className="btn-ghost mx-auto w-fit">
              See brand pricing
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
