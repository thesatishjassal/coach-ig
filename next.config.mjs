const nextConfig = {
  poweredByHeader: false,
  agentRules: false,
  /* whatever Vercel builds is a preview, see src/lib/showcase.js */
  env: { FALCOON_SHOWCASE: process.env.VERCEL ? "1" : "" },
  experimental: {
    agentUpgrade: false,
    /* each part of the site has its own root layout, so the 404 page needs its own too */
    globalNotFound: true,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
