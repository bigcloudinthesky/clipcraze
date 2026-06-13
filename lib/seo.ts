/**
 * SEO & Metadata Utilities
 * Handles Open Graph tags, structured data, and meta information
 */

import { Metadata } from "next";

export const baseMetadata = {
  title: "ClipCraze - Creator Economy Performance Platform",
  description:
    "Monetize short-form video content with our decentralized clipping network. Connect brands with creators, track performance, and earn real money from TikTok, Instagram, and YouTube.",
  siteName: "ClipCraze",
  keywords: [
    "creator economy",
    "short-form video",
    "monetization",
    "TikTok",
    "Instagram Reels",
    "YouTube Shorts",
    "affiliate marketing",
    "performance marketing",
    "CPM",
    "creator network",
  ],
};

export function generateMetadata(overrides?: Partial<Metadata>): Metadata {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://clipcraze.site";

  return {
    title: {
      template: "%s | ClipCraze",
      default: baseMetadata.title,
    },
    description: baseMetadata.description,
    keywords: baseMetadata.keywords,
    metadataBase: new URL(baseUrl),
    alternates: {
      canonical: baseUrl,
    },
    openGraph: {
      type: "website",
      locale: "en_US",
      url: baseUrl,
      siteName: baseMetadata.siteName,
      title: baseMetadata.title,
      description: baseMetadata.description,
      images: [
        {
          url: "/og-image.jpg",
          width: 1200,
          height: 630,
          alt: "ClipCraze - Creator Monetization Platform",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: baseMetadata.title,
      description: baseMetadata.description,
      images: ["/og-image.jpg"],
      creator: "@clipcraze",
    },
    robots: {
      index: true,
      follow: true,
      nocache: false,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
    ...overrides,
  };
}

export function generateJsonLd(data: Record<string, any>) {
  return {
    __html: JSON.stringify(data),
  };
}

/**
 * Organization Schema
 */
export const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "ClipCraze",
  url: process.env.NEXT_PUBLIC_APP_URL,
  logo: `${process.env.NEXT_PUBLIC_APP_URL}/logo.png`,
  description: baseMetadata.description,
  sameAs: [
    "https://twitter.com/clipcraze",
    "https://instagram.com/clipcraze",
    "https://youtube.com/@clipcraze",
  ],
  contactPoint: {
    "@type": "ContactPoint",
    url: `${process.env.NEXT_PUBLIC_APP_URL}/contact`,
    contactType: "Customer Support",
    email: "support@clipcraze.site",
  },
};

/**
 * Campaign / Product Schema
 */
export function generateCampaignSchema(campaign: any) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: campaign.title,
    description: campaign.description,
    brand: {
      "@type": "Brand",
      name: campaign.brandName,
    },
    offers: {
      "@type": "Offer",
      availability: "https://schema.org/InStock",
      priceCurrency: "USD",
      price: campaign.baseCpm,
      description: `${campaign.type === "CPM" ? "CPM" : "Bounty"} Campaign`,
    },
    aggregateRating: campaign.rating && {
      "@type": "AggregateRating",
      ratingValue: campaign.rating.value,
      ratingCount: campaign.rating.count,
    },
  };
}

/**
 * BreadcrumbList Schema
 */
export function generateBreadcrumbs(items: Array<{ name: string; url: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/**
 * FAQPage Schema
 */
export function generateFAQSchema(faqs: Array<{ question: string; answer: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}
