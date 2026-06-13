/** @type {import('next').NextConfig} */
const nextConfig = {
  // Image optimization
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.googleusercontent.com" },
      { protocol: "https", hostname: "cdn.discordapp.com" },
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      { protocol: "https", hostname: "**.tiktok.com" },
      { protocol: "https", hostname: "**.instagram.com" },
    ],
    minimumCacheTTL: 3600,
    formats: ["image/webp", "image/avif"],
  },

  // Server components optimization
  experimental: {
    serverComponentsExternalPackages: ["@prisma/client", "prisma"],
  },

  // Compression and performance
  compress: true,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,

  // Security headers
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "X-XSS-Protection",
            value: "1; mode=block",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
        ],
      },
    ];
  },

  // Redirects
  async redirects() {
    return [
      {
        source: "/create-campaign",
        destination: "/admin",
        permanent: false,
      },
    ];
  },

  // SEO rewrites
  async rewrites() {
    return {
      beforeFiles: [],
    };
  },
};

export default nextConfig;
