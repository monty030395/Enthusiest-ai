import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Links for the Instagram, TikTok and YouTube bios. Each shows the home
  // page but keeps its own address, so analytics can tell them apart.
  async rewrites() {
    return ["/ig", "/tt", "/yt"].map((source) => ({ source, destination: "/" }));
  },
};

export default nextConfig;
