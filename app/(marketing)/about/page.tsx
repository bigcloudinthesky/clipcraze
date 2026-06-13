import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { generateBreadcrumbs } from "@/lib/seo";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://clipcraze.site";

export const metadata: Metadata = {
  title: "About ClipCraze — The Performance Clipping Network",
  description:
    "ClipCraze connects brands with 60,000+ faceless creators who turn long-form video into viral short-form clips. Learn how our performance-driven, pay-per-view network works.",
  keywords: [
    "about ClipCraze",
    "clipping network",
    "creator economy platform",
    "performance marketing for creators",
    "faceless content creators",
  ],
  alternates: { canonical: `${BASE_URL}/about` },
  openGraph: {
    title: "About ClipCraze — The Performance Clipping Network",
    description:
      "Connecting brands with 60,000+ creators who turn long-form video into viral short-form clips.",
    url: `${BASE_URL}/about`,
    type: "website",
  },
};

const VALUES = [
  {
    title: "Performance over hype",
    body: "Brands pay for verified views, not follower counts. Every dollar is tied to measurable distribution, so budgets work harder and creators are rewarded fairly.",
  },
  {
    title: "Open to everyone",
    body: "No agency gatekeeping. Any creator can connect an account, claim a campaign, and start earning — whether you have 500 followers or 5 million.",
  },
  {
    title: "Trust by design",
    body: "Atomic budget ledgers, row-level security, and automated fraud detection keep payouts honest and campaigns protected from botted views.",
  },
];

const STATS = [
  { value: "60,000+", label: "Active clippers" },
  { value: "250+", label: "Brand campaigns" },
  { value: "1B+", label: "Views generated" },
  { value: "$50M+", label: "Paid to creators" },
];

export default function AboutPage() {
  const breadcrumbs = generateBreadcrumbs([
    { name: "Home", url: BASE_URL },
    { name: "About", url: `${BASE_URL}/about` },
  ]);

  return (
    <>
      <Script
        id="about-breadcrumbs"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />

      <section className="mx-auto max-w-4xl px-5 py-20 text-center">
        <p className="section-label">Our mission</p>
        <h1 className="font-display text-5xl leading-none tracking-wide text-white sm:text-6xl">
          PAYING CREATORS FOR<br />
          <span className="text-brand-500">REAL DISTRIBUTION.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-dark-muted">
          ClipCraze is a decentralized clipping network. Brands upload long-form video; a global
          network of creators turns it into platform-native short-form clips and publishes to their
          own audiences. Everyone gets paid based on verified performance — not promises.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/login" className="btn-primary">
            Start clipping
          </Link>
          <Link href="/how-it-works" className="btn-ghost">
            How it works
          </Link>
        </div>
      </section>

      <section className="border-y border-dark-border bg-dark-surface/40">
        <div className="mx-auto grid max-w-5xl grid-cols-2 gap-6 px-5 py-14 md:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="text-center">
              <div className="font-display text-4xl tracking-wide text-brand-500">{s.value}</div>
              <div className="mt-1 text-sm text-dark-muted">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-20">
        <h2 className="mb-10 text-center font-display text-4xl tracking-wide text-white">
          WHAT WE BELIEVE
        </h2>
        <div className="grid gap-6 md:grid-cols-3">
          {VALUES.map((v) => (
            <div key={v.title} className="card p-6">
              <h3 className="mb-3 text-lg font-bold text-white">{v.title}</h3>
              <p className="text-sm leading-relaxed text-dark-muted">{v.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 pb-24 text-center">
        <div className="card p-10">
          <h2 className="font-display text-3xl tracking-wide text-white">READY TO EARN?</h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-dark-muted">
            Connect your TikTok, Instagram, YouTube, or X account and claim your first campaign in
            minutes. It is completely free to join.
          </p>
          <Link href="/login" className="btn-primary mx-auto mt-6 w-fit">
            Create your free account
          </Link>
        </div>
      </section>
    </>
  );
}
