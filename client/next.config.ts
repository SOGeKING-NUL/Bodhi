import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

const { NEXT_PUBLIC_API_URL } = process.env;
const BACKEND_URL = process.env.BACKEND_URL || NEXT_PUBLIC_API_URL || "https://karush2807-bodhi-backend.hf.space"; // the fallback is for `next dev` alone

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

export default function config(phase: string): NextConfig {
  // Both addresses are fixed at build time, so a build without them would talk to somebody else's server for good.
  if (phase === PHASE_PRODUCTION_BUILD && !NEXT_PUBLIC_API_URL)
    throw new Error("Set NEXT_PUBLIC_API_URL to the address of the Bodhi backend before building, e.g. https://api.example.com. See client/README.md.");
  return nextConfig;
}
