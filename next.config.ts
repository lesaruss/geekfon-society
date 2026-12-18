import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      // GeekFon Plus (ambassador application program) renamed to GeekFon Pro,
      // 2026-07-27 per Sean. Old bookmarks/links to /plus keep working.
      { source: "/plus", destination: "/pro", permanent: true },
      // New Talent became New Finds (Sean, 2026-12-02, Decision 3).
      { source: "/new-talent", destination: "/new-finds", permanent: true },
    ];
  },
  async rewrites() {
    return { beforeFiles: [], afterFiles: [], fallback: [] };
  },
};
export default nextConfig;
