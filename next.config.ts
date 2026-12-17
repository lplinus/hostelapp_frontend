import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  trailingSlash: true,
  // Prevent Next.js from issuing automatic 308 redirects to add trailing slashes.
  // This stops the redirect loop: Next.js 308 → Django 301 → Next.js 308 → …
  // The trailing slash is already enforced by the API client and Django's APPEND_SLASH.
  skipTrailingSlashRedirect: true,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(self)",
          },
        ],
      },
    ];
  },
  async rewrites() {
    const apiBase = process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000";
    return [
      // ── Internal route rewrites ──
      // Files live under app/home/ but URLs stay clean without /home/ prefix
      {
        source: "/hostels/",
        destination: "/home/hostels/",
      },
      {
        source: "/hostels/:path*/",
        destination: "/home/hostels/:path*/",
      },
      {
        source: "/hostels/:path*",
        destination: "/home/hostels/:path*",
      },
      {
        source: "/hotels/",
        destination: "/home/hotels/",
      },
      {
        source: "/hotels/:path*/",
        destination: "/home/hotels/:path*/",
      },
      {
        source: "/hotels/:path*",
        destination: "/home/hotels/:path*",
      },
      {
        source: "/vacanationalrental/",
        destination: "/home/vacanationalrental/",
      },
      {
        source: "/vacanationalrental/:path*/",
        destination: "/home/vacanationalrental/:path*/",
      },
      {
        source: "/vacanationalrental/:path*",
        destination: "/home/vacanationalrental/:path*",
      },
      {
        source: "/vacation-rentals/",
        destination: "/home/vacanationalrental/",
      },
      {
        source: "/vacation-rentals/:path*/",
        destination: "/home/vacanationalrental/:path*/",
      },
      {
        source: "/vacation-rentals/:path*",
        destination: "/home/vacanationalrental/:path*",
      },

      {
        source: "/hostel-type/:path*/",
        destination: "/home/hostel-type/:path*/",
      },
      {
        source: "/hostel-type/:path*",
        destination: "/home/hostel-type/:path*",
      },
      {
        source: "/search/",
        destination: "/home/search/",
      },
      {
        source: "/search",
        destination: "/home/search",
      },

      // ── API & media proxy rules ──
      // Trailing-slash rules MUST come first — :path* strips trailing slashes,
      // which causes Django APPEND_SLASH to issue 301 loops via the proxy.
      {
        source: "/api/:path*/",
        destination: `${apiBase}/api/:path*/`,
      },
      {
        source: "/api/:path*",
        destination: `${apiBase}/api/:path*`,
      },
      {
        source: "/media/:path*/",
        destination: `${apiBase}/media/:path*/`,
      },
      {
        source: "/media/:path*",
        destination: `${apiBase}/media/:path*`,
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/city/:slug/",
        destination: "/hostels-in-:slug/",
        permanent: true,
      },
      {
        source: "/city/:slug",
        destination: "/hostels-in-:slug/",
        permanent: true,
      },
    ];
  },

  images: {
    qualities: [75, 85],
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "8000",
        pathname: "/media/**",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "8000",
        pathname: "/media/**",
      },
      {
        protocol: "http",
        hostname: "34.80.15.95",
        port: "",
        pathname: "/media/**",
      },
      {
        protocol: "https",
        hostname: "ik.imagekit.io",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
      // Add this to remotePatterns:
      {
        protocol: "https",
        hostname: "hostelin.online",
        pathname: "/media/**",
      },
    ],
  },
};

export default nextConfig;