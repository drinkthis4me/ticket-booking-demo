import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@ticket-booking/types", "@ticket-booking/ui"],
  rewrites: async () => {
    return {
      fallback: [
        {
          source: "/api/:path*",
          destination: `${process.env.API_URL}/api/:path*`,
        },
      ],
    };
  },
  experimental: {
    // https://docs.nestjs.com/recipes/nextjs
    proxyClientMaxBodySize: "100mb",
    proxyTimeout: 120_000,
  },
};

export default nextConfig;
