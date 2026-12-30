import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@dairyflow/shared"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
