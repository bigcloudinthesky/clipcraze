import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { Check } from "lucide-react";
import { generateBreadcrumbs, generateFAQSchema } from "@/lib/seo";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://clipcraze.site";

export const metadata: Metadata = {
  title: "Pricing — Free for Creators, Pay-per-View for Brands",
  description:
    "ClipCraze is 100% free for creators — we never take a cut of your earnings. Brands launch performance campaigns from $1,000 with CPM rates between $0.20 and $3.00 per 1,000 views.",
  keywords: [
    "ClipCraze pricing",
    "clipping platform pricing",
    "CPM rates creators",
    "pay per view campaign",
    "creator monetization cost",
  ],
  alternates: { canonical: `${BASE_URL}/pricing` },
  openGraph: {
    title: "Pricing — Free for Creators, Pay-per-View for Brands",
    description:
      "Free for creators. Brands launch performance campaigns from $1,000 with CPM rates from $0.20 to $3.00.",
    url: `${BASE_URL}/pricing`,
    type: "website",
  },
};

const CREATOR_PERKS = [
  "Unlimited campaign submissions",
  "Real-time view & earnings analytics",
  "Instant payouts from $10 (PayPal, Stripe, crypto)",
  "Connect unlimited TikTok, IG, YouTube & X accounts",
  "Team & collaboration tools",
  "We never take a cut of your earnings",
];

const BRAND_PLANS = [
  {
    name: "Starter",
    budget: "$1,000",
    cpm: "$0.20 – $0.60",
    featured: false,
    features: [
      "Up to 1,000 clippers",
      "CPM or bounty campaigns",
      "Automated fraud detection",
      "Basic geo targeting (Tier 1)",
      "Email support",
    ],
  },
  {
    name: "Growth",
    budget: "$3,500",
    cpm: "$0.60 – $1.50",
    featured: true,
    features: [
      "Up to 25,000 clippers",
      "AI long-form → short-form clipping",
      "Advanced geo & niche targeting",
      "Real-time budget escrow & auto-pause",
      "Priority support",
    ],
  },
  {
    name: "Scale",
    budget: "$8,000+",
    cpm: "$1.50 – $3.00",
    featured: false,
    features: [
      "Unlimited clippers",
      "Dedicated campaign manager",
      "Custom CPM & milestone bounties",
      "API access & webhooks",
      "Custom fraud & compliance rules",
    ],
  },
];

const FAQS = [
  {
    question: "Is ClipCraze really free for creators?",
    answer:
      "Yes. Creators pay nothing to join, submit clips, or withdraw earnings. ClipCraze only earns from brand campaign budgets, never from creator payouts.",
  },
  {
    question: "How much do brands pay per view?",
    answer:
      "Brands set a CPM (cost per 1,000 views) between $0.20 and $3.00 depending on niche, geography, and campaign tier. Bounty campaigns instead split a fixed prize pool across the best-performing clips.",
  },
  {
    question: "What is the minimum campaign budget?",
    answer:
      "Brand campaigns start at $1,000. Budgets are held in escrow and the campaign auto-pauses when the budget is exhausted, so you never overspend.",
  },
  {
    question: "When do creators get paid?",
    answer:
      "Earnings accrue as views are verified by our analytics workers. You can withdraw once your balance reaches $10 via PayPal, Stripe, or crypto.",
  },
];

export default function PricingPage() {
  const breadcrumbs = generateBreadcrumbs([
    { name: "Home", url: BASE_URL },
    { name: "Pricing", url: `${BASE_URL}/pricing` },
  ]);
  const faqSchema = generateFAQSchema(FAQS);

  return (
    <>
      <Script
        id="pricing-breadcrumbs"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />
      <Script
        id="pricing-faq"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <section className="mx-auto max-w-4xl px-5 py-20 text-center">
        <p className="section-label">Pricing</p>
        <h1 className="font-display text-5xl leading-none tracking-wide text-white sm:text-6xl">
          FREE FOR CREATORS.<br />
          <span className="text-brand-500">PERFORMANCE FOR BRANDS.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-dark-muted">
          Creators never pay a cent. Brands only pay for verified views — no flat retainers, no
          wasted ad spend.
        </p>
      </section>

      {/* Creator plan */}
      <section className="mx-auto max-w-4xl px-5">
        <div className="card relative overflow-hidden p-8">
          <span className="badge absolute right-6 top-6 bg-green-500/15 text-green-400">
            Always free
          </span>
          <p className="section-label">For creators</p>
          <div className="flex items-end gap-2">
            <span className="font-display text-6xl tracking-wide text-white">$0</span>
            <span className="mb-2 text-dark-muted">/ forever</span>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {CREATOR_PERKS.map((perk) => (
              <div key={perk} className="flex items-start gap-2.5">
                <Check size={16} className="mt-0.5 shrink-0 text-brand-400" />
                <span className="text-sm text-dark-muted">{perk}</span>
              </div>
            ))}
          </div>
          <Link href="/login" className="btn-primary mt-8 w-fit">
            Start clipping free
          </Link>
        </div>
      </section>

      {/* Brand plans */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="mb-10 text-center">
          <p className="section-label">For brands</p>
          <h2 className="font-display text-4xl tracking-wide text-white">CAMPAIGN BUDGETS</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-dark-muted">
            Choose a budget tier — every dollar is tied to verified distribution. Cancel anytime;
            unused budget is never charged.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {BRAND_PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`card flex flex-col p-7 ${
                plan.featured ? "border-brand-500/50 ring-1 ring-brand-500/30" : ""
              }`}
            >
              {plan.featured && (
                <span className="badge mb-4 w-fit bg-brand-500/15 text-brand-400">
                  Most popular
                </span>
              )}
              <h3 className="text-lg font-bold text-white">{plan.name}</h3>
              <div className="mt-3 flex items-end gap-1">
                <span className="font-display text-4xl tracking-wide text-white">{plan.budget}</span>
                <span className="mb-1.5 text-xs text-dark-muted">budget</span>
              </div>
              <p className="mt-1 text-xs text-dark-muted">CPM {plan.cpm} / 1K views</p>

              <div className="mt-6 flex-1 space-y-3">
                {plan.features.map((f) => (
                  <div key={f} className="flex items-start gap-2.5">
                    <Check size={16} className="mt-0.5 shrink-0 text-brand-400" />
                    <span className="text-sm text-dark-muted">{f}</span>
                  </div>
                ))}
              </div>

              <Link
                href="/login"
                className={`mt-7 justify-center ${plan.featured ? "btn-primary" : "btn-ghost"}`}
              >
                Launch campaign
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-5 pb-24">
        <h2 className="mb-8 text-center font-display text-4xl tracking-wide text-white">
          PRICING FAQ
        </h2>
        <div className="space-y-3">
          {FAQS.map((faq) => (
            <details key={faq.question} className="card group p-5">
              <summary className="cursor-pointer list-none text-sm font-semibold text-white">
                {faq.question}
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-dark-muted">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
