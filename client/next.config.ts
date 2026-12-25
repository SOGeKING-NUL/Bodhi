import type { NextConfig } from "next";

const BACKEND_URL = process.env.BACKEND_URL ?? "https://karush2807-bodhi-backend.hf.space";

const nextConfig: NextConfig = {
  // A check build can run beside `next dev` when it is given its own folder.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  // A lockfile higher up the disk would otherwise make Next treat that folder as the project.
  turbopack: { root: __dirname },
  outputFileTracingRoot: __dirname,
  devIndicators: false,
  experimental: { turbopackMemoryLimit: 1.5 * 1024 ** 3 }, // long dev sessions otherwise grow past 4 GB
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` }];
  },
  async redirects() {
    // Pages from before the rebuild that people may have bookmarked.
    return ["/dashboard", "/profile", "/resumes", "/roles", "/companies", "/interview/demo"]
      .map((source) => ({ source, destination: "/home", permanent: false }));
  },
};

export default nextConfig;
