import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Classic caching model (route segment `dynamic` / `revalidate` + revalidatePath), not Cache Components.
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Clean Markdown URL for each profile: /students/<slug>.md
  async rewrites() {
    return [{ source: "/students/:slug.md", destination: "/md/:slug" }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;
