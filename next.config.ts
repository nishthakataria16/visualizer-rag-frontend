import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Optimize development performance
  swcMinify: true,
  experimental: {
    turbo: {
      // Enable faster builds with turbopack
    },
  },
  // Fix the workspace root warning
  outputFileTracingRoot: __dirname,
  // Optimize for faster development
  typescript: {
    // Faster type checking during dev
    ignoreBuildErrors: process.env.NODE_ENV === 'development',
  },
  eslint: {
    // Faster linting during dev
    ignoreDuringBuilds: process.env.NODE_ENV === 'development',
  },
};

export default nextConfig;
