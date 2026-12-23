import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function nextConfig(phase: string): NextConfig {
  return {
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
    output: "standalone",
    serverExternalPackages: ["firebase-admin", "pg"],
    reactStrictMode: true,
    poweredByHeader: false,
    images: {
      unoptimized: true,
      formats: ["image/avif", "image/webp"],
      remotePatterns: [
        {
          protocol: "https",
          hostname: "images.unsplash.com",
        },
        {
          protocol: "https",
          hostname: "plus.unsplash.com",
        },
      ],
    },
  };
}
