import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { generateMetadata, organizationSchema } from "@/lib/seo";
import Script from "next/script";

export const metadata: Metadata = generateMetadata({
  title: {
    default: "ClipCraze — Grow. Clip. Get Paid.",
    template: "%s | ClipCraze",
  },
  description:
    "Join 60,000+ clippers earning money creating viral short-form content for top brands on TikTok, Instagram, YouTube & X. Real-time analytics, instant payouts, and performance-based rewards.",
  alternates: {
    canonical: process.env.NEXT_PUBLIC_APP_URL || "https://clipcraze.site",
  },
  openGraph: {
    title: "ClipCraze — Grow. Clip. Get Paid.",
    description: "Join 60,000+ clippers earning money creating viral short-form content.",
    url: process.env.NEXT_PUBLIC_APP_URL || "https://clipcraze.site",
    siteName: "ClipCraze",
    type: "website",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "ClipCraze Creator Platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ClipCraze — Grow. Clip. Get Paid.",
    description: "Join 60,000+ clippers earning money from viral content.",
    creator: "@clipcraze",
    images: ["/og-image.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    "max-snippet": -1,
    "max-image-preview": "large",
    "max-video-preview": -1,
  },
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Preconnect to external services */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />

        {/* Organization Schema */}
        <Script
          id="org-schema"
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationSchema),
          }}
        />

        {/* Google Analytics */}
        <Script
          strategy="afterInteractive"
          src={`https://www.googletagmanager.com/gtag/js?id=${process.env.NEXT_PUBLIC_GA_ID}`}
        />
        <Script
          id="ga-script"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${process.env.NEXT_PUBLIC_GA_ID || ""}', {
                page_path: window.location.pathname,
              });
            `,
          }}
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
