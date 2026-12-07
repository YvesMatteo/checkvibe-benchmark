import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // keep stack traces readable in Sentry and the browser console
  productionBrowserSourceMaps: true,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }],
  },
};

export default nextConfig;
